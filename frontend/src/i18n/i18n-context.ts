import { createContext, useContext } from 'react';
import type { Messages } from './locales/es/common';
import type { Locale } from './config';

export interface I18nValue {
  readonly locale: Locale;
  readonly t: Messages;
}

export const I18nContext = createContext<I18nValue | null>(null);

export function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useI18n debe usarse dentro de <LocaleLayout>');
  return value;
}
