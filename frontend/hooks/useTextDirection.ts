'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * Locales that use right-to-left (RTL) text direction.
 * Keep in sync with `RTL_LOCALES` in `component-library/src/i18n/config.ts`
 * and `frontend/app/layout.tsx`.
 */
export const RTL_LOCALES = ['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'ug', 'yi', 'dv', 'ku'] as const;

export type TextDirection = 'ltr' | 'rtl';

/**
 * Normalize a locale string (e.g. "ar-SA", "he_IL", "AR") to its base language code.
 */
export function normalizeLocale(locale: string | null | undefined): string {
  if (!locale) return 'en';
  return locale.trim().toLowerCase().split(/[-_]/)[0] || 'en';
}

/**
 * Determine whether a locale is right-to-left.
 */
export function isRTL(locale: string | null | undefined): boolean {
  const base = normalizeLocale(locale);
  return (RTL_LOCALES as readonly string[]).includes(base);
}

/**
 * Get the text direction ("ltr" | "rtl") for a locale string.
 * Safe to call on the server (no React or browser APIs required).
 */
export function getTextDirection(locale: string | null | undefined): TextDirection {
  return isRTL(locale) ? 'rtl' : 'ltr';
}

/**
 * Server-side helper for direction detection from a locale string.
 * Alias of `getTextDirection` for use in server components / `layout.tsx`.
 */
export function getServerTextDirection(locale: string | null | undefined): TextDirection {
  return getTextDirection(locale);
}

/**
 * Hook that returns the current text direction ("ltr" or "rtl") based on the
 * active i18next language. Updates reactively when the language changes.
 */
export function useTextDirection(): TextDirection {
  const { i18n } = useTranslation();

  const resolve = (): TextDirection => {
    const language =
      (i18n && typeof i18n.resolvedLanguage === 'string' && i18n.resolvedLanguage) ||
      (i18n && typeof i18n.language === 'string' && i18n.language) ||
      (typeof document !== 'undefined' ? document.documentElement.lang : undefined) ||
      'en';
    return getTextDirection(language);
  };

  const [direction, setDirection] = useState<TextDirection>(resolve);

  useEffect(() => {
    const handleLanguageChanged = () => {
      setDirection(resolve());
    };

    // Sync immediately in case the language changed between render and effect.
    handleLanguageChanged();

    if (i18n && typeof i18n.on === 'function') {
      i18n.on('languageChanged', handleLanguageChanged);
    }

    return () => {
      if (i18n && typeof i18n.off === 'function') {
        i18n.off('languageChanged', handleLanguageChanged);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i18n, i18n?.language, i18n?.resolvedLanguage]);

  return direction;
}

export default useTextDirection;