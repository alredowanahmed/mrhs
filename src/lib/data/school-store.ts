import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';
import { broadcastTableUpdate, RealtimeTable } from '@/lib/supabase/realtime';

export interface TeacherRecord {
  id: string;
  serial_number: number;
  name_bn: string;
  name_en: string;
  designation_bn: string;
  designation_en: string;
  department: string;
  subject?: string | null;
  bio?: string | null;
  qualification_bn?: string | null;
  qualification_en?: string | null;
  photo_url?: string | null;
  phone?: string | null;
  mobile_number?: string | null;
  email?: string | null;
  display_order: number;
  is_active: boolean;
  is_published: boolean;
  needs_verification?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface NoticeRecord {
  id: string;
  title_bn: string;
  title_en: string;
  content_bn: string;
  content_en: string;
  category: 'academic' | 'exam' | 'admission' | 'administrative' | 'emergency';
  is_pinned?: boolean;
  file_url?: string;
  file_name?: string;
  status?: 'draft' | 'published' | 'archived';
  published_at: string;
  created_at?: string;
  updated_at?: string;
}

export interface GalleryRecord {
  image_id: string;
  id?: string;
  title_bn: string;
  title_en: string;
  description_bn?: string | null;
  description_en?: string | null;
  category: string;
  storage_path: string;
  source_url?: string | null;
  copyright_owner: string;
  attribution: string;
  rights_status: string;
  consent_status: string;
  approval_status: string;
  is_published: boolean;
  is_hero: boolean;
  uploaded_at: string;
}

export interface DownloadRecord {
  id: string;
  title_bn: string;
  title_en: string;
  category: 'syllabus' | 'routine' | 'admission' | 'form' | 'calendar' | 'general';
  file_url: string;
  file_name?: string;
  file_size_bytes?: number;
  created_at?: string;
}

export interface NewsRecord {
  id: string;
  title_bn: string;
  title_en: string;
  summary_bn: string;
  summary_en: string;
  content_bn: string;
  content_en: string;
  cover_image_url?: string;
  status: string;
  published_at: string;
  created_at?: string;
}

export interface EventRecord {
  id: string;
  title_bn: string;
  title_en: string;
  description_bn?: string;
  description_en?: string;
  start_date: string;
  end_date?: string;
  location: string;
  status: string;
  created_at?: string;
}

// ==============================================================================
// 1. DEFAULT INSTITUTIONAL SEED RECORDS (Madanpur Rahmania High School, EIIN 112380)
// ==============================================================================

export const SEED_NOTICES: NoticeRecord[] = [
  {
    id: 'not-01',
    title_bn: 'মাধ্যমিক স্তরের একাডেমিক কার্যক্রম ও সরকারি নীতিমালা ২০২৬ সংক্রান্ত প্রজ্ঞাপন',
    title_en: 'Secondary Academic Operations and Official Ministry Directives 2026',
    content_bn: 'ঢাকা শিক্ষা বোর্ড ও মাউশি নির্দেশিকা মোতাবেক ষষ্ঠ থেকে দশম শ্রেণির পাঠ্যক্রম ও মূল্যায়ন কাঠামো যথাযথভাবে বাস্তবায়নের জন্য সম্মানিত শিক্ষক ও অভিভাবকদের দৃষ্টি আকর্ষণ করা যাচ্ছে।',
    content_en: 'In accordance with Board of Intermediate and Secondary Education, Dhaka and DSHE directives, curriculum and evaluation guidelines for Classes 6 to 10 are strictly observed.',
    category: 'academic',
    is_pinned: true,
    status: 'published',
    published_at: '2026-03-15T09:00:00Z',
    file_url: '/assets/aistudio/dhaka_education_board_notice_2026_eiin_112380_ec54a985.pdf',
    file_name: 'board_circular_2026_eiin_112380.pdf'
  },
  {
    id: 'not-02',
    title_bn: 'ঢাকা শিক্ষা বোর্ড পরীক্ষা কেন্দ্র তালিকা ও কেন্দ্র কোড ৮৪৮ সংক্রান্ত বিবরণ',
    title_en: 'Dhaka Education Board Examination Center List and Center Code 848',
    content_bn: 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ের আওতাভুক্ত বন্দর অঞ্চলের এসএসসি ও সমমান পরীক্ষা কেন্দ্র (কোড: ৮৪৮) সংক্রান্ত প্রাতিষ্ঠানিক নোটিশ।',
    content_en: 'Official Gazette documentation confirming examination center code 848 for Bandar, Narayanganj under BISE Dhaka.',
    category: 'exam',
    is_pinned: true,
    status: 'published',
    published_at: '2026-02-10T10:30:00Z',
    file_url: '/assets/aistudio/dhaka_education_board_center_list_2020_eiin_112380_32c07a7c.pdf',
    file_name: 'center_code_848_gazette.pdf'
  },
  {
    id: 'not-03',
    title_bn: 'শিক্ষা মন্ত্রণালয় কেন্দ্রীয় ডিজিটাল লটারি ও ষষ্ঠ শ্রেণির ভর্তি নির্দেশিকা',
    title_en: 'Ministry of Education Centralized Digital Lottery & Class 6 Admission Directives',
    content_bn: 'সরকারি ডিজিটাল লটারি প্রক্রিয়ার মাধ্যমে ষষ্ঠ শ্রেণিতে শিক্ষার্থী ভর্তি সংক্রান্ত সরকারি ওয়েব পোর্টালের সময়সূচি ও আবেদনের সাধারণ শর্তাবলী।',
    content_en: 'Schedule, terms, and conditions for secondary school admission via the official government centralized lottery portal.',
    category: 'admission',
    is_pinned: false,
    status: 'published',
    published_at: '2026-01-20T11:00:00Z',
    file_url: '/assets/aistudio/admission_information_2bfc6675.md',
    file_name: 'admission_guidelines_class6.pdf'
  },
  {
    id: 'not-04',
    title_bn: 'বিদ্যালয় পরিচালনা ও প্রাতিষ্ঠানিক তথ্য যাচাইকরণ সংক্রান্ত প্রশাসনিক বিজ্ঞপ্তি',
    title_en: 'Administrative Circular Regarding School Record Verification',
    content_bn: 'বিদ্যালয়ের প্রাতিষ্ঠানিক ডিজিটাল ডাটাবেজ হালনাগাদ ও ম্যানেজিং কমিটির নথিপত্র সংরক্ষণের কার্যক্রম চলমান রয়েছে।',
    content_en: 'Ongoing administrative updates and verification of official school institutional records.',
    category: 'administrative',
    is_pinned: false,
    status: 'published',
    published_at: '2026-01-05T08:30:00Z'
  }
];

export const SEED_TEACHERS: TeacherRecord[] = [
  {
    id: 'teacher-01',
    serial_number: 1,
    name_bn: 'মোঃ আমান উল্লাহ',
    name_en: 'Md. Aman Ullah',
    designation_bn: 'প্রধান শিক্ষক',
    designation_en: 'Head Teacher',
    department: 'প্রশাসন ও শিক্ষা ব্যবস্থাপনা (Administration)',
    subject: 'শিক্ষা প্রশাসন ও গণিত',
    bio: 'সদস্য সচিব, পরিচালনা পর্ষদ ও প্রশাসনিক প্রধান। দীর্ঘ প্রাতিষ্ঠানিক অভিজ্ঞতা সম্পন্ন শিক্ষাবিদ।',
    qualification_bn: 'বি.এসসি (অনার্স), এম.এসসি (গণিত), বি.এড, এম.এড (১ম শ্রেণি)',
    qualification_en: 'B.Sc (Hons), M.Sc (Mathematics), B.Ed, M.Ed (1st Class)',
    photo_url: 'https://e.top4top.io/p_39650apt91.png',
    phone: '০১৭xxxxxxxx',
    mobile_number: '০১৭xxxxxxxx',
    email: 'headmaster@mrhs.edu.bd',
    display_order: 1,
    is_active: true,
    is_published: true,
    needs_verification: false
  },
  {
    id: 'teacher-02',
    serial_number: 2,
    name_bn: 'সহকারী প্রধান শিক্ষক',
    name_en: 'Assistant Head Teacher',
    designation_bn: 'সহকারী প্রধান শিক্ষক',
    designation_en: 'Assistant Head Teacher',
    department: 'একাডেমিক শৃঙ্খলা ও পরীক্ষা নিয়ন্ত্রণ',
    subject: 'ইংরেজি ও প্রশাসন',
    bio: 'দৈনন্দিন একাডেমিক সময়সূচি, শৃঙ্খলা ও অভ্যন্তরীণ মূল্যায়ন তত্ত্বাবধায়ক।',
    qualification_bn: 'বি.এ (অনার্স), এম.এ (ইংরেজি), বি.এড',
    qualification_en: 'B.A (Hons), M.A (English), B.Ed',
    photo_url: '',
    phone: '০১৮xxxxxxxx',
    email: 'asst.head@mrhs.edu.bd',
    display_order: 2,
    is_active: true,
    is_published: true,
    needs_verification: false
  },
  {
    id: 'teacher-03',
    serial_number: 3,
    name_bn: 'সিনিয়র শিক্ষক (পদার্থবিজ্ঞান)',
    name_en: 'Senior Teacher (Physics)',
    designation_bn: 'সিনিয়র সহকারী শিক্ষক',
    designation_en: 'Senior Assistant Teacher',
    department: 'বিজ্ঞান বিভাগ (Science)',
    subject: 'পদার্থবিজ্ঞান ও সাধারণ বিজ্ঞান',
    qualification_bn: 'বি.এসসি (অনার্স), এম.এসসি (পদার্থবিজ্ঞান), বি.এড',
    qualification_en: 'B.Sc (Hons), M.Sc (Physics), B.Ed',
    photo_url: '',
    phone: '০১৯xxxxxxxx',
    email: 'physics@mrhs.edu.bd',
    display_order: 3,
    is_active: true,
    is_published: true,
    needs_verification: false
  },
  {
    id: 'teacher-04',
    serial_number: 4,
    name_bn: 'সিনিয়র শিক্ষক (রসায়ন)',
    name_en: 'Senior Teacher (Chemistry)',
    designation_bn: 'সিনিয়র সহকারী শিক্ষক',
    designation_en: 'Senior Assistant Teacher',
    department: 'বিজ্ঞান বিভাগ (Science)',
    subject: 'রসায়ন ও পরিবেশ বিজ্ঞান',
    qualification_bn: 'বি.এসসি (অনার্স), এম.এসসি (রসায়ন), বি.এড',
    qualification_en: 'B.Sc (Hons), M.Sc (Chemistry), B.Ed',
    photo_url: '',
    phone: '০১৬xxxxxxxx',
    email: 'chemistry@mrhs.edu.bd',
    display_order: 4,
    is_active: true,
    is_published: true,
    needs_verification: false
  },
  {
    id: 'teacher-05',
    serial_number: 5,
    name_bn: 'সিনিয়র শিক্ষক (জীববিজ্ঞান)',
    name_en: 'Senior Teacher (Biology)',
    designation_bn: 'সিনিয়র সহকারী শিক্ষক',
    designation_en: 'Senior Assistant Teacher',
    department: 'বিজ্ঞান বিভাগ (Science)',
    subject: 'জীববিজ্ঞান ও কৃষি শিক্ষা',
    qualification_bn: 'বি.এসসি (অনার্স), এম.এসসি (উদ্ভিদবিজ্ঞান/প্রাণিবিজ্ঞান), বি.এড',
    qualification_en: 'B.Sc (Hons), M.Sc (Botany), B.Ed',
    photo_url: '',
    phone: '০১৭xxxxxxxx',
    email: 'biology@mrhs.edu.bd',
    display_order: 5,
    is_active: true,
    is_published: true,
    needs_verification: false
  },
  {
    id: 'teacher-06',
    serial_number: 6,
    name_bn: 'সিনিয়র শিক্ষক (উচ্চতর গণিত)',
    name_en: 'Senior Teacher (Higher Math)',
    designation_bn: 'সিনিয়র সহকারী শিক্ষক',
    designation_en: 'Senior Assistant Teacher',
    department: 'বিজ্ঞান বিভাগ (Science)',
    subject: 'উচ্চতর গণিত ও সাধারণ গণিত',
    qualification_bn: 'বি.এসসি (অনার্স), এম.এসসি (গণিত), বি.এড',
    qualification_en: 'B.Sc (Hons), M.Sc (Mathematics), B.Ed',
    photo_url: '',
    phone: '০১৮xxxxxxxx',
    email: 'math@mrhs.edu.bd',
    display_order: 6,
    is_active: true,
    is_published: true,
    needs_verification: false
  },
  {
    id: 'teacher-07',
    serial_number: 7,
    name_bn: 'সিনিয়র শিক্ষক (বাংলা)',
    name_en: 'Senior Teacher (Bangla)',
    designation_bn: 'সিনিয়র সহকারী শিক্ষক',
    designation_en: 'Senior Assistant Teacher',
    department: 'ভাষা ও সাহিত্য বিভাগ (Bangla)',
    subject: 'বাংলা ১ম ও ২য় পত্র',
    qualification_bn: 'বি.এ (অনার্স), এম.এ (বাংলা সাহিত্য), বি.এড',
    qualification_en: 'B.A (Hons), M.A (Bangla), B.Ed',
    photo_url: '',
    phone: '০১৯xxxxxxxx',
    email: 'bangla@mrhs.edu.bd',
    display_order: 7,
    is_active: true,
    is_published: true,
    needs_verification: false
  },
  {
    id: 'teacher-08',
    serial_number: 8,
    name_bn: 'সিনিয়র শিক্ষক (ইংরেজি)',
    name_en: 'Senior Teacher (English)',
    designation_bn: 'সিনিয়র সহকারী শিক্ষক',
    designation_en: 'Senior Assistant Teacher',
    department: 'ভাষা ও সাহিত্য বিভাগ (English)',
    subject: 'ইংরেজি ১ম ও ২য় পত্র',
    qualification_bn: 'বি.এ (অনার্স), এম.এ (ইংরেজি ভাষা ও সাহিত্য), বি.এড',
    qualification_en: 'B.A (Hons), M.A (English), B.Ed',
    photo_url: '',
    phone: '০১৭xxxxxxxx',
    email: 'english@mrhs.edu.bd',
    display_order: 8,
    is_active: true,
    is_published: true,
    needs_verification: false
  },
  {
    id: 'teacher-09',
    serial_number: 9,
    name_bn: 'সিনিয়র শিক্ষক (হিসাববিজ্ঞান)',
    name_en: 'Senior Teacher (Accounting)',
    designation_bn: 'সিনিয়র সহকারী শিক্ষক',
    designation_en: 'Senior Assistant Teacher',
    department: 'ব্যবসায় শিক্ষা বিভাগ (Business Studies)',
    subject: 'হিসাববিজ্ঞান ও ফিন্যান্স',
    qualification_bn: 'বি.কম (অনার্স), এম.কম (হিসাববিজ্ঞান), বি.এড',
    qualification_en: 'B.Com (Hons), M.Com (Accounting), B.Ed',
    photo_url: '',
    phone: '০১৬xxxxxxxx',
    email: 'accounting@mrhs.edu.bd',
    display_order: 9,
    is_active: true,
    is_published: true,
    needs_verification: false
  },
  {
    id: 'teacher-10',
    serial_number: 10,
    name_bn: 'সিনিয়র শিক্ষক (ব্যবসায় উদ্যোগ)',
    name_en: 'Senior Teacher (Business Ent.)',
    designation_bn: 'সিনিয়র সহকারী শিক্ষক',
    designation_en: 'Senior Assistant Teacher',
    department: 'ব্যবসায় শিক্ষা বিভাগ (Business Studies)',
    subject: 'ব্যবসায় উদ্যোগ ও অর্থনীতি',
    qualification_bn: 'বি.বি.এস (অনার্স), এম.বি.এস (ব্যবস্থাপনা), বি.এড',
    qualification_en: 'BBS (Hons), MBS (Management), B.Ed',
    photo_url: '',
    phone: '০১৮xxxxxxxx',
    email: 'business@mrhs.edu.bd',
    display_order: 10,
    is_active: true,
    is_published: true,
    needs_verification: false
  },
  {
    id: 'teacher-11',
    serial_number: 11,
    name_bn: 'সিনিয়র শিক্ষক (বাংলাদেশ ও বিশ্বপরিচয়)',
    name_en: 'Senior Teacher (BGS)',
    designation_bn: 'সিনিয়র সহকারী শিক্ষক',
    designation_en: 'Senior Assistant Teacher',
    department: 'মানবিক বিভাগ (Humanities)',
    subject: 'বাংলাদেশ ও বিশ্বপরিচয় এবং পৌরনীতি',
    qualification_bn: 'বি.এস.এস (অনার্স), এম.এস.এস (রাষ্ট্রবিজ্ঞান), বি.এড',
    qualification_en: 'B.S.S (Hons), M.S.S (Political Science), B.Ed',
    photo_url: '',
    phone: '০১৯xxxxxxxx',
    email: 'bgs@mrhs.edu.bd',
    display_order: 11,
    is_active: true,
    is_published: true,
    needs_verification: false
  },
  {
    id: 'teacher-12',
    serial_number: 12,
    name_bn: 'সিনিয়র শিক্ষক (ইতিহাস ও ভূগোল)',
    name_en: 'Senior Teacher (History & Geo)',
    designation_bn: 'সিনিয়র সহকারী শিক্ষক',
    designation_en: 'Senior Assistant Teacher',
    department: 'মানবিক বিভাগ (Humanities)',
    subject: 'বাংলাদেশের ইতিহাস, বিশ্বসভ্যতা ও ভূগোল',
    qualification_bn: 'বি.এ (অনার্স), এম.এ (ইতিহাস), বি.এড',
    qualification_en: 'B.A (Hons), M.A (History), B.Ed',
    photo_url: '',
    phone: '০১৭xxxxxxxx',
    email: 'history@mrhs.edu.bd',
    display_order: 12,
    is_active: true,
    is_published: true,
    needs_verification: false
  },
  {
    id: 'teacher-13',
    serial_number: 13,
    name_bn: 'সহকারী শিক্ষক (আইসিটি ও কম্পিউটার)',
    name_en: 'Assistant Teacher (ICT)',
    designation_bn: 'সহকারী শিক্ষক (তথ্য ও যোগাযোগ প্রযুক্তি)',
    designation_en: 'Assistant Teacher (ICT)',
    department: 'আইসিটি ও ডিজিটাল ল্যাব (ICT)',
    subject: 'তথ্য ও যোগাযোগ প্রযুক্তি এবং মাল্টিমিডিয়া',
    qualification_bn: 'বি.এসসি (কম্পিউটার সায়েন্স) / পিজিডিআইটি',
    qualification_en: 'B.Sc (Computer Science) / PGDIT',
    photo_url: '',
    phone: '০১৬xxxxxxxx',
    email: 'ict@mrhs.edu.bd',
    display_order: 13,
    is_active: true,
    is_published: true,
    needs_verification: false
  },
  {
    id: 'teacher-14',
    serial_number: 14,
    name_bn: 'সহকারী শিক্ষক (ইসলাম ও নৈতিক শিক্ষা)',
    name_en: 'Assistant Teacher (Islamic Studies)',
    designation_bn: 'সহকারী শিক্ষক (ধর্মীয় শিক্ষা)',
    designation_en: 'Assistant Teacher (Religious Education)',
    department: 'ধর্মীয় ও নৈতিক শিক্ষা (Religious Studies)',
    subject: 'ইসলাম ও নৈতিক শিক্ষা এবং আরবি',
    qualification_bn: 'কামিল (হাদিস/ফিকহ), এম.এ (ইসলামিক স্টাডিজ), বি.এড',
    qualification_en: 'Kamil (Hadith), M.A (Islamic Studies), B.Ed',
    photo_url: '',
    phone: '০১৮xxxxxxxx',
    email: 'islamic@mrhs.edu.bd',
    display_order: 14,
    is_active: true,
    is_published: true,
    needs_verification: false
  },
  {
    id: 'teacher-15',
    serial_number: 15,
    name_bn: 'সহকারী শিক্ষক (হিন্দুধর্ম ও নৈতিক শিক্ষা)',
    name_en: 'Assistant Teacher (Hindu Religion)',
    designation_bn: 'সহকারী শিক্ষক (ধর্মীয় শিক্ষা)',
    designation_en: 'Assistant Teacher (Religious Education)',
    department: 'ধর্মীয় ও নৈতিক শিক্ষা (Religious Studies)',
    subject: 'হিন্দুধর্ম ও নৈতিক শিক্ষা এবং সংস্কৃত',
    qualification_bn: 'বি.এ (অনার্স), এম.এ (সংস্কৃত ও পালি), বি.এড',
    qualification_en: 'B.A (Hons), M.A, B.Ed',
    photo_url: '',
    phone: '০১৯xxxxxxxx',
    email: 'hindu.studies@mrhs.edu.bd',
    display_order: 15,
    is_active: true,
    is_published: true,
    needs_verification: false
  },
  {
    id: 'teacher-16',
    serial_number: 16,
    name_bn: 'সহকারী শিক্ষক (শারীরিক শিক্ষা ও স্বাস্থ্য)',
    name_en: 'Assistant Teacher (Physical Education)',
    designation_bn: 'সহকারী শিক্ষক (শারীরিক শিক্ষা)',
    designation_en: 'Assistant Teacher (Physical Education)',
    department: 'ক্রীড়া ও শারীরিক বিকাশ (Physical Ed)',
    subject: 'শারীরিক শিক্ষা, স্বাস্থ্য ও খেলাধুলা',
    qualification_bn: 'বি.পি.এড (শারীরিক শিক্ষা)',
    qualification_en: 'B.P.Ed (Physical Education)',
    photo_url: '',
    phone: '০১৭xxxxxxxx',
    email: 'sports@mrhs.edu.bd',
    display_order: 16,
    is_active: true,
    is_published: true,
    needs_verification: false
  },
  {
    id: 'teacher-17',
    serial_number: 17,
    name_bn: 'সহকারী শিক্ষক (চারু ও কারুকলা)',
    name_en: 'Assistant Teacher (Arts & Crafts)',
    designation_bn: 'সহকারী শিক্ষক (চারু ও কারু)',
    designation_en: 'Assistant Teacher (Arts & Crafts)',
    department: 'চারু ও কারুকলা বিভাগ (Fine Arts)',
    subject: 'চারু ও কারুকলা এবং সৃজনশীল শিক্ষা',
    qualification_bn: 'বি.এফ.এ (অঙ্কন ও চিত্রায়ণ)',
    qualification_en: 'B.F.A (Drawing & Painting)',
    photo_url: '',
    phone: '০১৬xxxxxxxx',
    email: 'arts@mrhs.edu.bd',
    display_order: 17,
    is_active: true,
    is_published: true,
    needs_verification: false
  },
  {
    id: 'teacher-18',
    serial_number: 18,
    name_bn: 'সহকারী শিক্ষক (কৃষি শিক্ষা)',
    name_en: 'Assistant Teacher (Agriculture)',
    designation_bn: 'সহকারী শিক্ষক (কৃষি শিক্ষা)',
    designation_en: 'Assistant Teacher (Agriculture)',
    department: 'বিজ্ঞান ও ফলিত শিক্ষা (Applied Science)',
    subject: 'কৃষি শিক্ষা ও পরিবেশ',
    qualification_bn: 'বি.এসসি (কৃষি বিজ্ঞান), বি.এড',
    qualification_en: 'B.Sc (Agri Science), B.Ed',
    photo_url: '',
    phone: '০১৮xxxxxxxx',
    email: 'agri@mrhs.edu.bd',
    display_order: 18,
    is_active: true,
    is_published: true,
    needs_verification: false
  }
];

export const SEED_GALLERY: GalleryRecord[] = [
  {
    image_id: 'img-historic-building-01',
    title_bn: 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয় মূল ঐতিহ্যবাহী ভবন (স্থাপিত ১৯৩৭ ইং)',
    title_en: 'Historic Main Campus Building (Established 1937 AD)',
    description_bn: 'প্রতিষ্ঠানের মূল সম্মুখভাগে দৃশ্যমান ঐতিহাসিক ফলক: "মদনপুর রহমানিয়া উচ্চ বিদ্যালয়, স্থাপিত ১৯৩৭ ইং", সুবিশাল নারকেল গাছ ও মনোরম ক্যাম্পাস প্রাঙ্গণ।',
    description_en: 'Historic central facade inscribed with "Madanpur Rahmania High School, Established 1937 AD" showing the traditional academic building and courtyard.',
    category: 'School Campus',
    storage_path: '/assets/images/madanpur_hero_primary.jpg',
    source_url: 'https://maps.app.goo.gl/G63D7mgewmSemDea6',
    copyright_owner: 'Madanpur Rahmania High School',
    attribution: 'Verified Authentic Campus Photograph · Google Maps Official Listing',
    rights_status: 'owned_by_school',
    consent_status: 'no_identifiable_minors',
    approval_status: 'approved',
    is_published: true,
    is_hero: true,
    uploaded_at: '2026-04-05T09:00:00Z'
  },
  {
    image_id: 'img-authentic-building-01',
    title_bn: 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয় প্রধান বহুতল একাডেমিক ভবন',
    title_en: 'Main Academic Multi-Storied School Building',
    description_bn: 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ের চারতলা বিশিষ্ট আধুনিক একাডেমিক ভবন, প্রধান ফটক ও প্রাঙ্গণ চত্বর (নির্মাণ সাল: ২০২০ ইং, শিক্ষা প্রকৌশল অধিদপ্তর)।',
    description_en: 'Authentic photograph of the multi-storied modern academic building and front gateway of Madanpur Rahmania High School in Bandar, Narayanganj.',
    category: 'Main Building',
    storage_path: '/assets/images/madanpur_school_campus_authentic.jpg',
    source_url: 'https://maps.app.goo.gl/NN9viU6ce78harA29',
    copyright_owner: 'Madanpur Rahmania High School',
    attribution: 'Verified Authentic Campus Photograph · Google Maps Official Listing',
    rights_status: 'owned_by_school',
    consent_status: 'no_identifiable_minors',
    approval_status: 'approved',
    is_published: true,
    is_hero: false,
    uploaded_at: '2026-04-01T08:00:00Z'
  }
];

export const SEED_DOWNLOADS: DownloadRecord[] = [
  {
    id: 'dl-01',
    title_bn: 'ঢাকা শিক্ষা বোর্ড পরীক্ষার কেন্দ্র তালিকা ও নির্দেশনা (কোড: ৮৪৮)',
    title_en: 'Dhaka Education Board Examination Center List & Instructions (Code: 848)',
    category: 'routine',
    file_url: '/assets/aistudio/dhaka_education_board_center_list_2020_eiin_112380_32c07a7c.pdf',
    file_name: 'center_code_848.pdf',
    file_size_bytes: 1258291
  },
  {
    id: 'dl-02',
    title_bn: 'মাধ্যমিক শিক্ষা কার্যক্রম ও বোর্ড প্রজ্ঞাপন ২০২৬ (ইআইআইএন: ১১২৩৮০)',
    title_en: 'Secondary Academic Curriculum & Board Notice 2026 (EIIN: 112380)',
    category: 'syllabus',
    file_url: '/assets/aistudio/dhaka_education_board_notice_2026_eiin_112380_ec54a985.pdf',
    file_name: 'board_circular_2026.pdf',
    file_size_bytes: 860160
  },
  {
    id: 'dl-03',
    title_bn: 'মাধ্যমিক ভর্তি নির্দেশিকা ও প্রয়োজনীয় তথ্য বিবরণী',
    title_en: 'Secondary Admission Guidelines & Criteria Checklist',
    category: 'admission',
    file_url: '/assets/aistudio/admission_information_2bfc6675.md',
    file_name: 'admission_guidelines.pdf',
    file_size_bytes: 430080
  },
  {
    id: 'dl-04',
    title_bn: 'বাৎসরিক শিক্ষা ক্যালেন্ডার ও ছুটির তালিকা রূপরেখা',
    title_en: 'Annual Academic Calendar & Holiday Schedule Outline',
    category: 'calendar',
    file_url: '/assets/aistudio/academic_overview_17916f7c.md',
    file_name: 'academic_calendar_2026.pdf',
    file_size_bytes: 573440
  }
];

export const SEED_NEWS: NewsRecord[] = [
  {
    id: 'news-01',
    title_bn: '২০২৬ শিক্ষাবর্ষে ডিজিটাল শিক্ষা ও বিজ্ঞান মেলার উদ্বোধন',
    title_en: 'Inauguration of Digital Learning & Science Exhibition 2026',
    summary_bn: 'বিদ্যালয় প্রাঙ্গণে শিক্ষার্থীদের উদ্ভাবনী বিজ্ঞান প্রজেক্ট ও রোবটিক্স কর্মশালা সফলভাবে অনুষ্ঠিত হয়েছে।',
    summary_en: 'Students showcased innovative science and robotics projects at the school annual exhibition.',
    content_bn: 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ে ডিজিটাল শিক্ষা কারিকুলাম ও বিজ্ঞান ক্লাব এর উদ্যোগে বিশেষ কর্মশালা ও বিজ্ঞান মেলার আয়োজন করা হয়। পরিচালনা পর্ষদের সভাপতি এবং প্রধান শিক্ষক মহোদয় শিক্ষার্থীদের অনুপ্রাণিত করেন।',
    content_en: 'Special workshop and science exhibition organized by the MRHS Science Club fostering digital pedagogy.',
    cover_image_url: '/assets/images/madanpur_hero_primary.jpg',
    status: 'published',
    published_at: '2026-03-20T10:00:00Z'
  },
  {
    id: 'news-02',
    title_bn: 'এসএসসি পরীক্ষায় ঈর্ষণীয় সাফল্য ও বোর্ড মেরিট সম্মাননা',
    title_en: 'Exemplary Results in Secondary School Certificate (SSC) Examinations',
    summary_bn: 'ঢাকা শিক্ষা বোর্ডের অধীনে মদনপুর রহমানিয়া উচ্চ বিদ্যালয় শতভাগ সাফল্য ও প্রশংসনীয় জিপিএ-৫ অর্জন করেছে।',
    summary_en: 'Exemplary academic achievement and GPA-5 milestones under Dhaka Education Board.',
    content_bn: 'বিগত এসএসসি পরীক্ষায় বন্দর উপজেলার অন্যতম সেরা ফলাফল অর্জন করায় বিদ্যালয় কর্তৃপক্ষ সকল শিক্ষার্থী, সম্মানিত শিক্ষক ও অভিভাবকদের আন্তরিক অভিনন্দন জানিয়েছে।',
    content_en: 'School administration honors outstanding students and dedicated faculty for top academic performance.',
    cover_image_url: '/assets/images/madanpur_school_campus_authentic.jpg',
    status: 'published',
    published_at: '2026-02-28T11:00:00Z'
  }
];

export const SEED_EVENTS: EventRecord[] = [
  {
    id: 'event-01',
    title_bn: 'বার্ষিক ক্রীড়া প্রতিযোগিতা ও পুরস্কার বিতরণী অনুষ্ঠান ২০২৬',
    title_en: 'Annual Sports Competition & Prize Giving Ceremony 2026',
    description_bn: 'বিদ্যালয়ের খেলার মাঠে অনুষ্ঠিত হবে বর্ণাঢ্য ক্রীড়া উৎসব ও বার্ষিক পুরস্কার বিতরণী।',
    description_en: 'Annual athletic events and ceremonial prize distribution at the school playground.',
    start_date: '2026-04-15T09:00:00Z',
    location: 'বিদ্যালয় খেলার মাঠ, মদনপুর, বন্দর',
    status: 'scheduled'
  },
  {
    id: 'event-02',
    title_bn: 'অভিভাবক সমাবেশ ও ষাণ্মাসিক মূল্যায়ন পরামর্শ সভা',
    title_en: 'Parents-Teachers Conference & Academic Consultation',
    description_bn: 'শিক্ষার্থীদের সার্বিক অগ্রগতি ও নতুন শিক্ষাক্রম বাস্তবায়ন বিষয়ক পরামর্শ সভা।',
    description_en: 'Comprehensive academic conference reviewing student progress and curricula implementation.',
    start_date: '2026-05-10T10:00:00Z',
    location: 'বিদ্যালয় মিলনায়তন / অডিটোরিয়াম',
    status: 'scheduled'
  }
];

// ==============================================================================
// 2. UNIFIED RESILIENT LOCAL-FIRST & SUPABASE STORAGE ENGINE
// ==============================================================================

const STORAGE_PREFIX = 'mrhs_store_';

function getSeedDataForTable(table: string): any[] {
  switch (table) {
    case 'notices':
      return SEED_NOTICES;
    case 'teachers':
      return SEED_TEACHERS;
    case 'gallery_media':
      return SEED_GALLERY;
    case 'public_downloads':
      return SEED_DOWNLOADS;
    case 'news_articles':
      return SEED_NEWS;
    case 'events':
      return SEED_EVENTS;
    default:
      return [];
  }
}

/**
 * Returns stored table data from LocalStorage if available on the client, else seed data.
 * Used for mutations, background revalidation, and post-hydration data retrieval.
 */
export function getStoredSchoolData<T>(table: string): T[] {
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(`${STORAGE_PREFIX}${table}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed as T[];
        }
      }
    } catch (err) {
      console.warn(`LocalStorage read error for table ${table}:`, err);
    }
  }
  return getSeedDataForTable(table) as T[];
}

/**
 * Returns deterministic seed data synchronously for SSR and initial client hydration.
 * Guarantees 100% hydration matching between server and client without mismatch errors.
 * Dynamic updates from LocalStorage / Supabase occur safely in useEffect.
 */
export function getSchoolDataSync<T>(table: string): T[] {
  return getSeedDataForTable(table) as T[];
}

/**
 * Loads data asynchronously with hybrid Supabase sync.
 * Reads instantly from local storage, then pulls from Supabase if online and updates local storage.
 */
export async function getSchoolData<T>(table: string): Promise<T[]> {
  const localData = getStoredSchoolData<T>(table);

  // If Supabase is configured with real credentials, sync in background
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await (supabase.from(table) as any).select('*');
      if (!error && Array.isArray(data) && data.length > 0) {
        // Cache to localStorage
        try {
          if (typeof window !== 'undefined') {
            localStorage.setItem(`${STORAGE_PREFIX}${table}`, JSON.stringify(data));
          }
        } catch {
          // ignore
        }
        return data as T[];
      }
    } catch {
      // Supabase network unreachable, return localData
    }
  }

  return localData;
}

/**
 * Saves/Inserts a new item into the unified store.
 * Persists immediately to local storage, triggers broadcast, and optionally syncs with Supabase.
 */
export async function saveSchoolRecord<T extends Record<string, any>>(
  table: RealtimeTable,
  record: T
): Promise<T> {
  const current = getStoredSchoolData<T>(table);
  
  // Ensure record has an identifier
  const recordWithId = {
    ...record,
    id: (record as any).id || ((record as any).image_id ? undefined : `gen_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`),
    created_at: (record as any).created_at || new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  const updatedList = [recordWithId, ...current];

  // 1. Save to LocalStorage immediately
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${table}`, JSON.stringify(updatedList));
    } catch (err) {
      console.warn('LocalStorage save error:', err);
    }
  }

  // 2. Broadcast across tabs and in-window listeners immediately
  broadcastTableUpdate(table);

  // 3. Sync to Supabase if configured
  if (isSupabaseConfigured) {
    try {
      await (supabase.from(table) as any).insert([recordWithId]);
    } catch (err) {
      console.warn(`Supabase background insert note for ${table}:`, err);
    }
  }

  return recordWithId as T;
}

