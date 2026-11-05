# Multilingual Localization Strategy (Bangla & English)

## 1. Architectural Foundation
The internationalization strategy relies on **`next-intl`** integrated with the Next.js App Router:
- Sub-path routing: `/bn` (Default locale, reflecting primary community language) and `/en` (Global and secondary communication).
- Automatic locale detection based on browser headers with cookie override.
- Strict message catalog separation: `locales/bn.json` and `locales/en.json`.

## 2. Bengali Typographic Engineering
- **Challenge:** Inconsistent Bengali complex script rendering (যুক্তাক্ষর) on older devices.
- **Solution:** 
  - Self-host optimized WOFF2 font files for **Hind Siliguri** and **Noto Sans Bengali** via `next/font/google`.
  - Apply `font-display: swap` to prevent Flash of Invisible Text (FOIT).
  - Fine-tune line-height (`leading-relaxed` / 1.75) to prevent vertical clipping of Bengali vowel signs (হ্রস্ব-ই কার, দীর্ঘ-ঈ কার, য-ফলা).

## 3. Translation Parity & Completeness Matrix
All statutory fields, section headers, navigation labels, and administrative notices must maintain strict translation parity. When official notices are released exclusively in Bengali by education boards, English summaries are paired alongside the original PDF.
