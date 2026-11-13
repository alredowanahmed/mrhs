'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { useI18n } from '@/lib/i18n/context';
import {
  GraduationCap,
  CheckCircle2,
  Send,
  User,
  Phone,
  Search,
  AlertCircle,
  ExternalLink,
  Upload,
  RefreshCw,
  Camera,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';
import { broadcastTableUpdate } from '@/lib/supabase/realtime';
import { uploadImageToStorage, resolveStorageUrl } from '@/lib/supabase/storage';

export function AdmissionPortalView() {
  useI18n();

  const [form, setForm] = useState({
    student_name_bn: '',
    student_name_en: '',
    gender: 'male',
    date_of_birth: '',
    birth_registration_no: '',
    applying_for_class: 'Class 6',
    desired_stream: 'General',
    father_name: '',
    father_nid: '',
    mother_name: '',
    mother_nid: '',
    guardian_phone: '',
    guardian_email: '',
    present_address: '',
    previous_school_name: '',
    previous_exam_gpa: '',
    student_photo_url: '',
  });

  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedAppNo, setSubmittedAppNo] = useState<string | null>(null);
  const [submittedPhotoUrl, setSubmittedPhotoUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Status Search State
  const [searchAppNo, setSearchAppNo] = useState('');
  const [searchResult, setSearchResult] = useState<any>(null);
  const [isSearching, setIsSearching] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleStudentPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingPhoto(true);
    setPhotoError('');
    try {
      const { publicUrl } = await uploadImageToStorage(file, 'admissions', { maxSizeMb: 5 });
      setForm((prev) => ({ ...prev, student_photo_url: publicUrl }));
    } catch (err: any) {
      setPhotoError(err?.message || 'শিক্ষার্থীর ছবি আপলোডে সমস্যা হয়েছে।');
    } finally {
      setIsUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured) {
      setErrorMsg('ডাটাবেজ সংযোগ কনফিগার করা হয়নি।');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');

    const appNo = `MRHS-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    try {
      const payload = {
        application_no: appNo,
        ...form,
        student_photo_url: form.student_photo_url || null,
        status: 'submitted',
      };

      const { error } = await (supabase.from('student_admissions') as any).insert(payload);
      if (error) {
        setErrorMsg(error.message || 'ভর্তি আবেদন দাখিলে ত্রুটি হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
        return;
      }

      broadcastTableUpdate('student_admissions');
      setSubmittedAppNo(appNo);
      setSubmittedPhotoUrl(form.student_photo_url || null);
      setForm({
        student_name_bn: '',
        student_name_en: '',
        gender: 'male',
        date_of_birth: '',
        birth_registration_no: '',
        applying_for_class: 'Class 6',
        desired_stream: 'General',
        father_name: '',
        father_nid: '',
        mother_name: '',
        mother_nid: '',
        guardian_phone: '',
        guardian_email: '',
        present_address: '',
        previous_school_name: '',
        previous_exam_gpa: '',
        student_photo_url: '',
      });
    } catch (err: any) {
      console.error('Admission submit error:', err);
      setErrorMsg(err?.message || 'সার্ভার সংযোগে ত্রুটি হয়েছে।');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSearchStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchAppNo.trim() || !isSupabaseConfigured) return;

    setIsSearching(true);
    setSearchResult(null);

    try {
      const { data } = await (supabase.from('student_admissions') as any)
        .select('*')
        .eq('application_no', searchAppNo.trim())
        .maybeSingle();

      if (data) {
        setSearchResult({
          ...data,
          student_photo_url: resolveStorageUrl(data.student_photo_url),
        });
      } else {
        setSearchResult('not_found');
      }
    } catch {
      setSearchResult('not_found');
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="py-12 md:py-16 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Banner Header */}
        <div className="bg-gradient-to-r from-[#07172F] via-[#0D254C] to-[#0A1F3E] text-white rounded-3xl p-6 sm:p-10 shadow-xl mb-12 border border-white/10">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="relative w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0">
                <Image
                  src="https://e.top4top.io/p_39650apt91.png"
                  alt="School Crest"
                  fill
                  referrerPolicy="no-referrer"
                  className="object-contain filter drop-shadow-[0_4px_10px_rgba(0,0,0,0.5)]"
                />
              </div>
              <div>
                <div className="text-xs font-bold text-amber-400 uppercase tracking-wider mb-1">
                  অনলাইন শিক্ষার্থী ভর্তি পোর্টাল · Online Admission Gateway
                </div>
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white">
                  মদনপুর রহমানিয়া উচ্চ বিদ্যালয়
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  শিক্ষাবর্ষ ২০২৬ এর জন্য ষষ্ঠ, সপ্তম, অষ্টম ও নবম শ্রেণিতে সরাসরি আবেদন ও আবেদন স্থিতি অনুসন্ধান
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
              <a
                href="https://gsa.teletalk.com.bd"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs transition-colors shadow"
              >
                <span>সরকারি লটারি পোর্টাল</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* Application Status Lookup Strip */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm mb-12">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <Search className="w-5 h-5 text-sky-700" />
                <span>পূর্বে জমা দেওয়া আবেদনের স্থিতি অনুসন্ধান (Check Application Status)</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                আপনার আবেদনের ট্র্যাকিং নম্বর (যেমন: MRHS-2026-XXXX) দিয়ে আবেদনের অগ্রগতি জানুন।
              </p>
            </div>

            <form onSubmit={handleSearchStatus} className="flex gap-2 w-full md:w-auto">
              <input
                type="text"
                required
                value={searchAppNo}
                onChange={(e) => setSearchAppNo(e.target.value)}
                placeholder="যেমন: MRHS-2026-1024"
                className="px-3.5 py-2 text-xs font-mono rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <button
                type="submit"
                disabled={isSearching}
                className="bg-[#0F2C59] hover:bg-[#153e7e] text-white px-4 py-2 rounded-lg text-xs font-bold transition-colors disabled:opacity-50"
              >
                {isSearching ? 'অনুসন্ধান...' : 'যাচাই করুন'}
              </button>
            </form>
          </div>

          {searchResult && searchResult !== 'not_found' && (
            <div className="mt-4 p-4 rounded-xl bg-sky-50 border border-sky-200 text-xs text-slate-800 flex items-center gap-4">
              {searchResult.student_photo_url && (
                <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-sky-300 flex-shrink-0 bg-white">
                  <Image
                    src={searchResult.student_photo_url}
                    alt={searchResult.student_name_en}
                    fill
                    sizes="64px"
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                </div>
              )}
              <div className="flex-1 space-y-1.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="font-bold text-sky-950">
                    আবেদন নম্বর: {searchResult.application_no}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full font-bold bg-amber-100 text-amber-800 uppercase">
                    {searchResult.status === 'submitted'
                      ? 'আবেদন গৃহীত হয়েছে (Received)'
                      : searchResult.status}
                  </span>
                </div>
                <div className="text-slate-700">
                  শিক্ষার্থী: {searchResult.student_name_bn} ({searchResult.student_name_en})
                </div>
                <div className="text-slate-600">শ্রেণি: {searchResult.applying_for_class}</div>
              </div>
            </div>
          )}

          {searchResult === 'not_found' && (
            <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600" />
              <span>
                প্রদত্ত ট্র্যাকিং নম্বরে কোনো রেকর্ড পাওয়া যায়নি। অনুগ্রহ করে সঠিক নম্বর প্রদান করুন।
              </span>
            </div>
          )}
        </div>

        {/* Main Application Form Container */}
        {submittedAppNo ? (
          <div className="bg-white border border-emerald-300 rounded-3xl p-8 sm:p-12 text-center max-w-2xl mx-auto shadow-lg space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-2">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            {submittedPhotoUrl && (
              <div className="relative w-24 h-28 mx-auto rounded-xl overflow-hidden border-2 border-emerald-400 shadow">
                <Image
                  src={submittedPhotoUrl}
                  alt="Uploaded Student Photo"
                  fill
                  sizes="96px"
                  referrerPolicy="no-referrer"
                  className="object-cover"
                />
              </div>
            )}
            <h3 className="text-2xl font-bold text-slate-900">ভর্তি আবেদন সফলভাবে দাখিল হয়েছে!</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ে আপনার ভর্তি আবেদন ডাটাবেজে সংরক্ষিত হয়েছে। অনুগ্রহ করে নিচের ট্র্যাকিং নম্বরটি ভবিষ্যতের জন্য সংরক্ষণ করুন:
            </p>
            <div className="p-4 bg-slate-100 rounded-2xl border border-slate-200 inline-block font-mono text-xl sm:text-2xl font-black text-[#0F2C59] tracking-wider my-3">
              {submittedAppNo}
            </div>
            <p className="text-xs text-slate-500">
              লটারি ও যাচাইকরণের ফলাফল প্রকাশের পর মূল কাগজপত্রসহ বিদ্যালয় কার্যালয়ে যোগাযোগ করতে হবে।
            </p>
            <div className="pt-4">
              <button
                onClick={() => {
                  setSubmittedAppNo(null);
                  setSubmittedPhotoUrl(null);
                }}
                className="bg-[#0F2C59] text-white px-6 py-2.5 rounded-xl text-xs font-bold hover:bg-[#153e7e]"
              >
                আরেকটি নতুন আবেদন করুন
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 shadow-sm">
            <div className="border-b border-slate-200 pb-5 mb-8">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                নতুন শিক্ষার্থী ভর্তি আবেদন ফরম ২০২৬ (Admission Application Form)
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                তারকা চিহ্নিত (*) ঘরগুলো অবশ্যই পূরণ করতে হবে।
              </p>
            </div>

            {errorMsg && (
              <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleApply} className="space-y-8">
              {/* Part 1: Student Information & Photo */}
              <div>
                <h3 className="text-sm font-bold text-[#0F2C59] uppercase tracking-wider mb-4 flex items-center gap-2">
                  <User className="w-4 h-4 text-sky-700" />
                  <span>১. শিক্ষার্থীর ব্যক্তিগত তথ্য ও ছবি (Student Information & Photo)</span>
                </h3>

                {/* Student Passport Photo Upload */}
                <div className="mb-5 p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center gap-4">
                  <div className="relative w-24 h-28 rounded-xl overflow-hidden bg-white border-2 border-dashed border-slate-300 flex items-center justify-center flex-shrink-0">
                    {form.student_photo_url ? (
                      <Image
                        src={form.student_photo_url}
                        alt="Student Preview"
                        fill
                        sizes="96px"
                        referrerPolicy="no-referrer"
                        className="object-cover"
                      />
                    ) : (
                      <div className="text-center text-slate-400 p-2">
                        <Camera className="w-7 h-7 mx-auto mb-1" />
                        <span className="text-[10px] font-semibold block">পাসপোর্ট ছবি</span>
                      </div>
                    )}
                  </div>
                  <div className="flex-1 text-center sm:text-left space-y-2">
                    <div className="text-xs font-bold text-slate-800">
                      শিক্ষার্থীর পাসপোর্ট সাইজ ছবি আপলোড করুন (Student Photo)
                    </div>
                    <p className="text-[11px] text-slate-500">
                      পরিষ্কার রঙিন ছবি (JPG, PNG, WEBP · সর্বোচ্চ ৫ মেগাবাইট)
                    </p>
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
                      <label className="cursor-pointer inline-flex items-center gap-1.5 bg-[#0F2C59] hover:bg-[#153e7e] text-white text-xs font-bold px-3.5 py-2 rounded-lg transition-colors">
                        {isUploadingPhoto ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5 text-amber-300" />
                        )}
                        <span>{isUploadingPhoto ? 'আপলোড হচ্ছে...' : 'ছবি নির্বাচন করুন'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleStudentPhotoUpload}
                          disabled={isUploadingPhoto}
                          className="hidden"
                        />
                      </label>
                      {form.student_photo_url && (
                        <button
                          type="button"
                          onClick={() => setForm((prev) => ({ ...prev, student_photo_url: '' }))}
                          className="text-xs font-semibold text-rose-600 hover:text-rose-800"
                        >
                          ছবি সরান ✕
                        </button>
                      )}
                    </div>
                    {photoError && (
                      <div className="text-xs text-rose-600 font-medium">{photoError}</div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      শিক্ষার্থীর নাম (বাংলায়) *
                    </label>
                    <input
                      type="text"
                      name="student_name_bn"
                      required
                      value={form.student_name_bn}
                      onChange={handleChange}
                      placeholder="যেমন: মো. তামিম হাসান"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Student Name (English Block Letters) *
                    </label>
                    <input
                      type="text"
                      name="student_name_en"
                      required
                      value={form.student_name_en}
                      onChange={handleChange}
                      placeholder="MD. TAMIM HASAN"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm uppercase focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      লিঙ্গ (Gender) *
                    </label>
                    <select
                      name="gender"
                      value={form.gender}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    >
                      <option value="male">ছাত্র (Male)</option>
                      <option value="female">ছাত্রী (Female)</option>
                      <option value="other">অন্যান্য (Other)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      জন্ম তারিখ (Date of Birth) *
                    </label>
                    <input
                      type="date"
                      name="date_of_birth"
                      required
                      value={form.date_of_birth}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      অনলাইন জন্ম নিবন্ধন নম্বর (Birth Reg No) *
                    </label>
                    <input
                      type="text"
                      name="birth_registration_no"
                      required
                      value={form.birth_registration_no}
                      onChange={handleChange}
                      placeholder="১৭ ডিজিটের নম্বর"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Part 2: Class & Academic Choice */}
              <div className="pt-6 border-t border-slate-200">
                <h3 className="text-sm font-bold text-[#0F2C59] uppercase tracking-wider mb-4 flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-emerald-700" />
                  <span>২. আবেদনকৃত শ্রেণি ও বিভাগ (Class & Academic Stream)</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      ভর্তির শ্রেণি (Applying for Class) *
                    </label>
                    <select
                      name="applying_for_class"
                      value={form.applying_for_class}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-medium"
                    >
                      <option value="Class 6">ষষ্ঠ শ্রেণি (Class 6)</option>
                      <option value="Class 7">সপ্তম শ্রেণি (Class 7)</option>
                      <option value="Class 8">অষ্টম শ্রেণি (Class 8)</option>
                      <option value="Class 9">নবম শ্রেণি (Class 9)</option>
                      <option value="Class 10">দশম শ্রেণি (Class 10)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      আকাঙ্ক্ষিত শাখা (Desired Stream - For Class 9/10)
                    </label>
                    <select
                      name="desired_stream"
                      value={form.desired_stream}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-medium"
                    >
                      <option value="General">সাধারণ পাঠ্যক্রম (Classes 6-8)</option>
                      <option value="Science">বিজ্ঞান শাখা (Science)</option>
                      <option value="Business Studies">ব্যবসায় শিক্ষা (Business Studies)</option>
                      <option value="Humanities">মানবিক শাখা (Humanities)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Part 3: Parents & Guardian Information */}
              <div className="pt-6 border-t border-slate-200">
                <h3 className="text-sm font-bold text-[#0F2C59] uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Phone className="w-4 h-4 text-amber-700" />
                  <span>৩. অভিভাবকের বিবরণ ও যোগাযোগ (Parent & Guardian Details)</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      পিতার নাম (Father&apos;s Name) *
                    </label>
                    <input
                      type="text"
                      name="father_name"
                      required
                      value={form.father_name}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      পিতার জাতীয় পরিচয়পত্র নম্বর (Father&apos;s NID)
                    </label>
                    <input
                      type="text"
                      name="father_nid"
                      value={form.father_nid}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      মাতার নাম (Mother&apos;s Name) *
                    </label>
                    <input
                      type="text"
                      name="mother_name"
                      required
                      value={form.mother_name}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      মাতার জাতীয় পরিচয়পত্র নম্বর (Mother&apos;s NID)
                    </label>
                    <input
                      type="text"
                      name="mother_nid"
                      value={form.mother_nid}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      অভিভাবকের মোবাইল নম্বর (SMS যোগাযোগের জন্য) *
                    </label>
                    <input
                      type="tel"
                      name="guardian_phone"
                      required
                      value={form.guardian_phone}
                      onChange={handleChange}
                      placeholder="০১৭১xxxxxxx"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      ইমেইল ঠিকানা (ঐচ্ছিক)
                    </label>
                    <input
                      type="email"
                      name="guardian_email"
                      value={form.guardian_email}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    বর্তমান ঠিকানা (Present Address) *
                  </label>
                  <textarea
                    name="present_address"
                    required
                    rows={2}
                    value={form.present_address}
                    onChange={handleChange}
                    placeholder="গ্রাম/মহল্লা, ডাকঘর, বন্দর, নারায়ণগঞ্জ"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>

              {/* Submit Action */}
              <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-xs text-slate-500">
                  দাখিল করার পর প্রদত্ত তথ্যের সত্যায়িত কপি যাচাই করা হবে।
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || isUploadingPhoto}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold px-8 py-3.5 rounded-xl shadow-lg transition-all text-sm disabled:opacity-50"
                >
                  <Send className="w-4 h-4 text-amber-300" />
                  <span>
                    {isSubmitting ? 'আবেদন দাখিল করা হচ্ছে...' : 'ভর্তি আবেদন দাখিল করুন (Submit Application)'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
