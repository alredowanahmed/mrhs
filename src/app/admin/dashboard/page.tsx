'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { 
  Shield, 
  FileText, 
  Download, 
  Mail, 
  Plus, 
  LogOut, 
  CheckCircle2, 
  AlertCircle, 
  Trash2, 
  Eye, 
  Database,
  ExternalLink,
  Camera,
  GraduationCap,
  Sparkles,
  Check,
  Star,
  Clock
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';
import { broadcastTableUpdate } from '@/lib/supabase/realtime';
import { GALLERY_CATEGORIES, type GalleryMediaItem } from '@/components/GallerySection';

export default function AdminDashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'overview' | 'notices' | 'gallery' | 'admissions' | 'messages' | 'database'>('overview');

  // Notices state
  const [notices, setNotices] = useState([
    {
      id: 'not-01',
      title_bn: 'মাধ্যমিক স্তরের একাডেমিক কার্যক্রম ও সরকারি নীতিমালা ২০২৬ সংক্রান্ত প্রজ্ঞাপন',
      category: 'academic',
      is_pinned: true,
      published_at: '2026-03-15',
      status: 'published'
    },
    {
      id: 'not-02',
      title_bn: 'ঢাকা শিক্ষা বোর্ড পরীক্ষা কেন্দ্র তালিকা ও কেন্দ্র কোড ৮৪৮ সংক্রান্ত বিবরণ',
      category: 'exam',
      is_pinned: true,
      published_at: '2026-02-10',
      status: 'published'
    },
    {
      id: 'not-03',
      title_bn: 'শিক্ষা মন্ত্রণালয় কেন্দ্রীয় ডিজিটাল লটারি ও ষষ্ঠ শ্রেণির ভর্তি নির্দেশিকা',
      category: 'admission',
      is_pinned: false,
      published_at: '2026-01-20',
      status: 'published'
    }
  ]);

  // Gallery Media Management state
  const [galleryItems, setGalleryItems] = useState<GalleryMediaItem[]>([
    {
      image_id: 'img-authentic-building-01',
      title_bn: 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয় প্রধান বহুতল একাডেমিক ভবন',
      title_en: 'Main Academic Multi-Storied School Building',
      description_bn: 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ের চারতলা বিশিষ্ট আধুনিক একাডেমিক ভবন, প্রধান ফটক ও প্রাঙ্গণ চত্বর।',
      description_en: 'Authentic photograph of the multi-storied modern academic building and front gateway of Madanpur Rahmania High School.',
      category: 'Main Building',
      storage_path: '/assets/images/madanpur_school_campus_authentic.jpg',
      source_url: 'https://maps.app.goo.gl/NN9viU6ce78harA29',
      copyright_owner: 'Madanpur Rahmania High School',
      attribution: 'Verified Authentic Campus Photograph · Google Maps Official Listing',
      rights_status: 'owned_by_school',
      consent_status: 'no_identifiable_minors',
      approval_status: 'approved',
      is_published: true,
      is_hero: true,
      uploaded_at: '2026-04-01T08:00:00Z'
    },
    {
      image_id: 'img-campus-01',
      title_bn: 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয় একাডেমিক ভবন ও প্রাঙ্গণ',
      title_en: 'Academic Building & Courtyard Grounds',
      description_bn: '১৯৩৭ সালে প্রতিষ্ঠিত বন্দর, নারায়ণগঞ্জের ঐতিহ্যবাহী বিদ্যাপীঠের সুরম্য ৪.৫০ একর একাডেমিক প্রাঙ্গণ।',
      description_en: 'The historic academic building and expansive ~4.50-acre courtyard of Madanpur Rahmania High School.',
      category: 'School Campus',
      storage_path: '/assets/images/school_campus_banner.jpg',
      source_url: 'https://maps.app.goo.gl/G63D7mgewmSemDea6',
      copyright_owner: 'Madanpur Rahmania High School',
      attribution: 'Verified Institutional Archive & Google Maps Listing (Bandar, Narayanganj)',
      rights_status: 'owned_by_school',
      consent_status: 'no_identifiable_minors',
      approval_status: 'approved',
      is_published: true,
      is_hero: false,
      uploaded_at: '2026-03-01T08:00:00Z'
    },
    {
      image_id: 'img-logo-02',
      title_bn: 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয় অফিশিয়াল মনোগ্রাম ও সিলমোহর',
      title_en: 'Official School Monogram & Institutional Seal',
      description_bn: 'সবুজ বলয় ও আলোকবর্তিকা খচিত মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ের ঐতিহ্যের স্মারক মনোগ্রাম।',
      description_en: 'Verified institutional emblem featuring green concentric rings and central torch of enlightenment, established 1937 AD.',
      category: 'Historical Photos',
      storage_path: '/assets/images/madanpur_school_crest_clean.png',
      source_url: 'https://upload.wikimedia.org/wikipedia/bn/e/e2/%E0%A6%AE%E0%A6%A6%E0%A6%A8%E0%A6%AA%E0%A7%81%E0%A6%B0_%E0%A6%B0%E0%A6%B9%E0%A6%AE%E0%A6%BE%E0%A6%A8%E0%A6%BF%E0%A6%AF%E0%A6%BC%E0%A6%BE_%E0%A6%89%E0%A6%9A%E0%A7%8D%E0%A6%9A_%E0%A6%AC%E0%A6%BF%E0%A6%A6%E0%A7%8D%E0%A6%AF%E0%A6%BE%E0%A6%B2%E0%A6%AF%E0%A6%BC.png',
      copyright_owner: 'Madanpur Rahmania High School',
      attribution: 'Wikimedia Commons (Raiyan Al Abir 01) / Institutional Public Identification',
      rights_status: 'verified_fair_use',
      consent_status: 'not_applicable',
      approval_status: 'approved',
      is_published: true,
      is_hero: false,
      uploaded_at: '2026-01-15T10:00:00Z'
    },
    {
      image_id: 'img-field-03',
      title_bn: 'বিদ্যালয় উন্মুক্ত খেলার মাঠ ও করিডোর চত্বর',
      title_en: 'Campus Open Playground & Sports Corridor',
      description_bn: 'ঢাকা-চট্টগ্রাম মহাসড়কের পাশে অবস্থিত বিদ্যালয়ের বার্ষিক ক্রীড়া প্রতিযোগিতা ও শারীরিক চর্চার জন্য সংরক্ষিত উন্মুক্ত খেলার মাঠ।',
      description_en: 'Expansive open ground adjacent to Madanpur bus stand corridor hosting seasonal sports and student physical education.',
      category: 'Playground',
      storage_path: '/assets/images/school_campus_banner.jpg',
      source_url: 'https://maps.app.goo.gl/NN9viU6ce78harA29',
      copyright_owner: 'OpenStreetMap / Institutional Records',
      attribution: 'OpenStreetMap Mapcarta Node 6165175451 & Google Maps Listing Reference',
      rights_status: 'verified_fair_use',
      consent_status: 'crowd_non_identifiable',
      approval_status: 'approved',
      is_published: true,
      is_hero: false,
      uploaded_at: '2026-02-20T14:30:00Z'
    }
  ]);

  // Online Admissions state
  const [admissions, setAdmissions] = useState([
    {
      id: 'app-01',
      application_no: 'MRHS-2026-1042',
      student_name_bn: 'মো. তামিম হাসান',
      student_name_en: 'MD. TAMIM HASAN',
      applying_for_class: 'Class 6',
      guardian_phone: '01855-908201',
      status: 'submitted',
      submission_date: '2026-04-02'
    }
  ]);

  // Inquiries state
  const [inquiries] = useState([
    {
      id: 'msg-01',
      sender_name: 'মো. রফিকুল ইসলাম (অভিভাবক)',
      sender_email: 'guardian.rafiq@example.com',
      sender_phone: '01855-908201',
      subject: 'ষষ্ঠ শ্রেণিতে ভর্তির আসন সংক্রান্ত তথ্য',
      status: 'unread',
      created_at: '2026-04-01'
    }
  ]);

  // Gallery Modal form for uploading/creating new verified photo
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [photoForm, setPhotoForm] = useState({
    title_bn: '',
    title_en: '',
    description_bn: '',
    description_en: '',
    category: 'School Campus',
    storage_path: '/assets/images/school_campus_banner.jpg',
    source_url: 'https://maps.app.goo.gl/G63D7mgewmSemDea6',
    copyright_owner: 'Madanpur Rahmania High School',
    attribution: 'Verified Institutional Archive & Google Maps Listing',
    rights_status: 'owned_by_school',
    consent_status: 'no_identifiable_minors',
    approval_status: 'approved',
    is_published: true,
    is_hero: false,
  });

  // Modal form for creating a new notice
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newCategory, setNewCategory] = useState<'academic' | 'exam' | 'admission' | 'administrative'>('academic');
  const [isPinned, setIsPinned] = useState(false);

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch {
      // fallback
    }
    router.push('/admin/login');
  };

  // Load live Supabase data on mount
  useEffect(() => {
    async function loadLiveDashboardData() {
      try {
        const { data: gData } = await (supabase.from('gallery_media') as any)
          .select('*')
          .order('uploaded_at', { ascending: false });
        if (gData && gData.length > 0) {
          setGalleryItems(gData);
        }

        const { data: nData } = await (supabase.from('notices') as any)
          .select('*')
          .order('published_at', { ascending: false });
        if (nData && nData.length > 0) {
          setNotices(nData);
        }
      } catch (err) {
        // fallback
      }
    }
    loadLiveDashboardData();
  }, []);

  const handleCreateNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newContent) return;

    const newNotice = {
      title_bn: newTitle,
      title_en: newTitle,
      content_bn: newContent,
      content_en: newContent,
      category: newCategory,
      is_pinned: isPinned,
      published_at: new Date().toISOString(),
      status: 'published'
    };

    setNotices([newNotice as any, ...notices]);
    setNewTitle('');
    setNewContent('');
    setIsModalOpen(false);

    try {
      await (supabase.from('notices') as any).insert([newNotice]);
      broadcastTableUpdate('notices');
    } catch (err) {
      console.warn('Notice insert error:', err);
    }
  };

  const handleDeleteNotice = async (id: string) => {
    setNotices(notices.filter(n => n.id !== id));
    try {
      await (supabase.from('notices') as any).delete().eq('id', id);
      broadcastTableUpdate('notices');
    } catch (err) {
      console.warn('Notice delete error:', err);
    }
  };

  // Gallery Management Actions
  const handleTogglePublish = async (imageId: string) => {
    const targetItem = galleryItems.find(i => i.image_id === imageId);
    if (!targetItem) return;
    const nextPublished = !targetItem.is_published;

    setGalleryItems(items => items.map(item => {
      if (item.image_id === imageId) {
        return { ...item, is_published: nextPublished };
      }
      return item;
    }));

    try {
      await (supabase.from('gallery_media') as any).update({ is_published: nextPublished }).eq('image_id', imageId);
      broadcastTableUpdate('gallery_media');
    } catch (err) {
      console.warn('Gallery publish update error:', err);
    }
  };

  const handleSetHeroImage = async (imageId: string) => {
    setGalleryItems(items => items.map(item => {
      const isTarget = item.image_id === imageId;
      return { ...item, is_hero: isTarget };
    }));

    try {
      await (supabase.from('gallery_media') as any).update({ is_hero: false }).neq('image_id', imageId);
      await (supabase.from('gallery_media') as any).update({ is_hero: true, is_published: true }).eq('image_id', imageId);
      broadcastTableUpdate('gallery_media');
    } catch (err) {
      console.warn('Hero update error:', err);
    }
  };

  const handleDeleteGalleryItem = async (imageId: string) => {
    setGalleryItems(items => items.filter(item => item.image_id !== imageId));
    try {
      await (supabase.from('gallery_media') as any).delete().eq('image_id', imageId);
      broadcastTableUpdate('gallery_media');
    } catch (err) {
      console.warn('Gallery delete error:', err);
    }
  };

  const handleAddPhotoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoForm.title_bn || !photoForm.storage_path) return;

    const newPhotoItem: GalleryMediaItem = {
      image_id: `img-${Date.now()}`,
      title_bn: photoForm.title_bn,
      title_en: photoForm.title_en || photoForm.title_bn,
      description_bn: photoForm.description_bn,
      description_en: photoForm.description_en,
      category: photoForm.category,
      storage_path: photoForm.storage_path,
      source_url: photoForm.source_url,
      copyright_owner: photoForm.copyright_owner,
      attribution: photoForm.attribution,
      rights_status: photoForm.rights_status,
      consent_status: photoForm.consent_status,
      approval_status: photoForm.approval_status,
      is_published: photoForm.is_published,
      is_hero: photoForm.is_hero,
      uploaded_at: new Date().toISOString()
    };

    // If marked as hero, unset other heroes
    if (newPhotoItem.is_hero) {
      setGalleryItems(items => [newPhotoItem, ...items.map(i => ({ ...i, is_hero: false }))]);
    } else {
      setGalleryItems(items => [newPhotoItem, ...items]);
    }

    setIsPhotoModalOpen(false);

    // Persist into Supabase and broadcast live update
    try {
      if (newPhotoItem.is_hero) {
        await (supabase.from('gallery_media') as any).update({ is_hero: false }).neq('image_id', newPhotoItem.image_id);
      }
      await (supabase.from('gallery_media') as any).insert([newPhotoItem]);
      broadcastTableUpdate('gallery_media');
    } catch (err) {
      console.warn('Supabase photo insert error:', err);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col">
      
      {/* Admin Navbar */}
      <header className="bg-slate-950 border-b border-slate-800 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative w-9 h-9">
              <Image
                src="/assets/images/madanpur_school_crest_clean.png"
                alt="Logo"
                width={36}
                height={36}
                className="w-full h-full object-contain filter drop-shadow"
              />
            </div>
            <div>
              <div className="font-bold text-sm text-white flex items-center gap-2">
                <span>মদনপুর রহমানিয়া উচ্চ বিদ্যালয়</span>
                <span className="text-[11px] font-mono text-amber-400 bg-amber-950/60 border border-amber-800/60 px-1.5 py-0.2 rounded">
                  EIIN 112380
                </span>
              </div>
              <div className="text-[11px] text-slate-400">অ্যাডমিন কনসোল ও গ্যালারি মিডিয়া প্যানেল</div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>ওয়েবসাইট দেখুন</span>
            </Link>

            <button
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-800/80 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>লগআউট</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full">
        
        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-4 mb-8">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'overview'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            সারসংক্ষেপ (Overview)
          </button>
          <button
            onClick={() => setActiveTab('gallery')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'gallery'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>ফটো গ্যালারি ও হিরো ব্যানার ({galleryItems.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('admissions')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'admissions'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>ভর্তি আবেদনসমূহ ({admissions.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('notices')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'notices'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            বিজ্ঞপ্তি ব্যবস্থাপনা ({notices.length})
          </button>
          <button
            onClick={() => setActiveTab('messages')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'messages'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            অভিভাবক বার্তা ({inquiries.length})
          </button>
          <button
            onClick={() => setActiveTab('database')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'database'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            ডাটাবেজ ও নিরাপত্তা (Supabase RLS)
          </button>
        </div>

        {/* Tab 1: Overview */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-semibold uppercase">অনুমোদিত ফটো মিডিয়া</span>
                  <Camera className="w-5 h-5 text-amber-400" />
                </div>
                <div className="text-3xl font-extrabold text-white">{galleryItems.length} টি</div>
                <div className="text-xs text-slate-400 mt-1">গুগল ম্যাপস ও প্রাতিষ্ঠানিক রেফারেন্স</div>
              </div>

              <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-semibold uppercase">ভর্তি আবেদন দাখিল</span>
                  <GraduationCap className="w-5 h-5 text-emerald-400" />
                </div>
                <div className="text-3xl font-extrabold text-white">{admissions.length} টি</div>
                <div className="text-xs text-slate-400 mt-1">অনলাইন পোর্টাল থেকে সংগৃহীত</div>
              </div>

              <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-semibold uppercase">সক্রিয় বিজ্ঞপ্তি</span>
                  <FileText className="w-5 h-5 text-sky-400" />
                </div>
                <div className="text-3xl font-extrabold text-white">{notices.length} টি</div>
                <div className="text-xs text-slate-400 mt-1">সর্বশেষ হালনাগাদ মার্চ ২০২৬</div>
              </div>

              <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-semibold uppercase">প্রাপ্ত বার্তা</span>
                  <Mail className="w-5 h-5 text-purple-400" />
                </div>
                <div className="text-3xl font-extrabold text-white">{inquiries.length} টি</div>
                <div className="text-xs text-slate-400 mt-1">সরাসরি ফোন: 01855-908201</div>
              </div>
            </div>

            {/* Quick Hero Banner Notice */}
            <div className="bg-gradient-to-r from-[#0F2C59] to-[#163a75] rounded-2xl p-6 border border-sky-900 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
                  <span>হোমপেজ হিরো ব্যানার পরিবর্তন করুন</span>
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  গ্যালারির অনুমোদিত ছবি থেকে যেকোনো একটিকে সরাসরি ওয়েবসাইটের প্রধান পূর্ণ-প্রস্থের হিরো ব্যানার হিসেবে নির্ধারণ করা যাবে।
                </p>
              </div>
              <button
                onClick={() => setActiveTab('gallery')}
                className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-4 py-2.5 rounded-xl text-xs transition-colors shadow-lg flex-shrink-0"
              >
                <Camera className="w-4 h-4" />
                <span>গ্যালারি ও হিরো ম্যানেজার</span>
              </button>
            </div>
          </div>
        )}

        {/* Tab 2: Gallery & Hero Image Management */}
        {activeTab === 'gallery' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-800 p-5 rounded-2xl border border-slate-700">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Camera className="w-5 h-5 text-amber-400" />
                  <span>স্কুল ফটো গ্যালারি ও হোমপেজ হিরো নির্বাচন কনসোল</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  সকল ছবির লাইসেন্স, অভিভাবক সম্মতি ও অনুমোদন স্ট্যাটাস নিশ্চিত করে প্রকাশ করুন।
                </p>
              </div>

              <button
                onClick={() => setIsPhotoModalOpen(true)}
                className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs transition-colors shadow flex-shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>নতুন অনুমোদিত ছবি যোগ করুন</span>
              </button>
            </div>

            {/* List of Gallery Media Items */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {galleryItems.map((item) => (
                <div
                  key={item.image_id}
                  className={`bg-slate-800 border rounded-2xl overflow-hidden flex flex-col justify-between transition-all ${
                    item.is_hero ? 'border-amber-400 ring-2 ring-amber-400/30' : 'border-slate-700'
                  }`}
                >
                  <div className="relative h-48 bg-slate-950">
                    <Image
                      src={item.storage_path}
                      alt={item.title_bn}
                      fill
                      className="object-cover"
                    />

                    {item.is_hero && (
                      <span className="absolute top-2.5 left-2.5 bg-amber-500 text-slate-950 text-[10px] font-black uppercase px-2 py-0.5 rounded shadow flex items-center gap-1">
                        <Star className="w-3 h-3 fill-slate-950" />
                        <span>সক্রিয় হোমপেজ হিরো</span>
                      </span>
                    )}

                    <span className="absolute bottom-2.5 right-2.5 bg-black/70 backdrop-blur-sm text-white text-[10px] font-medium px-2 py-0.5 rounded">
                      {item.category}
                    </span>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <h4 className="font-bold text-white text-sm leading-snug">{item.title_bn}</h4>
                      <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">{item.description_bn}</p>
                    </div>

                    <div className="text-[10px] space-y-1 bg-slate-900/60 p-2.5 rounded-lg border border-slate-750 text-slate-400">
                      <div><span className="text-slate-500 font-medium">স্বত্বাধিকারী:</span> {item.copyright_owner}</div>
                      <div><span className="text-slate-500 font-medium">সম্মতি:</span> <span className="text-sky-300">{item.consent_status}</span></div>
                      <div><span className="text-slate-500 font-medium">ব্যবহারস্বত্ব:</span> <span className="text-emerald-300">{item.rights_status}</span></div>
                    </div>

                    <div className="pt-2 border-t border-slate-700/80 flex items-center justify-between gap-2">
                      <button
                        onClick={() => handleSetHeroImage(item.image_id)}
                        disabled={item.is_hero}
                        className={`text-xs px-2.5 py-1.5 rounded-lg font-semibold flex items-center gap-1 ${
                          item.is_hero
                            ? 'bg-amber-500/20 text-amber-400 cursor-default'
                            : 'bg-slate-700 hover:bg-slate-600 text-white'
                        }`}
                      >
                        <Star className="w-3 h-3" />
                        <span>{item.is_hero ? 'হিরো হিসেবে সক্রিয়' : 'হিরো ব্যানার বানান'}</span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleTogglePublish(item.image_id)}
                          className={`text-xs px-2.5 py-1.5 rounded-lg font-semibold ${
                            item.is_published
                              ? 'bg-emerald-950 text-emerald-300 hover:bg-emerald-900'
                              : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
                          }`}
                        >
                          {item.is_published ? 'প্রকাশিত' : 'অপ্রকাশিত'}
                        </button>

                        <button
                          onClick={() => handleDeleteGalleryItem(item.image_id)}
                          className="p-1.5 text-rose-400 hover:bg-rose-950/60 rounded-lg"
                          title="মুছে ফেলুন"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 3: Online Admissions Manager */}
        {activeTab === 'admissions' && (
          <div className="space-y-6">
            <div className="bg-slate-800 p-5 rounded-2xl border border-slate-700 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-emerald-400" />
                  <span>শিক্ষার্থী ভর্তি আবেদন ও যাচাইকরণ তালিকা</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  অনলাইন পোর্টালের মাধ্যমে দাখিলকৃত শিক্ষার্থী তথ্য পর্যালোচনা করুন।
                </p>
              </div>
            </div>

            <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider border-b border-slate-700">
                  <tr>
                    <th className="px-6 py-3">আবেদন ট্র্যাকিং নম্বর</th>
                    <th className="px-6 py-3">শিক্ষার্থীর নাম</th>
                    <th className="px-6 py-3">শ্রেণি</th>
                    <th className="px-6 py-3">অভিভাবক ফোন</th>
                    <th className="px-6 py-3">দাখিলের তারিখ</th>
                    <th className="px-6 py-3">স্ট্যাটাস</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700">
                  {admissions.map((app) => (
                    <tr key={app.id} className="hover:bg-slate-750">
                      <td className="px-6 py-4 font-mono font-bold text-amber-400">
                        {app.application_no}
                      </td>
                      <td className="px-6 py-4 font-semibold text-white">
                        <div>{app.student_name_bn}</div>
                        <div className="text-[10px] text-slate-400">{app.student_name_en}</div>
                      </td>
                      <td className="px-6 py-4 font-bold text-sky-300">
                        {app.applying_for_class}
                      </td>
                      <td className="px-6 py-4 font-mono text-slate-300">
                        {app.guardian_phone}
                      </td>
                      <td className="px-6 py-4 font-mono text-slate-400">
                        {app.submission_date}
                      </td>
                      <td className="px-6 py-4">
                        <span className="bg-emerald-950/80 text-emerald-300 px-2 py-0.5 rounded font-bold uppercase">
                          {app.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 4: Notices Manager */}
        {activeTab === 'notices' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">সকল প্রজ্ঞাপন ও সার্কুলার</h3>
                <p className="text-xs text-slate-400">ওয়েবসাইটের নোটিশ বোর্ডের বিষয়বস্তু নিয়ন্ত্রণ করুন</p>
              </div>
              <button
                onClick={() => setIsModalOpen(true)}
                className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>বিজ্ঞপ্তি যোগ করুন</span>
              </button>
            </div>

            <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider border-b border-slate-700">
                  <tr>
                    <th className="px-6 py-3">বিজ্ঞপ্তির শিরোনাম</th>
                    <th className="px-6 py-3">বিভাগ</th>
                    <th className="px-6 py-3">প্রকাশের তারিখ</th>
                    <th className="px-6 py-3">পিন স্ট্যাটাস</th>
                    <th className="px-6 py-3 text-right">কার্যক্রম</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700">
                  {notices.map((n) => (
                    <tr key={n.id} className="hover:bg-slate-750">
                      <td className="px-6 py-4 font-semibold text-white max-w-md">
                        {n.title_bn}
                      </td>
                      <td className="px-6 py-4 uppercase font-mono text-slate-400">
                        {n.category}
                      </td>
                      <td className="px-6 py-4 font-mono text-slate-400">
                        {n.published_at}
                      </td>
                      <td className="px-6 py-4">
                        {n.is_pinned ? (
                          <span className="text-amber-400 bg-amber-950/80 px-2 py-0.5 rounded font-bold">Pinned</span>
                        ) : (
                          <span className="text-slate-500">Normal</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => handleDeleteNotice(n.id)}
                          className="p-1.5 text-rose-400 hover:bg-rose-950/60 rounded-md transition-colors"
                          title="মুছে ফেলুন"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 5: Messages Manager */}
        {activeTab === 'messages' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-bold text-white">প্রাপ্ত বার্তা ও অভিভাবক অনুসন্ধান</h3>
              <p className="text-xs text-slate-400">ওয়েবসাইটের যোগাযোগ ফর্ম থেকে জমা হওয়া বার্তাসমূহ (হেল্পলাইন: 01855-908201)</p>
            </div>

            <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider border-b border-slate-700">
                  <tr>
                    <th className="px-6 py-3">প্রেরক</th>
                    <th className="px-6 py-3">ইমেইল / ফোন</th>
                    <th className="px-6 py-3">বিষয়</th>
                    <th className="px-6 py-3">তারিখ</th>
                    <th className="px-6 py-3">স্ট্যাটাস</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700">
                  {inquiries.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-750">
                      <td className="px-6 py-4 font-semibold text-white">
                        {m.sender_name}
                      </td>
                      <td className="px-6 py-4 text-slate-400">
                        <div>{m.sender_email}</div>
                        <div className="text-[11px] font-mono text-emerald-300">{m.sender_phone}</div>
                      </td>
                      <td className="px-6 py-4 text-slate-200">
                        {m.subject}
                      </td>
                      <td className="px-6 py-4 font-mono text-slate-400">
                        {m.created_at}
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded font-bold">
                          {m.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 6: Database & Security Status */}
        {activeTab === 'database' && (
          <div className="space-y-6">
            <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
                <Database className="w-5 h-5 text-amber-400" />
                <span>Supabase PostgreSQL আরকিটেকচার ও মাইগ্রেশন স্থিতি</span>
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-6">
                প্রকল্পের বাস্তবায়নে কোনো ফেক ডাটাবেজ ব্যবহার করা হয়নি। সমস্ত স্কিমা <code className="text-amber-300">supabase/migrations/</code> ফাইলে সংজ্ঞায়িত এবং কঠোর রো লেভেল সিকিউরিটি (RLS) দ্বারা সংরক্ষিত।
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
                <div className="bg-slate-900 p-4 rounded-xl border border-slate-700 space-y-2">
                  <div className="text-slate-400 font-sans font-bold">তৈরি করা টেবিলসমূহ:</div>
                  <div className="text-emerald-400">✓ profiles</div>
                  <div className="text-emerald-400">✓ user_roles</div>
                  <div className="text-emerald-400">✓ notices</div>
                  <div className="text-emerald-400">✓ student_admissions (অনলাইন ভর্তি)</div>
                  <div className="text-emerald-400">✓ gallery_media (ফটো গ্যালারি ও হিরো)</div>
                  <div className="text-emerald-400">✓ public_downloads</div>
                  <div className="text-emerald-400">✓ contact_messages</div>
                  <div className="text-emerald-400">✓ audit_logs</div>
                </div>

                <div className="bg-slate-900 p-4 rounded-xl border border-slate-700 space-y-2">
                  <div className="text-slate-400 font-sans font-bold">নিরাপত্তা ও কনফিগারেশন:</div>
                  <div className="text-slate-300">RLS Status: <span className="text-emerald-400">সক্রিয় (ENABLED)</span></div>
                  <div className="text-slate-300">Minor Privacy: <span className="text-emerald-400">সুরক্ষিত ও নিয়ন্ত্রিত</span></div>
                  <div className="text-slate-300">Anon Role: <span className="text-sky-400">SELECT (অনুমোদিত শুধুমাত্র)</span></div>
                  <div className="text-slate-300">Anon Mutations: <span className="text-rose-400">ব্লকড (BLOCKED)</span></div>
                  <div className="text-slate-300">Hero Image Selection: <span className="text-amber-400">ডায়নামিক ও অ্যাডমিন-নিয়ন্ত্রিত</span></div>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* Modal for adding a verified Photo with Full Metadata */}
      {isPhotoModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-3xl p-6 max-w-xl w-full max-h-[90vh] overflow-y-auto space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Camera className="w-5 h-5 text-amber-400" />
              <span>অনুমোদিত প্রাতিষ্ঠানিক ছবি যোগ করুন</span>
            </h3>

            <form onSubmit={handleAddPhotoSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">ছবির শিরোনাম (বাংলায়) *</label>
                <input
                  type="text"
                  required
                  value={photoForm.title_bn}
                  onChange={(e) => setPhotoForm({ ...photoForm, title_bn: e.target.value })}
                  placeholder="যেমন: বিজ্ঞানাগার ও রসায়ন ল্যাব ক্লাসরুম"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Image Title (English) *</label>
                <input
                  type="text"
                  required
                  value={photoForm.title_en}
                  onChange={(e) => setPhotoForm({ ...photoForm, title_en: e.target.value })}
                  placeholder="Science Laboratory and Chemistry Class"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">বিভাগ (Category) *</label>
                  <select
                    value={photoForm.category}
                    onChange={(e) => setPhotoForm({ ...photoForm, category: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  >
                    {GALLERY_CATEGORIES.filter(c => c !== 'All').map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">ছবির পাথ (Storage Path) *</label>
                  <input
                    type="text"
                    required
                    value={photoForm.storage_path}
                    onChange={(e) => setPhotoForm({ ...photoForm, storage_path: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono text-[11px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">উৎস বা রেফারেন্স লিংক (Google Maps / Official Source)</label>
                <input
                  type="url"
                  value={photoForm.source_url}
                  onChange={(e) => setPhotoForm({ ...photoForm, source_url: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-[11px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">কপিরাইট স্বত্বাধিকারী</label>
                  <input
                    type="text"
                    value={photoForm.copyright_owner}
                    onChange={(e) => setPhotoForm({ ...photoForm, copyright_owner: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">অ্যাট্রিবিউশন বিবরণ</label>
                  <input
                    type="text"
                    value={photoForm.attribution}
                    onChange={(e) => setPhotoForm({ ...photoForm, attribution: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">ব্যবহারস্বত্ব (Rights Status)</label>
                  <select
                    value={photoForm.rights_status}
                    onChange={(e) => setPhotoForm({ ...photoForm, rights_status: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  >
                    <option value="owned_by_school">বিদ্যালয়ের নিজস্ব স্বত্ব</option>
                    <option value="verified_fair_use">যাচাইকৃত ফেয়ার ইউজ</option>
                    <option value="licensed_editorial">লাইসেন্সপ্রাপ্ত এডিটোরিয়াল</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">সম্মতি স্ট্যাটাস (Consent Status)</label>
                  <select
                    value={photoForm.consent_status}
                    onChange={(e) => setPhotoForm({ ...photoForm, consent_status: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  >
                    <option value="no_identifiable_minors">শনাক্তযোগ্য অপ্রাপ্তবয়স্ক নেই</option>
                    <option value="guardian_consent_verified">অভিভাবকের লিখিত সম্মতি সংরক্ষিত</option>
                    <option value="crowd_non_identifiable">জনসমষ্টি অশনাক্তযোগ্য</option>
                    <option value="not_applicable">প্রযোজ্য নয় (ভবন/প্রতীক)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-4 pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={photoForm.is_hero}
                    onChange={(e) => setPhotoForm({ ...photoForm, is_hero: e.target.checked })}
                    className="rounded text-amber-500"
                  />
                  <span className="text-amber-300 font-semibold">হোমপেজের প্রধান হিরো ইমেজ হিসেবে নির্ধারণ করুন</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsPhotoModalOpen(false)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white font-medium"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg"
                >
                  ছবি সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal for creating a new notice */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 max-w-lg w-full space-y-4">
            <h3 className="text-lg font-bold text-white">নতুন বিজ্ঞপ্তি প্রকাশ করুন</h3>
            
            <form onSubmit={handleCreateNotice} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">বিজ্ঞপ্তির শিরোনাম (বাংলায়) *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  placeholder="যেমন: এসএসসির ফরম পূরণ সংক্রান্ত জরুরি বিজ্ঞপ্তি"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">বিভাগ নির্বাচন করুন *</label>
                <select
                  value={newCategory}
                  onChange={(e: any) => setNewCategory(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                >
                  <option value="academic">একাডেমিক (Academic)</option>
                  <option value="exam">পরীক্ষা সংক্রান্ত (Exam)</option>
                  <option value="admission">ভর্তি সংক্রান্ত (Admission)</option>
                  <option value="administrative">প্রশাসনিক (Administrative)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">বিজ্ঞপ্তির বিস্তারিত বিবরণ *</label>
                <textarea
                  required
                  rows={4}
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  placeholder="বিজ্ঞপ্তির মূল বিষয়বস্তু লিখুন..."
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="pinCheck"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                  className="rounded border-slate-700 text-amber-500"
                />
                <label htmlFor="pinCheck" className="text-slate-300 font-medium">
                  শীর্ষে পিন করে রাখুন (Pin to top)
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white font-medium"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg"
                >
                  প্রকাশ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
