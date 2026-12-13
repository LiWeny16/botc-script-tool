import { isAdditionalLanguage, type AdditionalLanguage, type Language } from '../languages';

import { cn as cnCommon, en as enCommon, es as esCommon } from './common';
import { cn as cnApp, en as enApp, es as esApp } from './app';
import { cn as cnInput, en as enInput, es as esInput, de as deInput } from './input';
import { cn as cnScript, en as enScript, es as esScript, de as deScript } from './script';
import { cn as cnRepo, en as enRepo, es as esRepo } from './repo';
import { cn as cnAbout, en as enAbout, es as esAbout } from './about';
import { cn as cnCharacter, en as enCharacter, es as esCharacter, de as deCharacter } from './character';
import { cn as cnUi, en as enUi, es as esUi, de as deUi } from './ui';
import { cn as cnSecondPage, en as enSecondPage, es as esSecondPage } from './secondPage';
import { cn as cnImageGen, en as enImageGen, es as esImageGen } from './imageGen';
import { cn as cnCloud, en as enCloud, es as esCloud } from './cloud';
import { cn as cnAgent, en as enAgent, es as esAgent, de as deAgent } from './agent';
import { legacyPacks } from './legacyPacks';
import siteCn from './locales/site-cn.json';
import siteEn from './locales/site-en.json';
import siteEs from './locales/site-es.json';
import siteDe from './locales/site-de.json';

const cn = {
  ...cnCommon,
  ...cnApp,
  ...cnInput,
  ...cnScript,
  ...cnRepo,
  ...cnAbout,
  ...cnCharacter,
  ...cnUi,
  ...cnSecondPage,
  ...cnImageGen,
  ...cnCloud,
  ...cnAgent,
  ...siteCn,
} as const;

const en = {
  ...enCommon,
  ...enApp,
  ...enInput,
  ...enScript,
  ...enRepo,
  ...enAbout,
  ...enCharacter,
  ...enUi,
  ...enSecondPage,
  ...enImageGen,
  ...enCloud,
  ...enAgent,
  ...siteEn,
  // The Chinese input table has this key, but the original English table did not.
  'dialog.unlockModeTitle': 'Unlock edit mode',
} as const;

const es = {
  ...esCommon,
  ...esApp,
  ...esInput,
  ...esScript,
  ...esRepo,
  ...esAbout,
  ...esCharacter,
  ...esUi,
  ...esSecondPage,
  ...esImageGen,
  ...esCloud,
  ...esAgent,
  ...legacyPacks.es.ui,
  ...siteEs,
} as const;

export type TranslationKey = keyof typeof cn;

const de = {
  ...en,
  ...deInput,
  ...deScript,
  ...deCharacter,
  ...deUi,
  ...deAgent,
  ...legacyPacks.de.ui,
  ...siteDe,
};

export const translations: Record<Language, Partial<Record<TranslationKey, string>>> = {
  cn,
  en,
  es,
  de,
  ja: {}, fr: {}, ko: {}, ru: {}, pl: {}, th: {}, vi: {},
};

// Vite turns these into content-hashed assets in production. Fetching rather
// than importing allows a failed network request to be retried in the browser.
const uiUrls: Record<AdditionalLanguage, URL> = {
  ja: new URL('./locales/ja.json', import.meta.url),
  fr: new URL('./locales/fr.json', import.meta.url),
  ko: new URL('./locales/ko.json', import.meta.url),
  ru: new URL('./locales/ru.json', import.meta.url),
  pl: new URL('./locales/pl.json', import.meta.url),
  th: new URL('./locales/th.json', import.meta.url),
  vi: new URL('./locales/vi.json', import.meta.url),
};

const siteUrls: Record<AdditionalLanguage, URL> = {
  ja: new URL('./locales/site-ja.json', import.meta.url),
  fr: new URL('./locales/site-fr.json', import.meta.url),
  ko: new URL('./locales/site-ko.json', import.meta.url),
  ru: new URL('./locales/site-ru.json', import.meta.url),
  pl: new URL('./locales/site-pl.json', import.meta.url),
  th: new URL('./locales/site-th.json', import.meta.url),
  vi: new URL('./locales/site-vi.json', import.meta.url),
};

const loaded: Partial<Record<AdditionalLanguage, boolean>> = {};
const pending: Partial<Record<AdditionalLanguage, Promise<void>>> = {};

async function fetchJson<T>(url: URL): Promise<T> {
  const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error(`Failed to load language data (${response.status}): ${url}`);
  return response.json() as Promise<T>;
}

/** Load each UI table once; concurrent requests share work and failures can be retried. */
export function preloadUiLocale(language: Language): Promise<void> {
  if (!isAdditionalLanguage(language) || loaded[language]) return Promise.resolve();
  if (!pending[language]) {
    pending[language] = Promise.all([
      fetchJson<{ ui: Record<string, string> }>(uiUrls[language]),
      fetchJson<Record<string, string>>(siteUrls[language]),
    ])
      .then(([pack, site]) => {
        translations[language] = { ...pack.ui, ...site };
        loaded[language] = true;
      })
      .finally(() => { delete pending[language]; });
  }
  return pending[language]!;
}
