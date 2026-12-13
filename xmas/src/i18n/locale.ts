const LOCALES = ["en", "fr", "de", "zh"] as const;

export type Locale = (typeof LOCALES)[number];

export function htmlLang(locale: string): string {
  return locale === "zh" ? "zh-Hans" : locale;
}

function known(tag: string): Locale | undefined {
  const primary = tag.toLowerCase().split(/[-_]/)[0];
  return LOCALES.find((locale) => locale === primary);
}

export function pickLocale(asked: string | null, languages: readonly string[]): Locale {
  if (asked !== null) return known(asked) ?? "en";
  for (const tag of languages) {
    const found = known(tag);
    if (found) return found;
  }
  return "en";
}