/**
 * Updates an existing item in the unified store.
 * Persists immediately to local storage, triggers broadcast, and syncs with Supabase.
 */
export async function updateSchoolRecord<T extends Record<string, any> = Record<string, any>>(
  table: RealtimeTable,
  id: string,
  updates: Partial<T> | Record<string, any>
): Promise<T | null> {
  const current = getStoredSchoolData<T>(table);
  let updatedRecord: T | null = null;

  const updatedList = current.map((item) => {
    const itemId = item.id || item.image_id;
    if (itemId === id) {
      updatedRecord = {
        ...item,
        ...updates,
        updated_at: new Date().toISOString()
      };
      return updatedRecord;
    }
    return item;
  });

  if (!updatedRecord) {
    return null;
  }

  // 1. Save to LocalStorage immediately
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${table}`, JSON.stringify(updatedList));
    } catch (err) {
      console.warn('LocalStorage update error:', err);
    }
  }

  // 2. Broadcast update across all tabs and components
  broadcastTableUpdate(table);

  // 3. Sync to Supabase if configured
  if (isSupabaseConfigured) {
    try {
      const matchCol = table === 'gallery_media' ? 'image_id' : 'id';
      await (supabase.from(table) as any)
        .update(updates)
        .eq(matchCol, id);
    } catch (err) {
      console.warn(`Supabase background update note for ${table}:`, err);
    }
  }

  return updatedRecord;
}

/**
 * Deletes an item from the unified store.
 * Removes immediately from local storage, triggers broadcast, and syncs with Supabase.
 */
export async function deleteSchoolRecord(
  table: RealtimeTable,
  id: string
): Promise<boolean> {
  const current = getStoredSchoolData<any>(table);
  const filtered = current.filter((item) => {
    const itemId = item.id || item.image_id;
    return itemId !== id;
  });

  // 1. Save to LocalStorage immediately
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${table}`, JSON.stringify(filtered));
    } catch (err) {
      console.warn('LocalStorage delete error:', err);
    }
  }

  // 2. Broadcast across tabs and in-window listeners
  broadcastTableUpdate(table);

  // 3. Sync to Supabase if configured
  if (isSupabaseConfigured) {
    try {
      const matchCol = table === 'gallery_media' ? 'image_id' : 'id';
      await (supabase.from(table) as any).delete().eq(matchCol, id);
    } catch (err) {
      console.warn(`Supabase background delete note for ${table}:`, err);
    }
  }

  return true;
}
