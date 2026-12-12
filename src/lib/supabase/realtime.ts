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

export interface SubscribeTableOptions {
  /**
   * Enable remote Supabase Postgres WebSocket sync (should ONLY be used inside authenticated
   * Admin/ERP portals so anonymous public visitors consume 0 Realtime connections).
   */
  remote?: boolean;
}

const remoteSubscribers = new Map<string, Set<() => void>>();
let sharedRemoteChannel: ReturnType<typeof supabase.channel> | null = null;
let sharedRemoteChannelKey = '';
let channelRebuildTimer: ReturnType<typeof setTimeout> | null = null;

function rebuildSharedRemoteChannel(): void {
  if (!isSupabaseConfigured) return;

  const activeTables = Array.from(remoteSubscribers.entries())
    .filter(([, callbacks]) => callbacks.size > 0)
    .map(([table]) => table)
    .sort();

  const nextKey = activeTables.join('|');
  if (nextKey === sharedRemoteChannelKey && sharedRemoteChannel) {
    return;
  }

  if (sharedRemoteChannel) {
    const oldChannel = sharedRemoteChannel;
    sharedRemoteChannel = null;
    sharedRemoteChannelKey = '';
    supabase.removeChannel(oldChannel).catch(() => {});
  }

  if (activeTables.length === 0) {
    return;
  }

  try {
    let channel = supabase.channel(`mrhs_shared_sync_${Math.random().toString(36).slice(2, 7)}`);
    for (const table of activeTables) {
      channel = channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table },
        () => {
          const cbs = remoteSubscribers.get(table);
          if (!cbs) return;
          cbs.forEach((fn) => {
            try {
              fn();
            } catch {
              // ignore callback error
            }
          });
        }
      );
    }
    channel.subscribe();
    sharedRemoteChannel = channel;
    sharedRemoteChannelKey = nextKey;
  } catch {
    sharedRemoteChannel = null;
    sharedRemoteChannelKey = '';
  }
}

function scheduleRemoteChannelSync(): void {
  if (channelRebuildTimer) {
    clearTimeout(channelRebuildTimer);
  }
  channelRebuildTimer = setTimeout(() => {
    channelRebuildTimer = null;
    rebuildSharedRemoteChannel();
  }, 50);
}

/**
 * Subscribes to table updates.
 * - Always listens to zero-cost local BroadcastChannel & CustomEvent for instant same-browser updates.
 * - Only opens a single multiplexed Supabase Realtime WebSocket when `options.remote === true`
 *   (protecting the 200 concurrent connection limit on Supabase Free Tier).
 */
export function subscribeToTable(
  tableName: RealtimeTable,
  onChange: () => void,
  options?: SubscribeTableOptions
): () => void {
  let isCleanedUp = false;
  const wrappedOnChange = () => {
    if (!isCleanedUp) {
      onChange();
    }
  };

  // 1. Optional multiplexed Supabase Postgres Realtime (Admin/ERP only)
  const useRemote = Boolean(options?.remote && isSupabaseConfigured);
  if (useRemote) {
    let set = remoteSubscribers.get(tableName);
    if (!set) {
      set = new Set();
      remoteSubscribers.set(tableName, set);
    }
    set.add(wrappedOnChange);
    scheduleRemoteChannelSync();
  }

  // 2. BroadcastChannel for instant zero-cost cross-tab sync
  let broadcast: BroadcastChannel | null = null;
  if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
    try {
      broadcast = new BroadcastChannel('mrhs_database_sync');
      broadcast.onmessage = (event) => {
        if (event.data?.table === tableName || event.data?.table === '*') {
          wrappedOnChange();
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
      wrappedOnChange();
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('mrhs_db_update', handleCustomEvent);
    window.addEventListener(`mrhs_db_${tableName}_update`, wrappedOnChange);
  }

  return () => {
    isCleanedUp = true;
    if (useRemote) {
      const set = remoteSubscribers.get(tableName);
      if (set) {
        set.delete(wrappedOnChange);
        if (set.size === 0) {
          remoteSubscribers.delete(tableName);
        }
      }
      scheduleRemoteChannelSync();
    }
    if (broadcast) {
      broadcast.close();
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('mrhs_db_update', handleCustomEvent);
      window.removeEventListener(`mrhs_db_${tableName}_update`, wrappedOnChange);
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
      detail: { table: tableName, timestamp: Date.now() },
    })
  );

  if (tableName !== '*') {
    window.dispatchEvent(
      new CustomEvent(`mrhs_db_${tableName}_update`, {
        detail: { timestamp: Date.now() },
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
