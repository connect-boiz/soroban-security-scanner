'use client';

import React from 'react';

/**
 * Locales that are written right-to-left.
 * Keep in sync with `component-library/src/i18n/config.ts` and `frontend/hooks/useTextDirection.ts`.
 */
export const RTL_LOCALES = ['ar', 'he', 'fa', 'ur'] as const;

export type TextDirection = 'ltr' | 'rtl';

/**
 * Normalizes a locale tag (e.g. "ar-EG", "he_IL") to its base language code.
 */
export function getBaseLocale(locale?: string | null): string {
  if (!locale) return 'en';
  return locale.toLowerCase().split(/[-_]/)[0];
}

/**
 * Returns "rtl" when the given locale is an RTL language, otherwise "ltr".
 */
export function getTextDirection(locale?: string | null): TextDirection {
  const base = getBaseLocale(locale);
  return (RTL_LOCALES as readonly string[]).includes(base) ? 'rtl' : 'ltr';
}

/**
 * Resolves the active locale from the DOM when no explicit locale is provided.
 * Falls back to the `<html lang>` attribute, then to "en".
 */
function resolveLocale(locale?: string | null): string {
  if (locale) return locale;
  if (typeof document !== 'undefined') {
    const htmlLang = document.documentElement.getAttribute('lang');
    if (htmlLang) return htmlLang;
  }
  return 'en';
}

export interface RtlContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Explicit locale (e.g. "ar", "he-IL"). Defaults to the document language. */
  locale?: string;
  /** Override the computed direction. */
  dir?: TextDirection;
  /** Element type to render. Defaults to "div". */
  as?: keyof JSX.IntrinsicElements;
  /** Swap flex direction for RTL (row <-> row-reverse). Defaults to true. */
  swapFlexDirection?: boolean;
  /** Swap text alignment for RTL (left <-> right). Defaults to true. */
  swapTextAlign?: boolean;
  /** Apply `dir` attribute to the rendered element. Defaults to true. */
  applyDir?: boolean;
  children?: React.ReactNode;
}

/**
 * RTL-aware layout container.
 *
 * - Applies `dir="rtl"` / `dir="ltr"` based on the active locale.
 * - Swaps flex direction (`flex-row` <-> `flex-row-reverse`) when RTL.
 * - Swaps text alignment (`text-left` <-> `text-right`) when RTL.
 *
 * Existing `dir`, `flex-row`, `flex-row-reverse`, `text-left` and `text-right`
 * classes in `className` are rewritten so callers can keep writing LTR-first markup.
 */
export const RtlContainer = React.forwardRef<HTMLElement, RtlContainerProps>(
  function RtlContainer(
    {
      locale,
      dir,
      as = 'div',
      swapFlexDirection = true,
      swapTextAlign = true,
      applyDir = true,
      className,
      children,
      ...rest
    },
    ref
  ) {
    const resolvedLocale = resolveLocale(locale);
    const direction: TextDirection = dir ?? getTextDirection(resolvedLocale);
    const isRtl = direction === 'rtl';

    const rewrittenClassName = React.useMemo(() => {
      if (!className) return className;

      let result = className;

      if (isRtl && swapFlexDirection) {
        result = result
          .replace(/\bflex-row-reverse\b/g, '__FLEX_ROW__')
          .replace(/\bflex-row\b/g, 'flex-row-reverse')
          .replace(/__FLEX_ROW__/g, 'flex-row');
      }

      if (isRtl && swapTextAlign) {
        result = result
          .replace(/\btext-right\b/g, '__TEXT_ALIGN__')
          .replace(/\btext-left\b/g, 'text-right')
          .replace(/__TEXT_ALIGN__/g, 'text-left');
      }

      return result;
    }, [className, isRtl, swapFlexDirection, swapTextAlign]);

    const Component = as as React.ElementType;

    return (
      <Component
        ref={ref}
        {...(applyDir ? { dir: direction } : {})}
        lang={resolvedLocale}
        className={rewrittenClassName}
        {...rest}
      >
        {children}
      </Component>
    );
  }
);

export interface RtlAwareIconProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Explicit locale (e.g. "ar", "he-IL"). Defaults to the document language. */
  locale?: string;
  /** Override the computed direction. */
  dir?: TextDirection;
  /**
   * Whether the icon is directional (arrows, chevrons, back/forward, etc.)
   * and should be mirrored in RTL. Defaults to false.
   */
  directional?: boolean;
  /** Icon content (SVG element, icon component output, etc.). */
  children?: React.ReactNode;
}

/**
 * RTL-aware icon wrapper.
 *
 * Directional icons (arrows, chevrons, back/forward) are mirrored horizontally
 * in RTL layouts via `transform: scaleX(-1)`. Non-directional icons are left
 * untouched.
 */
export const RtlAwareIcon = React.forwardRef<HTMLSpanElement, RtlAwareIconProps>(
  function RtlAwareIcon(
    { locale, dir, directional = false, className, style, children, ...rest },
    ref
  ) {
    const resolvedLocale = resolveLocale(locale);
    const direction: TextDirection = dir ?? getTextDirection(resolvedLocale);
    const shouldMirror = directional && direction === 'rtl';

    const mergedStyle: React.CSSProperties = {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      ...(shouldMirror ? { transform: 'scaleX(-1)' } : {}),
      ...style,
    };

    const mergedClassName = [
      'rtl-aware-icon',
      shouldMirror ? 'rtl-aware-icon--mirrored' : '',
      className ?? '',
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <span
        ref={ref}
        dir={direction}
        lang={resolvedLocale}
        className={mergedClassName}
        style={mergedStyle}
        aria-hidden={rest['aria-hidden'] ?? undefined}
        {...rest}
      >
        {children}
      </span>
    );
  }
);

export default RtlContainer;