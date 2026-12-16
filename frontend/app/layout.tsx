import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { headers } from 'next/headers';
import './globals.css';
import { PageErrorBoundary } from '@/components/ui/ErrorBoundary';
import {
  getSiteUrl,
  siteDescription,
  siteKeywords,
  siteName,
  softwareApplicationJsonLd,
} from '@/lib/seo';

const siteUrl = getSiteUrl();

// Locales that require right-to-left (RTL) text direction.
const RTL_LOCALES = ['ar', 'he', 'fa', 'ur'] as const;

const SUPPORTED_LOCALES = [
  'en',
  'ar',
  'he',
  'fa',
  'ur',
  'fr',
  'de',
  'es',
  'pt',
  'it',
  'ru',
  'zh',
  'ja',
  'ko',
  'hi',
] as const;

function normalizeLocale(value: string | null | undefined): string | null {
  if (!value) return null;
  const base = value.trim().toLowerCase().split(/[-_]/)[0];
  return base || null;
}

function detectLocale(headersList: ReturnType<typeof headers>): string {
  // 1. Explicit locale cookie (set by the i18n provider / language switcher)
  const cookieLocale = normalizeLocale(headersList.get('x-locale'));
  if (cookieLocale && (SUPPORTED_LOCALES as readonly string[]).includes(cookieLocale)) {
    return cookieLocale;
  }

  // 2. Accept-Language header negotiation
  const acceptLanguage = headersList.get('accept-language');
  if (acceptLanguage) {
    const candidates = acceptLanguage
      .split(',')
      .map((part) => normalizeLocale(part.split(';')[0]))
      .filter((locale): locale is string => Boolean(locale));

    for (const candidate of candidates) {
      if ((SUPPORTED_LOCALES as readonly string[]).includes(candidate)) {
        return candidate;
      }
    }
  }

  return 'en';
}

function getTextDirection(locale: string): 'ltr' | 'rtl' {
  return (RTL_LOCALES as readonly string[]).includes(locale) ? 'rtl' : 'ltr';
}

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: siteName,
    template: `%s | ${siteName}`,
  },
  description: siteDescription,
  applicationName: siteName,
  keywords: siteKeywords,
  authors: [{ name: 'Soroban Security Scanner contributors' }],
  creator: 'Soroban Security Scanner contributors',
  category: 'Security',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    url: '/',
    title: siteName,
    description: siteDescription,
    siteName,
  },
  twitter: {
    card: 'summary_large_image',
    title: siteName,
    description: siteDescription,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  minimumScale: 1,
  viewportFit: 'cover', // support iPhone notch / safe areas
};

// Nonces are generated per request in middleware; opt out of static rendering.
export const dynamic = 'force-dynamic';

export default function RootLayout({ children }: { children: ReactNode }) {
  // Get the CSP nonce from middleware
  const headersList = headers();
  const nonce = headersList.get('x-nonce') || '';

  // Detect the active locale server-side so the root element carries the
  // correct language and text direction on first paint (no layout flash).
  const locale = detectLocale(headersList);
  const dir = getTextDirection(locale);

  return (
    <html lang={locale} dir={dir}>
      <body>
        <script
          type="application/ld+json"
          nonce={nonce || undefined}
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              ...softwareApplicationJsonLd,
              url: siteUrl,
            }).replace(/</g, '\\u003c'),
          }}
        />
        <PageErrorBoundary>{children}</PageErrorBoundary>
      </body>
    </html>
  );
}
