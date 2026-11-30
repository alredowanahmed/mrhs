'use client';

import React from 'react';
import Image from 'next/image';
import { Camera, Edit3, Globe, Plus, Star, Trash2 } from 'lucide-react';
import { resolveStorageUrl } from '@/lib/supabase/storage';
import { useAdminPortal } from '../AdminPortalContext';
import {
  erpBtnDangerSoft,
  erpBtnGhost,
  erpBtnPrimary,
  erpBtnSecondary,
  erpCard,
  erpSubCard,
} from '../ui/erp-styles';
import { EmptyState, PageHeader, StatusBadge } from '../ui/ErpPrimitives';

export function AdminCmsGalleryView() {
  const {
    galleryItems,
    setIsPhotoModalOpen,
    setEditingGalleryItem,
    setDeletingGalleryItem,
    handleTogglePublish,
    handleSetHeroImage,
    handleSetAsHeaderLogo,
  } = useAdminPortal();

  return (
    <div className="space-y-5">
      <PageHeader
        title="স্কুল ফটো গ্যালারি ও হিরো ব্যানার"
        description="অনুমোদিত ক্যাম্পাস ফটোগ্রাফ, হোমপেজ হিরো ব্যানার ও হেডার লোগো ব্যবস্থাপনা।"
        actions={
          <button type="button" onClick={() => setIsPhotoModalOpen(true)} className={erpBtnPrimary}>
            <Plus className="w-4 h-4" />
            <span>নতুন ছবি যোগ করুন</span>
          </button>
        }
      />

      {galleryItems.length === 0 ? (
        <EmptyState
          icon={Camera}
          title="গ্যালারিতে বর্তমানে কোনো ছবি নেই"
          description="ডিভাইস থেকে ক্যাম্পাস বা অনুষ্ঠানের ছবি আপলোড করুন।"
          action={
            <button type="button" onClick={() => setIsPhotoModalOpen(true)} className={erpBtnPrimary}>
              <Plus className="w-4 h-4" />
              <span>প্রথম ছবি আপলোড করুন</span>
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {galleryItems.map((item) => {
            const isLogo = item.attribution?.trim().toUpperCase() === 'SITE_LOGO';
            return (
              <div
                key={item.image_id}
                className={`${erpCard} overflow-hidden flex flex-col justify-between ${
                  item.is_hero ? 'ring-2 ring-[#15803D]/25 border-[#15803D]' : ''
                }`}
              >
                <div className="relative h-48 bg-[#F8FAFC] border-b border-[#E2E8F0]">
                  <Image
                    src={resolveStorageUrl(item.storage_path) || item.storage_path}
                    alt={item.title_bn}
                    fill
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                  {item.is_hero && (
                    <span className="absolute top-2.5 left-2.5 bg-[#15803D] text-white text-[10px] font-bold px-2 py-0.5 rounded-md shadow inline-flex items-center gap-1">
                      <Star className="w-3 h-3 fill-white" />
                      <span>সক্রিয় হিরো</span>
                    </span>
                  )}
                  <span className="absolute bottom-2.5 right-2.5 bg-white/95 text-[#172033] border border-[#E2E8F0] text-[10px] font-semibold px-2 py-0.5 rounded-md">
                    {item.category}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <h4 className="font-bold text-[#172033] text-sm leading-snug">{item.title_bn}</h4>
                    <p className="text-xs text-[#64748B] mt-1 line-clamp-2">{item.description_bn || 'কোনো বিবরণ নেই'}</p>
                  </div>

                  <div className={`${erpSubCard} p-2.5 text-[11px] space-y-0.5 text-[#64748B]`}>
                    <div>স্বত্বাধিকারী: <span className="text-[#172033] font-medium">{item.copyright_owner}</span></div>
                    <div>ব্যবহারস্বত্ব: <span className="text-[#15803D] font-medium">{item.rights_status}</span></div>
                  </div>

                  <div className="pt-2.5 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleSetHeroImage(item.image_id)}
                        disabled={item.is_hero}
                        className={item.is_hero ? erpBtnPrimary : erpBtnSecondary}
                      >
                        <Star className="w-3.5 h-3.5" />
                        <span>{item.is_hero ? 'হিরো সক্রিয়' : 'হিরো বানান'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSetAsHeaderLogo(item)}
                        className={isLogo ? erpBtnPrimary : erpBtnSecondary}
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>{isLogo ? 'হেডার লোগো' : 'লোগো'}</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(item.image_id)}
                        className="cursor-pointer"
                      >
                        <StatusBadge tone={item.is_published ? 'success' : 'error'}>
                          {item.is_published ? 'প্রকাশিত' : 'অপ্রকাশিত'}
                        </StatusBadge>
                      </button>

                      <button type="button" onClick={() => setEditingGalleryItem({ ...item })} className={erpBtnGhost} title="সম্পাদনা">
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button type="button" onClick={() => setDeletingGalleryItem(item)} className={erpBtnDangerSoft} title="মুছুন">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
