# Internationalization (i18n) Support

This document describes the internationalization features added to the Soroban Security Scanner.

## Overview

The Soroban Security Scanner now supports full internationalization with:
- **Multiple Languages**: English (en), Spanish (es), and Arabic (ar)
- **RTL Support**: Right-to-Left language support for Arabic
- **Currency & Date Formatting**: Localized formatting for different regions
- **CLI & UI**: Both command-line and React components are internationalized
- **Dynamic Language Switching**: Runtime language switching for web interface

## Supported Languages

| Language | Code | Direction | Status |
|----------|------|-----------|---------|
| English | `en` | LTR | ✅ Complete |
| Spanish | `es` | LTR | ✅ Complete |
| Arabic | `ar` | RTL | ✅ Complete |

## Features

### 1. Command Line Interface (CLI)

The CLI tool now supports multiple languages through environment variables:

```bash
# Set language for CLI
export LANG=es  # Spanish
export LANG=ar  # Arabic
export LANG=en  # English (default)

# Run scanner with localized output
soroban-scanner scan contract.rs
```

### 2. React Components

#### Language Selector Component
```tsx
import { LanguageSelector } from '@soroban-scanner/ui-components';

function App() {
  return <LanguageSelector showFlags={true} />;
}
```

#### RTL Support Hook
```tsx
import { useRTL, useRTLStyles } from '@soroban-scanner/ui-components';

function MyComponent() {
  const { direction, isRTL } = useRTL();
  const { getMarginStyle, getTextAlign } = useRTLStyles();
  
  return (
    <div dir={direction} style={{ textAlign: getTextAlign() }}>
      Content
    </div>
  );
}
```

#### Language Management Hook
```tsx
import { useLanguage } from '@soroban-scanner/ui-components';

function LanguageManager() {
  const { currentLanguage, changeLanguage, supportedLanguages } = useLanguage();
  
  const handleLanguageChange = (lang) => {
    await changeLanguage(lang);
  };
  
  return (
    <select value={currentLanguage} onChange={handleLanguageChange}>
      {supportedLanguages.map(lang => (
        <option key={lang.code} value={lang.code}>
          {lang.name}
        </option>
      ))}
    </select>
  );
}
```

### 3. Currency & Date Formatting

```tsx
import { formatCurrency, formatDate } from '@soroban-scanner/ui-components';

// Format currency for different locales
const price = formatCurrency(1234.56, 'ar', 'USD'); // $1,234.56 (Arabic formatting)
const priceES = formatCurrency(1234.56, 'es', 'EUR'); // €1.234,56 (Spanish formatting)

// Format dates for different locales
const date = formatDate(new Date(), 'ar'); // Arabic date format
const dateES = formatDate(new Date(), 'es'); // Spanish date format
```

### 4. Notification Service

Email and in-app notifications are now localized:

```javascript
// Templates automatically use the current language
const notification = await service.sendTemplatedNotification(
  'vulnerability_alert',
  recipient,
  context,
  channels,
  priority
);
```

### 5. Security Reports

Security scan reports are generated in the appropriate language:

```javascript
// Reports use localized text and formatting
const reporter = new SecurityReporter();
const report = reporter.generate(vulnerabilities, 'text');
```

## File Structure

```
soroban-security-scanner/
├── locales/
│   ├── en/
│   │   └── common.json
│   ├── es/
│   │   └── common.json
│   └── ar/
│       └── common.json
├── src/
│   └── i18n/
│       └── config.js
├── component-library/
│   ├── src/
│   │   ├── i18n/
│   │   │   └── config.ts
│   │   ├── components/
│   │   │   ├── LanguageSelector.tsx
│   │   │   └── I18nDemo.tsx
│   │   ├── hooks/
│   │   │   └── useRTL.ts
│   │   └── styles/
│   │       └── rtl.css
```

## Translation Keys

Translation keys are organized in a hierarchical structure:

```json
{
  "scanner": {
    "name": "Soroban Security Scanner",
    "description": "Security scanner for Soroban smart contracts"
  },
  "commands": {
    "scan": {
      "description": "Scan for security vulnerabilities",
      "starting": "🔍 Starting Soroban Security Scanner..."
    }
  },
  "reporter": {
    "recommendations": "📋 RECOMMENDATIONS:",
    "high_priority": "HIGH PRIORITY:"
  }
}
```

