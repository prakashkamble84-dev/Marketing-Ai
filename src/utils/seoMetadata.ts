export interface PageSeoConfig {
  title: string;
  description: string;
  canonicalPath: string;
  ogType?: 'website' | 'article';
  siteName?: string;
  keywords?: readonly string[];
  schemaType?: 'WebPage' | 'WebApplication';
}

export const DEFAULT_SITE_NAME = 'Marketing Studio AI';

export const LEGAL_PAGE_SEO = {
  privacy: {
    title: 'Privacy Policy | Marketing Studio AI Data Protection',
    description:
      'Review how Marketing Studio AI collects, secures, and processes workspace, account, and Gemini AI data in India. Read our privacy practices.',
    canonicalPath: '/privacy',
    ogType: 'website',
    siteName: DEFAULT_SITE_NAME,
    keywords: [
      'Marketing Studio AI privacy policy',
      'DPDP Act 2023 India',
      'AI marketing data protection',
      'Supabase workspace privacy',
      'Gemini AI data handling',
    ],
    schemaType: 'WebPage',
  },
  terms: {
    title: 'Terms of Service | Marketing Studio AI User Agreement',
    description:
      'Read Marketing Studio AI Terms of Service covering workspace roles, acceptable use, AI content responsibility, and Indian governing law.',
    canonicalPath: '/terms',
    ogType: 'website',
    siteName: DEFAULT_SITE_NAME,
    keywords: [
      'Marketing Studio AI terms of service',
      'AI marketing platform user agreement',
      'acceptable use policy',
      'AI generated content responsibility',
      'India SaaS terms',
    ],
    schemaType: 'WebPage',
  },
} as const satisfies Record<'privacy' | 'terms', PageSeoConfig>;

export function resolveCanonicalUrl(
  canonicalPath: string,
  origin?: string
): string | null {
  const normalizedPath = canonicalPath.startsWith('/')
    ? canonicalPath
    : `/${canonicalPath}`;

  if (origin && /^https?:\/\//i.test(origin.trim())) {
    return `${origin.trim().replace(/\/+$/, '')}${normalizedPath}`;
  }

  return null;
}

export function buildLegalPageJsonLd(
  config: PageSeoConfig,
  canonicalUrl: string | null
): Record<string, unknown> {
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': config.schemaType ?? 'WebPage',
    name: config.title,
    description: config.description,
    inLanguage: 'en-IN',
    isPartOf: {
      '@type': 'WebSite',
      name: config.siteName ?? DEFAULT_SITE_NAME,
    },
  };

  if (canonicalUrl) {
    schema.url = canonicalUrl;
  }

  return schema;
}

export function applyPageSeoMetadata(
  doc: Document,
  config: PageSeoConfig,
  origin?: string
): () => void {
  const head = doc.head;
  const previousTitle = doc.title;
  const canonicalUrl = resolveCanonicalUrl(config.canonicalPath, origin);
  const siteName = config.siteName ?? DEFAULT_SITE_NAME;

  doc.title = config.title;

  const cleanups: Array<() => void> = [];

  const upsertMeta = (
    attr: 'name' | 'property',
    key: string,
    content: string
  ) => {
    const existing = head.querySelector(
      `meta[${attr}="${key}"]`
    ) as HTMLMetaElement | null;

    if (existing) {
      const hadContent = existing.hasAttribute('content');
      const prevContent = existing.getAttribute('content') ?? '';
      existing.setAttribute('content', content);
      cleanups.push(() => {
        if (hadContent) {
          existing.setAttribute('content', prevContent);
        } else {
          existing.removeAttribute('content');
        }
      });
    } else {
      const created = doc.createElement('meta');
      created.setAttribute(attr, key);
      created.setAttribute('content', content);
      head.appendChild(created);
      cleanups.push(() => {
        created.remove();
      });
    }
  };

  upsertMeta('name', 'description', config.description);
  if (config.keywords && config.keywords.length > 0) {
    upsertMeta('name', 'keywords', config.keywords.join(', '));
  }
  upsertMeta('property', 'og:type', config.ogType ?? 'website');
  upsertMeta('property', 'og:site_name', siteName);
  upsertMeta('property', 'og:title', config.title);
  upsertMeta('property', 'og:description', config.description);
  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', config.title);
  upsertMeta('name', 'twitter:description', config.description);

  if (canonicalUrl) {
    upsertMeta('property', 'og:url', canonicalUrl);

    const existingCanonical = head.querySelector(
      'link[rel="canonical"]'
    ) as HTMLLinkElement | null;

    if (existingCanonical) {
      const prevHref = existingCanonical.getAttribute('href') ?? '';
      existingCanonical.setAttribute('href', canonicalUrl);
      cleanups.push(() => {
        if (prevHref) {
          existingCanonical.setAttribute('href', prevHref);
        } else {
          existingCanonical.removeAttribute('href');
        }
      });
    } else {
      const canonicalLink = doc.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      canonicalLink.setAttribute('href', canonicalUrl);
      head.appendChild(canonicalLink);
      cleanups.push(() => {
        canonicalLink.remove();
      });
    }
  }

  const ldJsonId = 'page-seo-jsonld';
  const prevLdJson = head.querySelector(`script#${ldJsonId}`);
  if (prevLdJson) {
    prevLdJson.remove();
  }
  const ldScript = doc.createElement('script');
  ldScript.setAttribute('id', ldJsonId);
  ldScript.setAttribute('type', 'application/ld+json');
  ldScript.textContent = JSON.stringify(
    buildLegalPageJsonLd(config, canonicalUrl)
  );
  head.appendChild(ldScript);
  cleanups.push(() => {
    ldScript.remove();
  });

  return () => {
    doc.title = previousTitle;
    for (let i = cleanups.length - 1; i >= 0; i -= 1) {
      cleanups[i]();
    }
  };
}
