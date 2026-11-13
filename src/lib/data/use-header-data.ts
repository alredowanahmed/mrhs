'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  getSchoolData,
  GalleryRecord,
  NoticeRecord,
  SchoolSettingsRecord,
  TeacherRecord,
} from '@/lib/data/school-store';
import { subscribeToTable } from '@/lib/supabase/realtime';
import { resolveStorageUrl } from '@/lib/supabase/storage';

export interface HeaderDynamicData {
  schoolNameBn: string | null;
  schoolNameEn: string | null;
  eiin: string | null;
  examCenterCode: string | null;
  examCenterNameBn: string | null;
  examCenterNameEn: string | null;
  establishedYear: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  addressBn: string | null;
  addressEn: string | null;
  logoUrl: string | null;
  latestNotices: NoticeRecord[];
  isLoaded: boolean;
}

const INITIAL_HEADER_DATA: HeaderDynamicData = {
  schoolNameBn: null,
  schoolNameEn: null,
  eiin: null,
  examCenterCode: null,
  examCenterNameBn: null,
  examCenterNameEn: null,
  establishedYear: null,
  contactPhone: null,
  contactEmail: null,
  addressBn: null,
  addressEn: null,
  logoUrl: null,
  latestNotices: [],
  isLoaded: false,
};

function findCrestFromGallery(items: GalleryRecord[]): string | null {
  const siteLogo = items.find(
    (item) => item.attribution?.trim().toUpperCase() === 'SITE_LOGO' && Boolean(item.storage_path)
  );
  if (siteLogo) {
    return resolveStorageUrl(siteLogo.storage_path);
  }

  const crestCandidate = items.find((item) => {
    const text = `${item.title_en || ''} ${item.title_bn || ''} ${item.description_en || ''}`.toLowerCase();
    return (
      Boolean(item.storage_path) &&
      (text.includes('logo') ||
        text.includes('crest') ||
        text.includes('emblem') ||
        text.includes('monogram') ||
        text.includes('লোগো') ||
        text.includes('মনোগ্রাম') ||
        text.includes('প্রতীক'))
    );
  });

  return crestCandidate ? resolveStorageUrl(crestCandidate.storage_path) : null;
}

function findContactFromTeachers(teachers: TeacherRecord[]): {
  phone: string | null;
  email: string | null;
} {
  if (!teachers.length) return { phone: null, email: null };

  const head =
    teachers.find((t) => {
      const des = `${t.designation_en || ''} ${t.designation_bn || ''}`.toLowerCase();
      return (
        des.includes('headmaster') ||
        des.includes('head teacher') ||
        des.includes('principal') ||
        des.includes('প্রধান শিক্ষক')
      );
    }) || teachers[0];

  const phone = head?.mobile_number?.trim() || head?.phone?.trim() || null;
  const email = head?.email?.trim() || null;
  return { phone, email };
}

/**
 * Dynamically fetches institutional metadata, contact info, school logo, and live notices
 * strictly from Supabase tables without hardcoded institutional values or static fallbacks.
 */
export function useHeaderData(): HeaderDynamicData {
  const [data, setData] = useState<HeaderDynamicData>(INITIAL_HEADER_DATA);

  const loadHeaderData = useCallback(async () => {
    try {
      const [settingsRows, galleryRows, noticeRows, teacherRows] = await Promise.all([
        getSchoolData<SchoolSettingsRecord>('school_settings'),
        getSchoolData<GalleryRecord>('gallery_media', { onlyPublished: true }),
        getSchoolData<NoticeRecord>('notices', { onlyPublished: true }),
        getSchoolData<TeacherRecord>('teachers', { onlyPublished: true }),
      ]);

      const settings = settingsRows[0] || null;
      const teacherContact = findContactFromTeachers(teacherRows);
      const resolvedLogo =
        resolveStorageUrl(settings?.logo_url) || findCrestFromGallery(galleryRows);

      setData({
        schoolNameBn: settings?.school_name_bn?.trim() || null,
        schoolNameEn: settings?.school_name_en?.trim() || null,
        eiin: settings?.eiin?.trim() || null,
        examCenterCode: settings?.exam_center_code?.trim() || null,
        examCenterNameBn: settings?.exam_center_name_bn?.trim() || null,
        examCenterNameEn: settings?.exam_center_name_en?.trim() || null,
        establishedYear: settings?.established_year?.trim() || null,
        contactPhone: settings?.contact_phone?.trim() || teacherContact.phone || null,
        contactEmail: settings?.contact_email?.trim() || teacherContact.email || null,
        addressBn: settings?.address_bn?.trim() || null,
        addressEn: settings?.address_en?.trim() || null,
        logoUrl: resolvedLogo,
        latestNotices: noticeRows,
        isLoaded: true,
      });
    } catch {
      setData((prev) => ({ ...prev, isLoaded: true }));
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const run = async () => {
      if (isMounted) {
        await loadHeaderData();
      }
    };
    void run();

    const unsubSettings = subscribeToTable('school_settings', () => {
      if (isMounted) void loadHeaderData();
    });
    const unsubGallery = subscribeToTable('gallery_media', () => {
      if (isMounted) void loadHeaderData();
    });
    const unsubNotices = subscribeToTable('notices', () => {
      if (isMounted) void loadHeaderData();
    });
    const unsubTeachers = subscribeToTable('teachers', () => {
      if (isMounted) void loadHeaderData();
    });

    return () => {
      isMounted = false;
      unsubSettings();
      unsubGallery();
      unsubNotices();
      unsubTeachers();
    };
  }, [loadHeaderData]);

  return data;
}