## RTL Support

### `RTL_LOCALES` constant
The single source of truth for which locales are right-to-left is the `RTL_LOCALES` constant. It is exported from both `component-library/src/i18n/config.ts` and `src/i18n/config.js` so the frontend, component library, and CLI agree on direction:

```ts
// component-library/src/i18n/config.ts
export const RTL_LOCALES = ['ar', 'he', 'fa', 'ur'] as const;

export function isRtlLocale(locale: string): boolean {
  return (RTL_LOCALES as readonly string[]).includes(locale.split('-')[0]);
}
```

### Dynamic `dir` attribute in `frontend/app/layout.tsx`
The root `<html>` element no longer hardcodes `dir="ltr"`. The layout resolves the active locale (from the request/cookie or i18n instance) and sets the direction from `RTL_LOCALES`:

```tsx
// frontend/app/layout.tsx
import { RTL_LOCALES } from '@/i18n/config';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = getActiveLocale(); // e.g. from cookie / i18n instance
  const dir = RTL_LOCALES.includes(locale) ? 'rtl' : 'ltr';

  return (
    <html lang={locale} dir={dir}>
      <body>{children}</body>
    </html>
  );
}
```

When the user switches to Arabic (`ar`) or Hebrew (`he`), the whole document flips: the sidebar moves to the right, navigation flows right-to-left, and form labels align to the right.

### `useTextDirection()` hook
`frontend/hooks/useTextDirection.ts` returns the current text direction based on the active locale:

```tsx
import { useTextDirection } from '@/hooks/useTextDirection';

function MyComponent() {
  const direction = useTextDirection(); // 'ltr' | 'rtl'
  const isRTL = direction === 'rtl';

  return <div dir={direction}>{isRTL ? 'RTL layout' : 'LTR layout'}</div>;
}
```

The hook reads the active locale from the i18n context (falling back to `document.documentElement.dir`), and re-renders whenever the locale changes.

### Tailwind `rtl:` variants
`frontend/tailwind.config.a11y.js` enables RTL variants so direction-sensitive utilities can be written inline with the `rtl:` prefix:

```js
// frontend/tailwind.config.a11y.js
module.exports = {
  // ...
  plugins: [
    require('tailwindcss-rtl'), // provides rtl: / ltr: variants
  ],
  safelist: [
    // manual safelist for dynamically composed RTL utilities
    { pattern: /^(rtl|ltr):(ml|mr|pl|pr|text-left|text-right|flex-row|flex-row-reverse)-/ },
  ],
};
```

Usage:

```tsx
<div className="ml-4 rtl:ml-0 rtl:mr-4 text-left rtl:text-right flex flex-row rtl:flex-row-reverse">
  Content
</div>
```

### RTL-aware wrapper components
The component library provides layout primitives that handle direction automatically:

```tsx
import { RtlContainer, RtlAwareIcon } from '@soroban-scanner/ui-components';

function Panel() {
  return (
    <RtlContainer>
      {/* Applies dir and swaps flex direction for RTL locales */}
      <RtlAwareIcon name="arrow-right" />
      {/* Directional icons are mirrored automatically in RTL */}
    </RtlContainer>
  );
}
```

- **`RtlContainer`** — applies the correct `dir` attribute and swaps `flex-direction` (e.g. `row` → `row-reverse`) when the active locale is RTL.
- **`RtlAwareIcon`** — mirrors directional icons (arrows, chevrons, back/forward) using `transform: scaleX(-1)` in RTL, while leaving non-directional icons untouched.

### Direction-aware ARIA attributes
`A11yPrimitives.tsx` swaps `left`/`right` ARIA attributes based on text direction so screen readers announce the correct side:

```tsx
// A11yPrimitives.tsx
const direction = useTextDirection();
const startSide = direction === 'rtl' ? 'right' : 'left';
const endSide = direction === 'rtl' ? 'left' : 'right';

<aside aria-label="Sidebar" data-side={startSide} />
<button aria-label={`Close ${endSide} panel`} />
```

