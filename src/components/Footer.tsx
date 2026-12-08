import { ExternalLink, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function Footer() {
  const { navigate, t, language, setLanguage } = useApp();

  return (
    <footer className="border-t border-slate-200 bg-[#14213D] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-1">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#D62839]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M12 2.5C12 2.5 5.5 9.8 5.5 14.5C5.5 18.09 8.41 21 12 21C15.59 21 18.5 18.09 18.5 14.5C18.5 9.8 12 2.5 12 2.5Z"
                    fill="#FFFFFF"
                  />
                  <path d="M12 10.5V16.5M9 13.5H15" stroke="#D62839" strokeWidth="1.9" strokeLinecap="round" />
                </svg>
              </span>
              <span className="font-display text-lg font-bold text-white">LifeLink</span>
            </div>
            <p className="mt-3 text-sm font-semibold text-white">{t.footer.tagline}</p>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-300/90">
              {t.footer.medicalNotice}
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Privacy-first donor consent protection</span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white">{t.footer.quickLinks}</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('find-blood')}
                  className="text-slate-300 transition-colors hover:text-white"
                >
                  {t.nav.findBlood}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('become-donor')}
                  className="text-slate-300 transition-colors hover:text-white"
                >
                  {t.nav.becomeDonor}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('emergency')}
                  className="text-slate-300 transition-colors hover:text-white"
                >
                  {t.nav.emergency}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('organ-donation')}
                  className="text-slate-300 transition-colors hover:text-white"
                >
                  {t.nav.organDonation}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('hospital-portal')}
                  className="text-slate-300 transition-colors hover:text-white"
                >
                  {t.nav.hospitalPortal}
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white">{t.footer.legal}</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('about')}
                  className="text-slate-300 transition-colors hover:text-white"
                >
                  {t.nav.about}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('contact')}
                  className="text-slate-300 transition-colors hover:text-white"
                >
                  {t.nav.contact}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('privacy')}
                  className="text-slate-300 transition-colors hover:text-white"
                >
                  {t.footer.privacy}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('terms')}
                  className="text-slate-300 transition-colors hover:text-white"
                >
                  {t.footer.terms}
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white">{t.footer.officialResources}</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a
                  href="https://notto.mohfw.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-slate-300 transition-colors hover:text-white"
                >
                  <span>NOTTO (Organ Donation)</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <a
                  href="https://eraktkosh.mohfw.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-slate-300 transition-colors hover:text-white"
                >
                  <span>e-RaktKosh (Blood Banks)</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </li>
            </ul>

            <div className="mt-6 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-medium border transition-colors ${
                  language === 'en'
                    ? 'border-white bg-white text-[#14213D] font-semibold'
                    : 'border-white/25 text-slate-200 hover:border-white/60'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage('kn')}
                className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-medium border transition-colors ${
                  language === 'kn'
                    ? 'border-white bg-white text-[#14213D] font-semibold'
                    : 'border-white/25 text-slate-200 hover:border-white/60'
                }`}
              >
                ಕನ್ನಡ
              </button>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-white/15 pt-6 text-xs text-slate-300/80 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} LifeLink – Blood &amp; Organ Donor Network.</p>
          <p>Community healthcare coordination platform for villages, Gram Panchayats &amp; towns in India.</p>
        </div>
      </div>
    </footer>
  );
}
