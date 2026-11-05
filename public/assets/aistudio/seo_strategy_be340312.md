# Search Engine Optimization (SEO) & Discoverability Strategy

## 1. Semantic Tagging & On-Page SEO
- Target Primary Keywords:
  - English: *Madanpur Rahmania High School*, *Madanpur School Narayanganj*, *EIIN 112380*, *Bandar Secondary School*.
  - Bengali: *মদনপুর রহমানিয়া উচ্চ বিদ্যালয়*, *মদনপুর স্কুল*, *বন্দর নারায়ণগঞ্জ হাই স্কুল*, *ইআইআইএন ১১২৩৮০*.
- Standardized title tags: `Page Title | Madanpur Rahmania High School - EIIN 112380`

## 2. Structured Data (JSON-LD Schema.org)
Every page includes embedded Schema.org metadata:
```json
{
  "@context": "https://schema.org",
  "@type": "HighSchool",
  "name": "Madanpur Rahmania High School",
  "alternateName": "মদনপুর রহমানিয়া উচ্চ বিদ্যালয়",
  "identifier": "EIIN-112380",
  "foundingDate": "1937",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "Madanpur",
    "addressLocality": "Bandar",
    "addressRegion": "Narayanganj",
    "postalCode": "1411",
    "addressCountry": "BD"
  },
  "geo": {
    "@type": "GeoCoordinates",
    "latitude": "23.69225",
    "longitude": "90.54703"
  },
  "telephone": "+8801855908201",
  "url": "https://madanpurrahmania.edu.bd"
}
```
