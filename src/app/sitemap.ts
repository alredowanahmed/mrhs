import type { MetadataRoute } from 'next';

function getBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL || 'https://mrhsedubd.vercel.app';
  return raw.replace(/\/+$/, '');
}

const PUBLIC_ROUTES: Array<{
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
  priority: number;
}> = [
  { path: '/', changeFrequency: 'weekly', priority: 1.0 },
  { path: '/about', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/academics', changeFrequency: 'monthly', priority: 0.9 },
  { path: '/admission-portal', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/facilities', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/teachers', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/administration', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/notices', changeFrequency: 'daily', priority: 0.9 },
  { path: '/gallery', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/downloads', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/results', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/verify', changeFrequency: 'monthly', priority: 0.6 },
  { path: '/contact', changeFrequency: 'monthly', priority: 0.7 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getBaseUrl();
  const lastModified = new Date();
  return PUBLIC_ROUTES.map((route) => ({
    url: `${baseUrl}${route.path}`,
    lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
