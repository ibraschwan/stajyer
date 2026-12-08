import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

/** Everyone, AI crawlers included, may read the site: being cited by answer engines is the point. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/' }],
    sitemap: 'https://stajyer.app/sitemap.xml',
    host: 'https://stajyer.app',
  };
}
