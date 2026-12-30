import type { NewsRecord } from './school-store';

export const TESTIMONIAL_PREFIX = '__MRHS_TESTIMONIAL__:';

export interface ParentTestimonialMeta {
  order: number;
  roleBn: string;
  roleEn: string;
  relationBn?: string;
  relationEn?: string;
  videoUrl?: string | null;
}

export interface ParentTestimonialItem {
  id: string;
  authorBn: string;
  authorEn: string;
  roleBn: string;
  roleEn: string;
  relationBn: string;
  relationEn: string;
  quoteBn: string;
  quoteEn: string;
  photoUrl?: string | null;
  videoUrl?: string | null;
  order: number;
  status: 'draft' | 'published' | 'archived';
  publishedAt: string;
}

export function isTestimonialArticle(article: Partial<NewsRecord> | null | undefined): boolean {
  return Boolean(article?.summary_en && article.summary_en.startsWith(TESTIMONIAL_PREFIX));
}

export function parseTestimonialArticle(article: NewsRecord): ParentTestimonialItem {
  let meta: ParentTestimonialMeta = {
    order: 999,
    roleBn: article.summary_bn || 'অভিভাবক',
    roleEn: 'Parent / Guardian',
    relationBn: '',
    relationEn: '',
  };

  if (article.summary_en && article.summary_en.startsWith(TESTIMONIAL_PREFIX)) {
    const rawJson = article.summary_en.slice(TESTIMONIAL_PREFIX.length);
    try {
      const parsed = JSON.parse(rawJson);
      meta = {
        order: typeof parsed.order === 'number' && Number.isFinite(parsed.order) ? parsed.order : 999,
        roleBn: typeof parsed.roleBn === 'string' && parsed.roleBn.trim() ? parsed.roleBn.trim() : (article.summary_bn || 'অভিভাবক'),
        roleEn: typeof parsed.roleEn === 'string' && parsed.roleEn.trim() ? parsed.roleEn.trim() : (article.summary_bn || 'Parent / Guardian'),
        relationBn: typeof parsed.relationBn === 'string' ? parsed.relationBn.trim() : '',
        relationEn: typeof parsed.relationEn === 'string' ? parsed.relationEn.trim() : '',
        videoUrl: typeof parsed.videoUrl === 'string' && parsed.videoUrl.trim() ? parsed.videoUrl.trim() : null,
      };
    } catch {
      // Fallback to summary_bn if metadata JSON is malformed
    }
  }

  return {
    id: article.id,
    authorBn: article.title_bn,
    authorEn: article.title_en || article.title_bn,
    roleBn: meta.roleBn,
    roleEn: meta.roleEn,
    relationBn: meta.relationBn || '',
    relationEn: meta.relationEn || '',
    quoteBn: article.content_bn,
    quoteEn: article.content_en || article.content_bn,
    photoUrl: article.cover_image_url || null,
    videoUrl: meta.videoUrl || null,
    order: meta.order,
    status: (article.status as 'draft' | 'published' | 'archived') || 'published',
    publishedAt: article.published_at,
  };
}

export function buildTestimonialPayload(input: {
  authorBn: string;
  authorEn?: string;
  roleBn: string;
  roleEn?: string;
  relationBn?: string;
  relationEn?: string;
  quoteBn: string;
  quoteEn?: string;
  photoUrl?: string | null;
  videoUrl?: string | null;
  order?: number;
  status?: 'draft' | 'published' | 'archived';
}) {
  const order = typeof input.order === 'number' && Number.isFinite(input.order) ? input.order : 1;
  const roleBn = input.roleBn.trim() || 'অভিভাবক';
  const roleEn = (input.roleEn || '').trim() || roleBn;
  const relationBn = (input.relationBn || '').trim();
  const relationEn = (input.relationEn || '').trim() || relationBn;

  const meta: ParentTestimonialMeta = {
    order,
    roleBn,
    roleEn,
    relationBn,
    relationEn,
    ...(input.videoUrl?.trim() ? { videoUrl: input.videoUrl.trim() } : {}),
  };

  return {
    title_bn: input.authorBn.trim(),
    title_en: (input.authorEn || '').trim() || input.authorBn.trim(),
    summary_bn: relationBn ? `${roleBn} · ${relationBn}` : roleBn,
    summary_en: `${TESTIMONIAL_PREFIX}${JSON.stringify(meta)}`,
    content_bn: input.quoteBn.trim(),
    content_en: (input.quoteEn || '').trim() || input.quoteBn.trim(),
    cover_image_url: input.photoUrl || null,
    status: input.status || 'published',
  };
}

export function sortTestimonials(items: ParentTestimonialItem[]): ParentTestimonialItem[] {
  return [...items].sort((a, b) => {
    if (a.order !== b.order) return a.order - b.order;
    return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
  });
}
