'use client';

import { supabase, isSupabaseConfigured } from './client';

export type RealtimeTable = 
  | 'gallery_media' 
  | 'notices' 
  | 'public_downloads' 
  | 'student_admissions'
  | 'teachers'
  | 'contact_messages'
  | 'news_articles'
  | 'events'
  | 'school_settings';

/**
 * Subscribes to real-time changes on a Supabase table.
 * Combines Supabase PostgreSQL Realtime WebSocket subscription with
 * local BroadcastChannel for zero-latency, cross-tab, and in-window updates.
 */
export function subscribeToTable(
  tableName: RealtimeTable,
  onChange: () => void
): () => void {
  let isCleanedUp = false;

  // 1. Supabase Postgres Realtime Channel (guarded for restricted iframe contexts)
  let channel: ReturnType<typeof supabase.channel> | null = null;
  if (isSupabaseConfigured) {
    try {
      const channelName = `realtime:${tableName}:${Math.random().toString(36).slice(2, 8)}`;
      channel = supabase
        .channel(channelName)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: tableName },
          () => {
            if (!isCleanedUp) {
              onChange();
            }
          }
        )
        .subscribe();
    } catch {
      channel = null;
    }
  }

  // 2. BroadcastChannel for instant cross-tab sync
  let broadcast: BroadcastChannel | null = null;
  if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
    try {
      broadcast = new BroadcastChannel('mrhs_database_sync');
      broadcast.onmessage = (event) => {
        if (event.data?.table === tableName || event.data?.table === '*') {
          if (!isCleanedUp) {
            onChange();
          }
        }
      };
    } catch {
      // Ignore BroadcastChannel errors in restricted contexts
    }
  }

  // 3. In-window custom event listener
  const handleCustomEvent = (e: Event) => {
    const customEvent = e as CustomEvent;
    if (customEvent.detail?.table === tableName || customEvent.detail?.table === '*') {
      if (!isCleanedUp) {
        onChange();
      }
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('mrhs_db_update', handleCustomEvent);
    window.addEventListener(`mrhs_db_${tableName}_update`, onChange);
  }

  // Cleanup handler
  return () => {
    isCleanedUp = true;
    if (channel) {
      supabase.removeChannel(channel).catch(() => {});
    }
    if (broadcast) {
      broadcast.close();
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('mrhs_db_update', handleCustomEvent);
      window.removeEventListener(`mrhs_db_${tableName}_update`, onChange);
    }
  };
}

/**
 * Triggers an immediate client-side broadcast whenever an update is made in the admin panel.
 */
export function broadcastTableUpdate(tableName: RealtimeTable | '*'): void {
  if (typeof window === 'undefined') return;

  // 1. BroadcastChannel across all browser tabs
  if ('BroadcastChannel' in window) {
    try {
      const broadcast = new BroadcastChannel('mrhs_database_sync');
      broadcast.postMessage({ table: tableName, timestamp: Date.now() });
      setTimeout(() => broadcast.close(), 200);
    } catch {
      // Ignore
    }
  }

  // 2. In-window CustomEvent
  window.dispatchEvent(
    new CustomEvent('mrhs_db_update', {
      detail: { table: tableName, timestamp: Date.now() }
    })
  );

  if (tableName !== '*') {
    window.dispatchEvent(
      new CustomEvent(`mrhs_db_${tableName}_update`, {
        detail: { timestamp: Date.now() }
      })
    );
  }

  // 3. Storage event for older cross-tab communication
  try {
    localStorage.setItem(`mrhs_sync_${tableName}`, Date.now().toString());
  } catch {
    // Ignore
  }
}
