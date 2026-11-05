# Research Methodology & Verification Framework

## 1. Multi-Tier Source Classification Framework
To maintain historical accuracy and prevent ungrounded assertions, all discovered information is categorized into one of five certainty tiers:

- **Tier A (Official & Statutorily Verified):** 
  - Official gazettes and notices of the Ministry of Education (MoE), Directorate of Secondary and Higher Education (DSHE), and Board of Intermediate and Secondary Education (BISE), Dhaka.
  - Government educational portals (e.g., `deb112380.dhakaeducationboard.gov.bd`).
  - Legal gazettes, SSC exam center allotment notices, and registered institutional directories.
- **Tier B (Reputable Secondary & Academic Sources):**
  - Peer-reviewed research, established national press publications (e.g., Prothom Alo, Daily Star, News Narayanganj 24, Dainik Bangla, Shiksha Barta).
  - Published alumni memoirs, corporate founder profiles (e.g., Future Startup executive interviews).
- **Tier C (Public Community & Social Media Evidence):**
  - Publicly accessible Facebook groups/pages of students, teachers, and local cultural entities.
  - Public YouTube documentary and drone/street-view videos.
  - *Constraint:* Used strictly for contextual discovery, visual identification, and event corroboration. No private profiles or minor identities are scraped.
- **Tier D (Unverified Information):**
  - Self-published online directory listings, user-edited forum snippets lacking primary citations.
  - *Protocol:* Flagged with `NOT FOUND - SCHOOL AUTHORITY VERIFICATION REQUIRED`.
- **Tier E (Conflicting Evidence):**
  - Incongruent oral histories, differing founder accounts, or divergent establishment dates across archives.
  - *Protocol:* Preserved side-by-side with full evidentiary documentation in `07_SOURCE_DATABASE/conflicting_information.md`.

## 2. Institutional Disambiguation Protocol
"Rahmania" and "Rahmatia" are common institutional names throughout Bangladesh. Strict disambiguation criteria were applied:
1. **Name Matching:** Must explicitly reference "Madanpur Rahmania High School" or "মদনপুর রহমানিয়া উচ্চ বিদ্যালয়".
2. **Geographical Coordinates:** Must strictly correlate to Madanpur Union, Bandar Upazila, Narayanganj District (Adjacent to Dhaka-Chittagong Highway, Madanpur Bus Stand, and Nazim Uddin Bhuiyan College).
3. **EIIN Verification:** Must align with Dhaka Education Board institute ID `112380`.
4. **Exclusion Filter:** 
   - Institutions named "Madanpur High School" in Monirampur, Jashore (EIIN 116144) were segregated and excluded.
   - Institutions named "Madanpur Shah Sultan High School" in Netrokona (EIIN 113148) were segregated and excluded.
   - Institutions named "Galimpur Rahmania High School" (Dhaka) or "Rahmania High School" in Panchlaish, Chittagong were segregated and excluded.

## 3. Digital Asset and Photographic Ethics Protocol
- Only publicly hosted media published without explicit DRM or access barriers were referenced.
- Minor Protection Standard: In accordance with global ethical standards, student images from public social posts are categorized under restricted consent guidelines requiring formal parental/institutional consent prior to promotional web deployment.
- Watermarks, metadata signatures, and original source URLs are retained intact.
