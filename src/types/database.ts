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
          role: 'super_admin' | 'admin' | 'editor';
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          role: 'super_admin' | 'admin' | 'editor';
          created_at?: string;
        };
        Update: {
          role?: 'super_admin' | 'admin' | 'editor';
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
    };
  };
}
