import { useState } from 'react';
import { Menu, Shield, UserCheck, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { PageRoute } from '../types/lifelink';

export function Navbar() {
  const { route, navigate, t, user, isAdmin, language, setLanguage } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { id: PageRoute; label: string }[] = [
    { id: 'home', label: t.nav.home },
    { id: 'find-blood', label: t.nav.findBlood },
    { id: 'become-donor', label: t.nav.becomeDonor },
    { id: 'organ-donation', label: t.nav.organDonation },
    { id: 'emergency', label: t.nav.emergency },
    { id: 'hospital-portal', label: t.nav.hospitalPortal },
    { id: 'about', label: t.nav.about },
    { id: 'contact', label: t.nav.contact },
  ];

  const handleNav = (id: PageRoute) => {
    navigate(id);
    setMobileOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D62839]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF0F1] border border-[#FAD4D8]">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <path
                  d="M12 2.5C12 2.5 5.5 9.8 5.5 14.5C5.5 18.09 8.41 21 12 21C15.59 21 18.5 18.09 18.5 14.5C18.5 9.8 12 2.5 12 2.5Z"
                  fill="#D62839"
                />
                <path d="M12 10.5V16.5M9 13.5H15" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" />
              </svg>
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-[#14213D] whitespace-nowrap shrink-0">
              LifeLink
            </span>
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-3 xl:gap-5">
            {navItems.map((item) => {
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`relative py-2 text-[13px] xl:text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    active
                      ? 'border-[#D62839] text-[#14213D] font-semibold'
                      : 'border-transparent text-slate-600 hover:text-[#14213D] hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Account CTA & Mobile Drawer Trigger */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleNav(user ? 'dashboard' : 'auth')}
              className="hidden sm:inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#14213D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1F325C] whitespace-nowrap shrink-0"
            >
              {user && <UserCheck className="h-3.5 w-3.5 text-emerald-300" />}
              <span>{user ? t.nav.dashboard : t.nav.signIn}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-[#14213D] lg:hidden hover:bg-slate-100"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
            <div className="flex flex-col gap-1">
              {navItems.map((item) => {
                const active = route === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`min-h-[44px] w-full rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#FFF0F1] font-semibold text-[#D62839]'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-[#14213D]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleNav('admin')}
                  className={`min-h-[44px] w-full flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium ${
                    route === 'admin' ? 'bg-[#14213D] text-white' : 'text-[#14213D] hover:bg-slate-100'
                  }`}
                >
                  <Shield className="h-4 w-4" />
                  <span>{t.nav.admin}</span>
                </button>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3">
                <div className="flex items-center gap-1 rounded-lg bg-[#F7F8FA] p-1 border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setLanguage('en')}
                    className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      language === 'en' ? 'bg-white text-[#14213D] shadow-xs font-semibold' : 'text-slate-600'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setLanguage('kn')}
                    className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      language === 'kn' ? 'bg-white text-[#14213D] shadow-xs font-semibold' : 'text-slate-600'
                    }`}
                  >
                    ಕನ್ನಡ
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleNav(user ? 'dashboard' : 'auth')}
                  className="min-h-[44px] rounded-lg bg-[#D62839] px-5 py-2 text-xs font-semibold text-white hover:bg-[#B51D2D] whitespace-nowrap shrink-0"
                >
                  {user ? t.nav.dashboard : t.nav.signIn}
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Secondary bilingual & admin utility bar */}
      <div className="border-b border-slate-200 bg-[#14213D] text-slate-200">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2 text-xs sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-white">LifeLink Network</span>
            <span className="text-slate-400" aria-hidden="true">·</span>
            <span className="text-slate-300">{t.footer.tagline}</span>
          </div>

          <div className="flex items-center gap-4">
            {isAdmin && (
              <button
                type="button"
                onClick={() => handleNav('admin')}
                className={`inline-flex items-center gap-1.5 font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  route === 'admin' ? 'text-[#FF8C96] underline underline-offset-4' : 'text-white hover:text-[#FF8C96]'
                }`}
              >
                <Shield className="h-3.5 w-3.5" />
                <span>{t.nav.admin}</span>
              </button>
            )}
            <div
              className="flex items-center gap-1 rounded-md bg-white/10 p-0.5 border border-white/15"
              role="group"
              aria-label="Language switcher"
            >
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  language === 'en' ? 'bg-white text-[#14213D] font-semibold' : 'text-slate-200 hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage('kn')}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  language === 'kn' ? 'bg-white text-[#14213D] font-semibold' : 'text-slate-200 hover:text-white'
                }`}
              >
                ಕನ್ನಡ
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
