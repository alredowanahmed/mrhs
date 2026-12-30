'use client';

import React, { useEffect, useState } from 'react';
import { ArrowUp, Phone, MessageCircle } from 'lucide-react';
import { useHeaderData } from '@/lib/data/use-header-data';

function toWhatsAppDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('8801') && digits.length >= 13) return digits;
  if (digits.startsWith('01') && digits.length === 11) return `88${digits}`;
  return digits;
}

export function FloatingQuickActions() {
  const header = useHeaderData();
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowTop(window.scrollY > 360);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const cleanPhone = (header.contactPhone || '').replace(/[^\d+]/g, '');
  const waDigits = toWhatsAppDigits(header.contactPhone || '');

  const handleScrollTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!showTop && !cleanPhone) return null;

  return (
    <div
      className="fixed right-4 bottom-5 z-40 flex flex-col items-center gap-2.5 no-print"
      aria-label="Quick contact and navigation"
    >
      {waDigits && (
        <a
          href={`https://wa.me/${waDigits}`}
          target="_blank"
          rel="noopener noreferrer"
          title={`WhatsApp: ${header.contactPhone}`}
          aria-label={`Message school office on WhatsApp at ${header.contactPhone}`}
          className="w-11 h-11 rounded-full bg-[#25D366] hover:bg-[#1FB858] text-white shadow-lg flex items-center justify-center transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
        >
          <MessageCircle className="w-5 h-5" />
        </a>
      )}

      {cleanPhone && (
        <a
          href={`tel:${cleanPhone}`}
          title={`কল করুন: ${header.contactPhone}`}
          aria-label={`Call school office at ${header.contactPhone}`}
          className="w-11 h-11 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white shadow-lg flex items-center justify-center transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
        >
          <Phone className="w-4 h-4" />
        </a>
      )}

      {showTop && (
        <button
          type="button"
          onClick={handleScrollTop}
          title="উপরে ফিরে যান"
          aria-label="Scroll to top"
          className="w-11 h-11 rounded-full bg-[#0F2C59] hover:bg-[#163D76] text-white shadow-lg flex items-center justify-center transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 cursor-pointer"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
