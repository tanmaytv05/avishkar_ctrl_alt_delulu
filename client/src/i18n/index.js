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
import asLang from './as.json';
import ur from './ur.json';
import brx from './brx.json';
import doi from './doi.json';
import ks from './ks.json';
import kok from './kok.json';
import mai from './mai.json';
import mni from './mni.json';
import ne from './ne.json';
import sa from './sa.json';
import sat from './sat.json';
import sd from './sd.json';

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
      as: { translation: asLang },
      ur: { translation: ur },
      brx: { translation: brx },
      doi: { translation: doi },
      ks: { translation: ks },
      kok: { translation: kok },
      mai: { translation: mai },
      mni: { translation: mni },
      ne: { translation: ne },
      sa: { translation: sa },
      sat: { translation: sat },
      sd: { translation: sd },
    },
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  });

export default i18n;
