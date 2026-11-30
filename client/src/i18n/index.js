import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import en from './en.json';
import hi from './hi.json';
import kn from './kn.json';
import ta from './ta.json';
import te from './te.json';
import mr from './mr.json';
import bn from './bn.json';
import gu from './gu.json';
import ml from './ml.json';
import pa from './pa.json';
import or from './or.json';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      hi: { translation: hi },
      kn: { translation: kn },
      ta: { translation: ta },
      te: { translation: te },
      mr: { translation: mr },
      bn: { translation: bn },
      gu: { translation: gu },
      ml: { translation: ml },
      pa: { translation: pa },
      or: { translation: or },
    },
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  });

export default i18n;
