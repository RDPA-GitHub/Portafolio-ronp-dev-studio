import { useI18n } from '../../../../i18n/i18n-context';
import { caseStudyEn } from './caseStudy.en';
import { caseStudyEs, type CaseStudyMessages } from './caseStudy.es';

const TEXT = { es: caseStudyEs, en: caseStudyEn } as const;

/** Textos del caso de estudio en el idioma activo. */
export function useCaseStudyText(): CaseStudyMessages {
  return TEXT[useI18n().locale];
}
