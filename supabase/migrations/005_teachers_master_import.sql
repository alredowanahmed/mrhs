-- Migration 005: Add requested columns to public.teachers and indexes
ALTER TABLE public.teachers
  ADD COLUMN IF NOT EXISTS serial_number INT,
  ADD COLUMN IF NOT EXISTS mobile_number TEXT,
  ADD COLUMN IF NOT EXISTS subject TEXT,
  ADD COLUMN IF NOT EXISTS bio TEXT,
  ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS needs_verification BOOLEAN DEFAULT false;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_teachers_serial ON public.teachers(serial_number);
CREATE INDEX IF NOT EXISTS idx_teachers_order ON public.teachers(display_order);
CREATE INDEX IF NOT EXISTS idx_teachers_designation ON public.teachers(designation_bn);
CREATE INDEX IF NOT EXISTS idx_teachers_published ON public.teachers(is_published);
