import { en } from './en';
import { ar } from './ar';
import { fr } from './fr';
import { LocaleCode, TranslationDict } from './types';

export type { LocaleCode, TranslationDict };

export const LOCALES: Record<LocaleCode, TranslationDict> = { en, ar, fr };

export function getTranslation(locale: LocaleCode): TranslationDict {
  return LOCALES[locale] ?? en;
}
