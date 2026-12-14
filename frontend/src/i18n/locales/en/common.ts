import type { Messages } from '../es/common';

/** Interface texts in English. Must mirror the Spanish keys exactly (enforced by the type). */
export const en: Messages = {
  meta: {
    siteName: 'RONP Dev Studio',
    initTitle: 'Technical initialization · RONP Dev Studio',
    notFoundTitle: 'Page not found · RONP Dev Studio',
    errorTitle: 'Error · RONP Dev Studio',
  },
  a11y: {
    skipToContent: 'Skip to content',
  },
  theme: {
    label: 'Theme',
    light: 'Light',
    dark: 'Dark',
    system: 'System',
  },
  language: {
    label: 'Language',
    es: 'Español',
    en: 'English',
  },
  init: {
    eyebrow: 'P002 · Technical foundation',
    lead: 'Temporary technical screen. It confirms that the frontend, the design system and the API are connected. The final site is built from P003 onwards.',
    checksTitle: 'Initialization status',
    frontend: 'Frontend · React + TypeScript + Vite',
    frontendOk: 'Running',
    tokens: 'Design tokens · Deep Ocean Studio',
    tokensOk: 'Loaded',
    theme: 'Active theme',
    api: 'API · public settings',
    apiLoading: 'Checking…',
    apiOk: 'Connected',
    apiError: 'Offline',
    apiErrorDetail: 'The public settings could not be loaded ({reason}).',
    requestId: 'Tracking code: {id}',
    retry: 'Retry',
    source: 'Content source',
    sourceApi: 'Live API',
    sourceDemo: 'Demo data',
    languages: 'Available languages: {list}',
  },
  errors: {
    network: 'the API is not responding',
    timeout: 'request timed out',
    http: 'status {status}',
    parse: 'invalid response',
    unknown: 'unexpected error',
  },
  notFound: {
    title: 'Page not found',
    text: 'This address does not exist or has moved.',
    back: 'Back to home',
  },
  routeError: {
    title: 'Something went wrong',
    text: 'This page could not be displayed. Go back to the home page and try again.',
  },
};
