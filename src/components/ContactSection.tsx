'use client';

import React, { useState } from 'react';
import { useI18n } from '@/lib/i18n/context';
import { MapPin, Phone, Mail, Clock, Send, CheckCircle2, AlertCircle, ExternalLink } from 'lucide-react';
import { broadcastTableUpdate } from '@/lib/supabase/realtime';

export function ContactSection() {
  const { t } = useI18n();

  const [formData, setFormData] = useState({
    sender_name: '',
    sender_email: '',
    sender_phone: '',
    subject: '',
    message: '',
    honeypot: '', // anti-bot spam prevention
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Honeypot check: automated spam bots fill invisible fields
    if (formData.honeypot) {
      setSubmitStatus('success');
      return;
    }

    if (!formData.sender_name || !formData.sender_email || !formData.subject || !formData.message) {
      setSubmitStatus('error');
      setErrorMessage(t.contact.errorMsg);
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus('idle');

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender_name: formData.sender_name,
          sender_email: formData.sender_email,
          sender_phone: formData.sender_phone || null,
          subject: formData.subject,
          message: formData.message,
          honeypot: formData.honeypot,
        }),
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        setSubmitStatus('error');
        setErrorMessage(json?.error || 'বার্তা পাঠাতে ত্রুটি হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
        return;
      }

      setSubmitStatus('success');
      broadcastTableUpdate('contact_messages');
      setFormData({
        sender_name: '',
        sender_email: '',
        sender_phone: '',
        subject: '',
        message: '',
        honeypot: '',
      });
    } catch (err: any) {
      console.error('Contact submission error:', err);
      setSubmitStatus('error');
      setErrorMessage(err?.message || 'সার্ভারে সংযোগ ব্যর্থ হয়েছে। পুনরায় চেষ্টা করুন।');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="contact" className="py-16 md:py-24 bg-slate-50 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-3xl mb-12">
          <div className="text-xs font-bold text-sky-800 uppercase tracking-wider mb-1">
            {t.institution.location}
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            বিদ্যালয় অবস্থান ও <span className="font-serif italic font-normal text-amber-800">যোগাযোগ মাধ্যম</span>
          </h2>
          <p className="mt-2 text-base text-slate-600 leading-relaxed">
            {t.contact.sectionSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Official Contact Details & Location Notes */}
          <div className="lg:col-span-5 space-y-6">
            
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
              
              {/* Address */}
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-800 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t.contact.addressHeader}</div>
                  <div className="text-sm font-semibold text-slate-900 mt-0.5 leading-snug">
                    {t.institution.fullAddress}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {t.contact.locationNote}
                  </div>
                </div>
              </div>

              {/* Office Telephone & Mobile */}
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t.contact.phoneHeader}</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">
                    <a href="tel:01855908201" className="font-mono text-emerald-800 hover:text-emerald-950 hover:underline">
                      01855-908201
                    </a>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">সরাসরি কল ও প্রাতিষ্ঠানিক অনুসন্ধান</div>
                </div>
              </div>

              {/* Official Email */}
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-800 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t.contact.emailHeader}</div>
                  <div className="text-sm font-semibold text-slate-900 mt-0.5">
                    <a href="mailto:mrhs1123800@gmail.com" className="font-mono text-sky-800 hover:text-sky-950 hover:underline">
                      mrhs1123800@gmail.com
                    </a>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">অফিসিয়াল ইমেইল যোগাযোগ</div>
                </div>
              </div>

              {/* Official Facebook Profile Link */}
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#1877F2]/10 text-[#1877F2] flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="font-black text-lg">f</span>
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">অফিসিয়াল ফেসবুক পেজ</div>
                  <div className="text-sm font-semibold text-slate-900 mt-0.5">
                    <a
                      href="https://www.facebook.com/profile.php?id=100071302135033"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-blue-700 hover:text-blue-900 hover:underline font-medium"
                    >
                      <span>মদনপুর রহমানিয়া উচ্চ বিদ্যালয় (Facebook Profile)</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">নিয়মিত প্রাতিষ্ঠানিক কার্যক্রম ও ভিডিও পোস্ট</div>
                </div>
              </div>

              {/* Office Hours */}
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-800 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t.contact.hoursHeader}</div>
                  <div className="text-xs sm:text-sm text-slate-700 mt-0.5 leading-relaxed">
                    {t.contact.hoursValue}
                  </div>
                </div>
              </div>

              {/* Interactive Google Map Link */}
              <div className="pt-2">
                <a
                  href="https://maps.google.com/?q=Madanpur+Rahmania+High+School+Bandar+Narayanganj"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#0F2C59] hover:bg-[#153e7e] text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-colors shadow-sm"
                >
                  <MapPin className="w-4 h-4 text-amber-400" />
                  <span>{t.contact.googleMapsBtn}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

            </div>

            {/* Quick Summary Note */}
            <div className="bg-sky-50/70 border border-sky-100 rounded-xl p-4 text-xs text-sky-950">
              <span className="font-bold">প্রাতিষ্ঠানিক কোড স্মারক:</span> ইআইআইএন (EIIN) <span className="font-mono font-bold">১১২৩৮০</span> · পরীক্ষা কেন্দ্র কোড <span className="font-mono font-bold">৮৪৮</span> (মাধ্যমিক ও উচ্চ মাধ্যমিক শিক্ষা বোর্ড, ঢাকা)।
            </div>

          </div>

          {/* Right Column: Inquiry Form */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
            <h3 className="text-xl font-bold text-slate-900 mb-2">
              {t.contact.formTitle}
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 mb-6">
              ভর্তি, সনদপত্র কিংবা সাধারণ তথ্যের জন্য নিচের ফর্মটি পূরণ করুন।
            </p>

            {submitStatus === 'success' && (
              <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-emerald-900 font-medium">
                  {t.contact.successMsg}
                </div>
              </div>
            )}

            {submitStatus === 'error' && (
              <div className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-rose-900 font-medium">
                  {errorMessage || t.contact.errorMsg}
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Anti-spam honeypot (hidden from human users) */}
              <input
                type="text"
                name="honeypot"
                value={formData.honeypot}
                onChange={handleChange}
                style={{ display: 'none' }}
                tabIndex={-1}
                autoComplete="off"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    {t.contact.nameLabel} *
                  </label>
                  <input
                    type="text"
                    name="sender_name"
                    required
                    value={formData.sender_name}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600"
                    placeholder="আপনার পূর্ণ নাম"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    {t.contact.emailLabel} *
                  </label>
                  <input
                    type="email"
                    name="sender_email"
                    required
                    value={formData.sender_email}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600"
                    placeholder="example@mail.com"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    {t.contact.phoneLabel}
                  </label>
                  <input
                    type="tel"
                    name="sender_phone"
                    value={formData.sender_phone}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600"
                    placeholder="০১৭xxxxxxxx"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    {t.contact.subjectLabel} *
                  </label>
                  <input
                    type="text"
                    name="subject"
                    required
                    value={formData.subject}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600"
                    placeholder="অনুসন্ধানের বিষয়"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  {t.contact.messageLabel} *
                </label>
                <textarea
                  name="message"
                  required
                  rows={4}
                  value={formData.message}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600"
                  placeholder="আপনার বিস্তারিত বার্তা লিখুন..."
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#0F2C59] hover:bg-[#153e7e] text-white font-bold px-6 py-3 rounded-lg text-sm shadow transition-colors disabled:opacity-50"
              >
                <Send className="w-4 h-4 text-amber-400" />
                <span>{isSubmitting ? t.contact.submitting : t.contact.submitBtn}</span>
              </button>
            </form>
          </div>

        </div>

      </div>
    </section>
  );
}
