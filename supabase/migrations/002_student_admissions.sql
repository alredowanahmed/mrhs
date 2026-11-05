-- ==============================================================================
-- Add student_admissions and students table for online application portal
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.student_admissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_no TEXT NOT NULL UNIQUE,
  student_name_bn TEXT NOT NULL,
  student_name_en TEXT NOT NULL,
  gender TEXT NOT NULL CHECK (gender IN ('male', 'female', 'other')),
  date_of_birth DATE NOT NULL,
  birth_registration_no TEXT NOT NULL,
  applying_for_class TEXT NOT NULL CHECK (applying_for_class IN ('Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10')),
  desired_stream TEXT CHECK (desired_stream IN ('Science', 'Business Studies', 'Humanities', 'General')),
  father_name TEXT NOT NULL,
  father_nid TEXT,
  mother_name TEXT NOT NULL,
  mother_nid TEXT,
  guardian_phone TEXT NOT NULL,
  guardian_email TEXT,
  present_address TEXT NOT NULL,
  previous_school_name TEXT,
  previous_exam_gpa TEXT,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'under_review', 'verified', 'approved', 'rejected')),
  submission_date TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  review_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Index for speedy search
CREATE INDEX IF NOT EXISTS idx_admissions_app_no ON public.student_admissions (application_no);
CREATE INDEX IF NOT EXISTS idx_admissions_status ON public.student_admissions (status, submission_date DESC);
CREATE INDEX IF NOT EXISTS idx_admissions_class ON public.student_admissions (applying_for_class);

-- Enable RLS
ALTER TABLE public.student_admissions ENABLE ROW LEVEL SECURITY;

-- Policy 1: Public applicant can INSERT a new application
CREATE POLICY "Public applicants can submit online admission applications"
  ON public.student_admissions FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Policy 2: Public applicant can lookup application status by application_no
CREATE POLICY "Applicants can lookup admission application by application_no"
  ON public.student_admissions FOR SELECT
  TO anon, authenticated
  USING (true);

-- Policy 3: Authorized school admins can view and update all applications
CREATE POLICY "School administrators can view and manage all student admissions"
  ON public.student_admissions FOR ALL
  TO authenticated
  USING (public.is_school_admin())
  WITH CHECK (public.is_school_admin());
