export const TEACHER_META_PREFIX = '__MRHS_TEACHER_META__:';
export const TEACHER_BIO_MAX_LENGTH = 320;

export interface TeacherPublicAssignment {
  class_name_bn: string;
  class_name_en: string;
  section_name_bn?: string | null;
  subject_name_bn?: string | null;
  subject_name_en?: string | null;
}

export interface ParsedTeacherMeta {
  bioText: string | null;
  experience: string | null;
  joiningYear: string | null;
}

export function parseTeacherProfileMeta(teacher: {
  bio?: string | null;
  experience?: string | null;
  experience_bn?: string | null;
  joining_year?: string | null;
  joining_date?: string | null;
} | null | undefined): ParsedTeacherMeta {
  if (!teacher) {
    return { bioText: null, experience: null, joiningYear: null };
  }

  let bioText: string | null = null;
  let experience: string | null =
    (teacher.experience_bn || teacher.experience || '').trim() || null;
  let joiningYear: string | null =
    (teacher.joining_year || teacher.joining_date || '').trim() || null;

  const rawBio = typeof teacher.bio === 'string' ? teacher.bio.trim() : '';
  if (rawBio.startsWith(TEACHER_META_PREFIX)) {
    const jsonPart = rawBio.slice(TEACHER_META_PREFIX.length);
    try {
      const parsed = JSON.parse(jsonPart);
      if (typeof parsed.bio === 'string' && parsed.bio.trim()) {
        bioText = parsed.bio.trim();
      }
      if (!experience && typeof parsed.experience === 'string' && parsed.experience.trim()) {
        experience = parsed.experience.trim();
      }
      if (!joiningYear && typeof parsed.joiningYear === 'string' && parsed.joiningYear.trim()) {
        joiningYear = parsed.joiningYear.trim();
      }
    } catch {
      bioText = null;
    }
  } else if (rawBio) {
    bioText = rawBio;
  }

  return { bioText, experience, joiningYear };
}

export function buildTeacherBioWithMeta(input: {
  bio?: string | null;
  experience?: string | null;
  joiningYear?: string | null;
}): string | null {
  const bio = (input.bio || '').trim();
  const experience = (input.experience || '').trim();
  const joiningYear = (input.joiningYear || '').trim();

  if (!experience && !joiningYear) {
    return bio || null;
  }

  return `${TEACHER_META_PREFIX}${JSON.stringify({
    bio,
    experience,
    joiningYear,
  })}`;
}

export function canOptimizeWithNextImage(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    return (
      host.endsWith('.supabase.co') ||
      host.endsWith('.top4top.io') ||
      host === 'picsum.photos'
    );
  } catch {
    return false;
  }
}
