# Database Design & Schema Specification
## Madanpur Rahmania High School (EIIN: 112380)

---

### 1. Entity Relationship Overview
The database is structured around institutional content publishing, role-based governance, and audit traceability in PostgreSQL 15 (Supabase).

```
   +--------------------+          +--------------------+
   |   auth.users       |          |    user_roles      |
   +--------------------+          +--------------------+
   | id (PK, UUID)      |<----+    | id (PK, UUID)      |
   | email              |     +----| user_id (FK)       |
   +--------------------+     |    | role (admin/editor)|
                              |    +--------------------+
                              |
   +--------------------+     |    +--------------------+
   |     profiles       |     |    |    audit_logs      |
   +--------------------+     |    +--------------------+
   | id (PK, UUID)      |<----+    | id (PK, UUID)      |
   | full_name          |     +----| user_id (FK)       |
   | designation        |          | action (string)    |
   | updated_at         |          | entity (string)    |
   +--------------------+          | details (jsonb)    |
                                   | created_at         |
                                   +--------------------+

   +--------------------+          +--------------------+
   |     notices        |          |   news_articles    |
   +--------------------+          +--------------------+
   | id (PK, UUID)      |          | id (PK, UUID)      |
   | title_bn, title_en |          | title_bn, title_en |
   | content_bn, _en    |          | summary_bn, _en    |
   | category           |          | content_bn, _en    |
   | is_pinned (bool)   |          | cover_image_url    |
   | file_url           |          | published_at       |
   | status             |          | status             |
   | published_at       |          +--------------------+
   +--------------------+
                                   +--------------------+
   +--------------------+          |     events         |
   |  gallery_albums    |          +--------------------+
   +--------------------+          | id (PK, UUID)      |
   | id (PK, UUID)      |<----+    | title_bn, title_en |
   | title_bn, title_en |     |    | start_date         |
   | cover_image_url    |     |    | end_date           |
   +--------------------+     |    | location           |
            |                 |    | status             |
            ▼                 |    +--------------------+
   +--------------------+     |
   |   media_assets     |     |    +--------------------+
   +--------------------+     |    |  public_downloads  |
   | id (PK, UUID)      |     |    +--------------------+
   | album_id (FK)      |-----+    | id (PK, UUID)      |
   | title_bn, title_en |          | title_bn, title_en |
   | asset_type (img/vid)          | category           |
   | file_url           |          | file_url           |
   | file_size_bytes    |          | file_type          |
   +--------------------+          | download_count     |
                                   +--------------------+
```

---

### 2. Table Specifications & Data Dictionaries

#### 2.1 `notices`
- `id` (UUID, Primary Key, default `gen_random_uuid()`)
- `title_bn` (TEXT, NOT NULL)
- `title_en` (TEXT, NOT NULL)
- `content_bn` (TEXT, NOT NULL)
- `content_en` (TEXT, NOT NULL)
- `category` (TEXT, CHECK: `academic`, `exam`, `administrative`, `admission`, `emergency`)
- `is_pinned` (BOOLEAN, default `false`)
- `file_url` (TEXT, NULLABLE)
- `status` (TEXT, default `'published'`, CHECK: `draft`, `published`, `archived`)
- `published_at` (TIMESTAMPTZ, default `now()`)
- `created_at` (TIMESTAMPTZ, default `now()`)
- `updated_at` (TIMESTAMPTZ, default `now()`)

#### 2.2 `news_articles`
- `id` (UUID, Primary Key)
- `title_bn`, `title_en` (TEXT, NOT NULL)
- `summary_bn`, `summary_en` (TEXT, NOT NULL)
- `content_bn`, `content_en` (TEXT, NOT NULL)
- `cover_image_url` (TEXT, NULLABLE)
- `status` (TEXT, default `'published'`)
- `published_at` (TIMESTAMPTZ, default `now()`)

#### 2.3 `events`
- `id` (UUID, Primary Key)
- `title_bn`, `title_en` (TEXT, NOT NULL)
- `description_bn`, `description_en` (TEXT, NULLABLE)
- `start_date` (TIMESTAMPTZ, NOT NULL)
- `end_date` (TIMESTAMPTZ, NULLABLE)
- `location` (TEXT, default `'বিদ্যালয় প্রাঙ্গণ / School Campus'`)
- `status` (TEXT, default `'scheduled'`)

#### 2.4 `gallery_albums` & `media_assets`
- `gallery_albums`: `id`, `title_bn`, `title_en`, `description_bn`, `cover_image_url`, `created_at`
- `media_assets`: `id`, `album_id` (FK REFERENCES gallery_albums ON DELETE CASCADE), `title_bn`, `title_en`, `asset_type` (CHECK: `image`, `video`), `file_url`, `is_featured`

#### 2.5 `public_downloads`
- `id` (UUID, Primary Key)
- `title_bn`, `title_en` (TEXT, NOT NULL)
- `category` (TEXT, CHECK: `syllabus`, `routine`, `admission`, `form`, `calendar`, `other`)
- `file_url` (TEXT, NOT NULL)
- `file_size_bytes` (BIGINT, default 0)
- `file_type` (TEXT, default `'application/pdf'`)
- `download_count` (INTEGER, default 0)

#### 2.6 `contact_messages`
- `id` (UUID, Primary Key)
- `sender_name` (TEXT, NOT NULL)
- `sender_email` (TEXT, NOT NULL)
- `sender_phone` (TEXT, NULLABLE)
- `subject` (TEXT, NOT NULL)
- `message` (TEXT, NOT NULL)
- `status` (TEXT, default `'unread'`, CHECK: `unread`, `read`, `responded`, `archived`)
- `created_at` (TIMESTAMPTZ, default `now()`)

#### 2.7 `audit_logs`
- `id` (UUID, Primary Key)
- `user_id` (UUID, REFERENCES auth.users)
- `action` (TEXT, NOT NULL)
- `entity_type` (TEXT, NOT NULL)
- `entity_id` (TEXT, NULLABLE)
- `metadata` (JSONB, default `'{}'::jsonb`)
- `created_at` (TIMESTAMPTZ, default `now()`)

---

### 3. Indexes & Performance Optimization
- `CREATE INDEX idx_notices_status_pinned ON notices (status, is_pinned DESC, published_at DESC);`
- `CREATE INDEX idx_news_published ON news_articles (status, published_at DESC);`
- `CREATE INDEX idx_events_start_date ON events (start_date ASC);`
- `CREATE INDEX idx_downloads_category ON public_downloads (category);`
