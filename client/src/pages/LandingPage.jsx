/**
 * Landing page – public homepage.
 */
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from '../components/common/LanguageSwitcher';
import { FiArrowRight, FiShield, FiGlobe, FiMic, FiTrendingUp } from 'react-icons/fi';

export default function LandingPage() {
  const { t } = useTranslation();

  const features = [
    { icon: FiTrendingUp, title: t('landing.f1Title'), desc: t('landing.f1Desc') },
    { icon: FiGlobe, title: t('landing.f2Title'), desc: t('landing.f2Desc') },
    { icon: FiMic, title: t('landing.f3Title'), desc: t('landing.f3Desc') },
    { icon: FiShield, title: t('landing.f4Title'), desc: t('landing.f4Desc') },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-primary-50 to-white">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 lg:px-16">
        <span className="text-2xl font-bold text-primary-700">🌾 AgriConnect AI</span>
        <div className="flex items-center gap-3">
          <LanguageSwitcher />
          <Link to="/login" className="btn-secondary text-sm">{t('landing.login')}</Link>
          <Link to="/register" className="btn-primary text-sm">{t('landing.register')}</Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="mx-auto mt-12 max-w-4xl text-center px-6">
        <h1 className="text-4xl font-extrabold leading-tight text-gray-900 sm:text-5xl lg:text-6xl">
          {t('landing.headline1')}<br />
          <span className="text-primary-600">{t('landing.headline2')}</span>
        </h1>
        <p className="mt-6 text-lg text-gray-600 max-w-2xl mx-auto">
          {t('landing.heroDesc')}
        </p>
        <div className="mt-8 flex justify-center gap-4">
          <Link to="/register" className="btn-primary flex items-center gap-2 text-base">
            {t('landing.startSelling')} <FiArrowRight />
          </Link>
          <Link to="/register?role=buyer" className="btn-accent flex items-center gap-2 text-base">
            {t('landing.startBuying')} <FiArrowRight />
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto mt-24 max-w-6xl px-6 pb-24">
        <h2 className="text-center text-2xl font-bold text-gray-900">{t('landing.whyTitle')}</h2>
        <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f.title} className="card text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-100 text-primary-600">
                <f.icon size={26} />
              </div>
              <h3 className="mt-4 font-semibold text-gray-900">{f.title}</h3>
              <p className="mt-2 text-sm text-gray-500">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-200 py-6 text-center text-sm text-gray-400">
        © {new Date().getFullYear()} {t('landing.footer')}
      </footer>
    </div>
  );
}