### CSS Classes
The RTL CSS provides utility classes for right-to-left layouts:

```css
[dir="rtl"] .text-start { text-align: right; }
[dir="rtl"] .ms-1 { margin-left: 0; margin-right: 0.25rem; }
[dir="rtl"] .border-start { border-left: none; border-right: 1px solid #dee2e6; }
```

### Automatic Direction Detection
The system automatically detects RTL languages and applies appropriate styling:

```tsx
// Document direction is automatically set
document.documentElement.dir = direction; // 'rtl' or 'ltr'
document.body.classList.add('rtl'); // or 'ltr'
```

### Adding a new RTL locale (e.g. Hebrew)
To add Hebrew (`he`) or any other RTL language:

1. **Add the locale to `RTL_LOCALES`** in both `component-library/src/i18n/config.ts` and `src/i18n/config.js`:
   ```ts
   export const RTL_LOCALES = ['ar', 'he', 'fa', 'ur'] as const;
   ```
2. **Add the locale to `supportedLngs`** in `src/i18n/config.js` and `component-library/src/i18n/config.ts`.
3. **Create the translation file** at `locales/he/common.json` (copy from `locales/en/common.json` and translate).
4. **Verify the layout** — `layout.tsx` picks up the new locale automatically via `RTL_LOCALES`; no per-locale code changes are needed.
5. **Check directional icons** — confirm `RtlAwareIcon` mirrors arrows correctly for the new locale.

### Running the RTL visual test
A visual test verifies the RTL layout end-to-end (sidebar on the right, content flowing RTL, form labels right-aligned, arrow icons pointing correctly):

```bash
# From the frontend directory
npm run test:rtl-visual
```

The test switches the locale to Arabic (`ar`), asserts `document.documentElement.dir === 'rtl'`, checks the sidebar is positioned on the right, verifies form labels are right-aligned, and confirms directional icons are mirrored. Run it after any change to `RTL_LOCALES`, `layout.tsx`, or the RTL wrapper components.

## Adding New Languages

To add a new language:

1. **Create Translation File**
```bash
mkdir locales/fr
cp locales/en/common.json locales/fr/common.json
```

2. **Translate Content**
Edit `locales/fr/common.json` with French translations.

3. **Update Configuration**
Add the language to the supported languages list:

```javascript
// src/i18n/config.js
supportedLngs: ['en', 'es', 'ar', 'fr']
```

4. **Add RTL Support (if needed)**
If the new language is RTL, add it to the RTL languages list:

```javascript
// component-library/src/i18n/config.ts
const rtlLanguages = ['ar', 'he', 'fa', 'ur', 'fr']; // if French was RTL
```

## Testing

Run the i18n test to verify the implementation:

```bash
node test-i18n.js
```

## Browser Compatibility

- **Modern Browsers**: Full support for all features
- **Legacy Browsers**: Basic i18n support (no RTL auto-detection)
- **Node.js**: Full CLI internationalization support

## Performance Considerations

- Translation files are loaded on-demand
- RTL styles are conditionally applied
- Language detection is cached
- Minimal runtime overhead

## Accessibility

- Proper `dir` attributes for screen readers
- Semantic HTML structure maintained
- ARIA labels for language controls
- High contrast mode support

## Troubleshooting

### Language Not Switching
- Check that translation files exist
- Verify language codes are correct
- Ensure i18n is initialized before use

### RTL Not Working
- Confirm language is in RTL list
- Check CSS classes are applied
- Verify document direction attribute

### Missing Translations
- Translation keys fall back to English
- Check console for missing key warnings
- Verify JSON structure is correct

## Contributing

When contributing to i18n:

1. **New Features**: Add translation keys for all supported languages
2. **Text Changes**: Update all translation files, not just English
3. **Testing**: Test with all languages, especially RTL
4. **Documentation**: Update this README for new features

## Future Enhancements

- **More Languages**: Easy to add additional language support
- **Pluralization**: Advanced plural rules for different languages
- **Gender**: Gender-specific translations where applicable
- **Region-Specific**: Country-specific formatting (en-US vs en-GB)
- **Dynamic Loading**: Lazy loading of translation files
- **Browser Detection**: Automatic language detection from browser settings
