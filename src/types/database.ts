export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type NoticeCategory = 'academic' | 'exam' | 'admission' | 'administrative' | 'emergency';
export type NoticeStatus = 'draft' | 'published' | 'archived';
export type DownloadCategory = 'syllabus' | 'routine' | 'admission' | 'form' | 'calendar' | 'general';
export type ContactMessageStatus = 'unread' | 'read' | 'responded' | 'archived';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          designation: string | null;
          phone: string | null;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          designation?: string | null;
          phone?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          designation?: string | null;
          phone?: string | null;
          avatar_url?: string | null;
          updated_at?: string;
        };
      };
      user_roles: {
        Row: {
          id: string;
          user_id: string;
          role: 'super_admin' | 'admin' | 'supervisor' | 'editor' | 'teacher' | 'student' | 'guardian';
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          role: 'super_admin' | 'admin' | 'supervisor' | 'editor' | 'teacher' | 'student' | 'guardian';
          created_at?: string;
        };
        Update: {
          role?: 'super_admin' | 'admin' | 'supervisor' | 'editor' | 'teacher' | 'student' | 'guardian';
        };
      };
      notices: {
        Row: {
          id: string;
          title_bn: string;
          title_en: string;
          content_bn: string;
          content_en: string;
          category: NoticeCategory;
          is_pinned: boolean;
          file_url: string | null;
          file_name: string | null;
          status: NoticeStatus;
          published_at: string;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title_bn: string;
          title_en: string;
          content_bn: string;
          content_en: string;
          category: NoticeCategory;
          is_pinned?: boolean;
          file_url?: string | null;
          file_name?: string | null;
          status?: NoticeStatus;
          published_at?: string;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title_bn?: string;
          title_en?: string;
          content_bn?: string;
          content_en?: string;
          category?: NoticeCategory;
          is_pinned?: boolean;
          file_url?: string | null;
          file_name?: string | null;
          status?: NoticeStatus;
          published_at?: string;
          updated_at?: string;
        };
      };
      news_articles: {
        Row: {
          id: string;
          title_bn: string;
          title_en: string;
          summary_bn: string;
          summary_en: string;
          content_bn: string;
          content_en: string;
          cover_image_url: string | null;
          status: NoticeStatus;
          published_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          title_bn: string;
          title_en: string;
          summary_bn: string;
          summary_en: string;
          content_bn: string;
          content_en: string;
          cover_image_url?: string | null;
          status?: NoticeStatus;
          published_at?: string;
        };
        Update: {
          title_bn?: string;
          title_en?: string;
          summary_bn?: string;
          summary_en?: string;
          content_bn?: string;
          content_en?: string;
          cover_image_url?: string | null;
          status?: NoticeStatus;
        };
      };
      events: {
        Row: {
          id: string;
          title_bn: string;
          title_en: string;
          description_bn: string | null;
          description_en: string | null;
          start_date: string;
          end_date: string | null;
          location: string;
          status: 'scheduled' | 'ongoing' | 'completed' | 'cancelled';
          created_at: string;
        };
        Insert: {
          id?: string;
          title_bn: string;
          title_en: string;
          description_bn?: string | null;
          description_en?: string | null;
          start_date: string;
          end_date?: string | null;
          location?: string;
          status?: 'scheduled' | 'ongoing' | 'completed' | 'cancelled';
        };
        Update: {
          title_bn?: string;
          title_en?: string;
          description_bn?: string | null;
          description_en?: string | null;
          start_date?: string;
          end_date?: string | null;
          location?: string;
          status?: 'scheduled' | 'ongoing' | 'completed' | 'cancelled';
        };
      };
      gallery_albums: {
        Row: {
          id: string;
          title_bn: string;
          title_en: string;
          description_bn: string | null;
          description_en: string | null;
          cover_image_url: string | null;
          event_date: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          title_bn: string;
          title_en: string;
          description_bn?: string | null;
          description_en?: string | null;
          cover_image_url?: string | null;
          event_date?: string | null;
        };
        Update: {
          title_bn?: string;
          title_en?: string;
          description_bn?: string | null;
          description_en?: string | null;
          cover_image_url?: string | null;
          event_date?: string | null;
        };
      };
      media_assets: {
        Row: {
          id: string;
          album_id: string | null;
          title_bn: string | null;
          title_en: string | null;
          asset_type: 'image' | 'video';
          file_url: string;
          thumbnail_url: string | null;
          is_featured: boolean;
          display_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          album_id?: string | null;
          title_bn?: string | null;
          title_en?: string | null;
          asset_type?: 'image' | 'video';
          file_url: string;
          thumbnail_url?: string | null;
          is_featured?: boolean;
          display_order?: number;
        };
        Update: {
          album_id?: string | null;
          title_bn?: string | null;
          title_en?: string | null;
          asset_type?: 'image' | 'video';
          file_url?: string;
          thumbnail_url?: string | null;
          is_featured?: boolean;
          display_order?: number;
        };
      };
      gallery_media: {
        Row: {
          image_id: string;
          title_bn: string;
          title_en: string;
          description_bn: string | null;
          description_en: string | null;
          category: string;
          storage_path: string;
          source_url: string | null;
          copyright_owner: string;
          attribution: string;
          rights_status: string;
          consent_status: string;
          approval_status: string;
          is_published: boolean;
          is_hero: boolean;
          uploaded_at: string;
          updated_at: string;
        };
        Insert: {
          image_id?: string;
          title_bn: string;
          title_en: string;
          description_bn?: string | null;
          description_en?: string | null;
          category: string;
          storage_path: string;
          source_url?: string | null;
          copyright_owner?: string;
          attribution?: string;
          rights_status?: string;
          consent_status?: string;
          approval_status?: string;
          is_published?: boolean;
          is_hero?: boolean;
          uploaded_at?: string;
          updated_at?: string;
        };
        Update: {
          title_bn?: string;
          title_en?: string;
          description_bn?: string | null;
          description_en?: string | null;
          category?: string;
          storage_path?: string;
          source_url?: string | null;
          copyright_owner?: string;
          attribution?: string;
          rights_status?: string;
          consent_status?: string;
          approval_status?: string;
          is_published?: boolean;
          is_hero?: boolean;
          updated_at?: string;
        };
      };
      public_downloads: {
        Row: {
          id: string;
          title_bn: string;
          title_en: string;
          category: DownloadCategory;
          file_url: string;
          file_size_bytes: number;
          file_type: string;
          download_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title_bn: string;
          title_en: string;
          category: DownloadCategory;
          file_url: string;
          file_size_bytes?: number;
          file_type?: string;
          download_count?: number;
        };
        Update: {
          title_bn?: string;
          title_en?: string;
          category?: DownloadCategory;
          file_url?: string;
          file_size_bytes?: number;
          download_count?: number;
        };
      };
      contact_messages: {
        Row: {
          id: string;
          sender_name: string;
          sender_email: string;
          sender_phone: string | null;
          subject: string;
          message: string;
          status: ContactMessageStatus;
          created_at: string;
        };
        Insert: {
          id?: string;
          sender_name: string;
          sender_email: string;
          sender_phone?: string | null;
          subject: string;
          message: string;
          status?: ContactMessageStatus;
        };
        Update: {
          status?: ContactMessageStatus;
        };
      };
      teachers: {
        Row: {
          id: string;
          serial_number: number | null;
          name_bn: string;
          name_en: string;
          designation_bn: string;
          designation_en: string;
          department: string;
          subject: string | null;
          bio: string | null;
          qualification_bn: string | null;
          qualification_en: string | null;
          photo_url: string | null;
          phone: string | null;
          mobile_number: string | null;
          email: string | null;
          display_order: number;
          is_active: boolean;
          is_published: boolean;
          needs_verification: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          serial_number?: number | null;
          name_bn: string;
          name_en: string;
          designation_bn: string;
          designation_en: string;
          department?: string;
          subject?: string | null;
          bio?: string | null;
          qualification_bn?: string | null;
          qualification_en?: string | null;
          photo_url?: string | null;
          phone?: string | null;
          mobile_number?: string | null;
          email?: string | null;
          display_order?: number;
          is_active?: boolean;
          is_published?: boolean;
          needs_verification?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          serial_number?: number | null;
          name_bn?: string;
          name_en?: string;
          designation_bn?: string;
          designation_en?: string;
          department?: string;
          subject?: string | null;
          bio?: string | null;
          qualification_bn?: string | null;
          qualification_en?: string | null;
          photo_url?: string | null;
          phone?: string | null;
          mobile_number?: string | null;
          email?: string | null;
          display_order?: number;
          is_active?: boolean;
          is_published?: boolean;
          needs_verification?: boolean;
          updated_at?: string;
        };
      };
      student_admissions: {
        Row: {
          id: string;
          application_no: string;
          academic_year: number;
          student_name_bn: string;
          student_name_en: string;
          gender: 'male' | 'female';
          date_of_birth: string;
          birth_registration_no: string;
          applying_for_class: string;
          desired_stream: string | null;
          guardian_name: string | null;
          father_name: string | null;
          father_nid: string | null;
          mother_name: string | null;
          mother_nid: string | null;
          guardian_phone: string;
          guardian_email: string | null;
          present_address: string | null;
          previous_school_name: string | null;
          previous_exam_gpa: string | null;
          student_photo_url: string | null;
          status: 'submitted' | 'under_review' | 'verified' | 'approved' | 'rejected';
          payment_status: 'unpaid' | 'pending' | 'paid' | 'failed' | 'refunded';
          payment_amount: number;
          payment_method: string | null;
          transaction_id: string | null;
          payment_sender_number: string | null;
          paid_at: string | null;
          submission_date: string;
          reviewed_by: string | null;
          review_notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          application_no: string;
          academic_year?: number;
          student_name_bn: string;
          student_name_en: string;
          gender: 'male' | 'female';
          date_of_birth: string;
          birth_registration_no: string;
          applying_for_class: string;
          desired_stream?: string | null;
          guardian_name?: string | null;
          father_name?: string | null;
          father_nid?: string | null;
          mother_name?: string | null;
          mother_nid?: string | null;
          guardian_phone: string;
          guardian_email?: string | null;
          present_address?: string | null;
          previous_school_name?: string | null;
          previous_exam_gpa?: string | null;
          student_photo_url?: string | null;
          status?: 'submitted' | 'under_review' | 'verified' | 'approved' | 'rejected';
          payment_status?: 'unpaid' | 'pending' | 'paid' | 'failed' | 'refunded';
          payment_amount?: number;
          payment_method?: string | null;
          transaction_id?: string | null;
          payment_sender_number?: string | null;
          paid_at?: string | null;
          submission_date?: string;
          reviewed_by?: string | null;
          review_notes?: string | null;
          created_at?: string;
        };
        Update: {
          status?: 'submitted' | 'under_review' | 'verified' | 'approved' | 'rejected';
          payment_status?: 'unpaid' | 'pending' | 'paid' | 'failed' | 'refunded';
          payment_amount?: number;
          payment_method?: string | null;
          transaction_id?: string | null;
          payment_sender_number?: string | null;
          paid_at?: string | null;
          student_photo_url?: string | null;
          reviewed_by?: string | null;
          review_notes?: string | null;
        };
      };
      school_settings: {
        Row: {
          id: string;
          school_name_bn: string;
          school_name_en: string;
          eiin: string | null;
          exam_center_code: string | null;
          exam_center_name_bn: string | null;
          exam_center_name_en: string | null;
          established_year: string | null;
          contact_phone: string | null;
          contact_email: string | null;
          address_bn: string | null;
          address_en: string | null;
          logo_url: string | null;
          admission_fee_enabled: boolean;
          admission_fee_amount: number;
          bkash_number: string | null;
          bkash_account_type: 'merchant' | 'personal' | 'agent';
          nagad_number: string | null;
          nagad_account_type: 'merchant' | 'personal' | 'agent';
          upay_number: string | null;
          upay_account_type: 'merchant' | 'personal' | 'agent';
          rocket_number: string | null;
          rocket_account_type: 'merchant' | 'personal' | 'agent';
          payment_instructions_bn: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          school_name_bn: string;
          school_name_en: string;
          eiin?: string | null;
          exam_center_code?: string | null;
          exam_center_name_bn?: string | null;
          exam_center_name_en?: string | null;
          established_year?: string | null;
          contact_phone?: string | null;
          contact_email?: string | null;
          address_bn?: string | null;
          address_en?: string | null;
          logo_url?: string | null;
          admission_fee_enabled?: boolean;
          admission_fee_amount?: number;
          bkash_number?: string | null;
          bkash_account_type?: 'merchant' | 'personal' | 'agent';
          nagad_number?: string | null;
          nagad_account_type?: 'merchant' | 'personal' | 'agent';
          upay_number?: string | null;
          upay_account_type?: 'merchant' | 'personal' | 'agent';
          rocket_number?: string | null;
          rocket_account_type?: 'merchant' | 'personal' | 'agent';
          payment_instructions_bn?: string | null;
          updated_at?: string;
        };
        Update: {
          school_name_bn?: string;
          school_name_en?: string;
          eiin?: string | null;
          exam_center_code?: string | null;
          exam_center_name_bn?: string | null;
          exam_center_name_en?: string | null;
          established_year?: string | null;
          contact_phone?: string | null;
          contact_email?: string | null;
          address_bn?: string | null;
          address_en?: string | null;
          logo_url?: string | null;
          admission_fee_enabled?: boolean;
          admission_fee_amount?: number;
          bkash_number?: string | null;
          bkash_account_type?: 'merchant' | 'personal' | 'agent';
          nagad_number?: string | null;
          nagad_account_type?: 'merchant' | 'personal' | 'agent';
          upay_number?: string | null;
          upay_account_type?: 'merchant' | 'personal' | 'agent';
          rocket_number?: string | null;
          rocket_account_type?: 'merchant' | 'personal' | 'agent';
          payment_instructions_bn?: string | null;
          updated_at?: string;
        };
      };
      faculty_update_config: {
        Row: {
          id: string;
          pin_hash: string | null;
          updated_by: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          pin_hash?: string | null;
          updated_by?: string | null;
          updated_at?: string;
        };
        Update: {
          pin_hash?: string | null;
          updated_by?: string | null;
          updated_at?: string;
        };
      };
      teacher_profile_submissions: {
        Row: {
          id: string;
          teacher_id: string;
          submitted_name_bn: string;
          submitted_name_en: string;
          submitted_designation_bn: string;
          submitted_designation_en: string;
          submitted_department: string;
          submitted_subject: string | null;
          submitted_qualification_bn: string | null;
          submitted_qualification_en: string | null;
          submitted_phone: string | null;
          submitted_email: string | null;
          submitted_experience: string | null;
          submitted_joining_year: string | null;
          submitted_bio: string | null;
          submitted_photo_url: string | null;
          teacher_note: string | null;
          previous_snapshot: Json;
          status: 'pending' | 'approved' | 'rejected';
          admin_note: string | null;
          reviewed_by: string | null;
          reviewed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          teacher_id: string;
          submitted_name_bn: string;
          submitted_name_en: string;
          submitted_designation_bn: string;
          submitted_designation_en: string;
          submitted_department: string;
          submitted_subject?: string | null;
          submitted_qualification_bn?: string | null;
          submitted_qualification_en?: string | null;
          submitted_phone?: string | null;
          submitted_email?: string | null;
          submitted_experience?: string | null;
          submitted_joining_year?: string | null;
          submitted_bio?: string | null;
          submitted_photo_url?: string | null;
          teacher_note?: string | null;
          previous_snapshot?: Json;
          status?: 'pending' | 'approved' | 'rejected';
          admin_note?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          submitted_name_bn?: string;
          submitted_name_en?: string;
          submitted_designation_bn?: string;
          submitted_designation_en?: string;
          submitted_department?: string;
          submitted_subject?: string | null;
          submitted_qualification_bn?: string | null;
          submitted_qualification_en?: string | null;
          submitted_phone?: string | null;
          submitted_email?: string | null;
          submitted_experience?: string | null;
          submitted_joining_year?: string | null;
          submitted_bio?: string | null;
          submitted_photo_url?: string | null;
          teacher_note?: string | null;
          previous_snapshot?: Json;
          status?: 'pending' | 'approved' | 'rejected';
          admin_note?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          updated_at?: string;
        };
      };
    };
  };
}

