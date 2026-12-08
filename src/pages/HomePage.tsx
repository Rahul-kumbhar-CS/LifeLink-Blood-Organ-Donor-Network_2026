import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Building2,
  ChevronDown,
  Droplets,
  ExternalLink,
  HeartPulse,
  ShieldCheck,
  Siren,
  Users,
} from 'lucide-react';
import donorCareImg from '../assets/images/donor_care_process_1796638622618.jpg';
import heroIllustration from '../assets/images/lifelink_hero_illustration_1796745886293.jpg';
import organAwarenessImg from '../assets/images/organ_awareness_hope_1796638623263.jpg';
import ruralOutreachImg from '../assets/images/rural_outreach_panchayat_1796638625001.jpg';
import { useApp } from '../context/AppContext';
import { ALL_BLOOD_GROUPS, type BloodGroup, type PlatformStats } from '../types/lifelink';

interface HomePageProps {
  onQuickSearchBloodGroup: (bg: BloodGroup) => void;
}

export function HomePage({ onQuickSearchBloodGroup }: HomePageProps) {
  const { t, navigate, language } = useApp();
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [statsConfigured, setStatsConfigured] = useState<boolean>(true);
  const [statsLoading, setStatsLoading] = useState<boolean>(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let mounted = true;
    async function loadStats() {
      try {
        const res = await fetch('/api/stats');
        if (res.ok) {
          const data = await res.json();
          if (!mounted) return;
          setStatsConfigured(Boolean(data.configured));
          setStats(data.stats || null);
        }
      } catch {
        // Keep loading complete
      } finally {
        if (mounted) setStatsLoading(false);
      }
    }
    void loadStats();
    return () => {
      mounted = false;
    };
  }, []);

  const markImgError = (key: string) => {
    setImgErrors((prev) => ({ ...prev, [key]: true }));
  };

  return (
    <div className="bg-[#F7F8FA]">
      {/* 1. HERO SECTION */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-[#D62839]">
                <HeartPulse className="h-4 w-4 shrink-0" />
                <span>{t.hero.locationContext}</span>
              </p>

              <h1
                className="mt-3 font-display font-extrabold tracking-tight text-[#14213D]"
                style={{ fontSize: 'clamp(2.25rem, 4.1vw, 3.6rem)', lineHeight: 1.08, textWrap: 'balance' }}
              >
                {t.hero.title}
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                {t.hero.subtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => navigate('find-blood')}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#D62839] px-6 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#B51D2D] whitespace-nowrap shrink-0"
                >
                  <Droplets className="h-4 w-4" />
                  <span>{t.hero.findDonorCta}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('become-donor')}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 border-[#14213D] bg-white px-6 py-3 text-sm font-semibold text-[#14213D] transition-colors hover:bg-[#14213D] hover:text-white whitespace-nowrap shrink-0"
                >
                  <span>{t.hero.registerDonorCta}</span>
                </button>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                <button
                  type="button"
                  onClick={() => navigate('emergency')}
                  className="inline-flex min-h-[36px] items-center gap-1.5 font-semibold text-[#D62839] underline decoration-[#D62839]/50 underline-offset-4 hover:text-[#B51D2D]"
                >
                  <Siren className="h-4 w-4 shrink-0" />
                  <span>{t.hero.emergencyLink}</span>
                </button>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
                  <ShieldCheck className="h-4 w-4 text-emerald-700" />
                  {language === 'kn'
                    ? 'ಗೌಪ್ಯತೆ-ರಕ್ಷಿತ ಸಮುದಾಯ ವೇದಿಕೆ'
                    : 'Privacy-first · Consent-protected phone sharing'}
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-[#FAD4D8] bg-[#FFF0F1] p-3 sm:p-4">
                <div className="overflow-hidden rounded-xl bg-white border border-slate-200/80">
                  {!imgErrors.hero ? (
                    <img
                      src={heroIllustration}
                      alt="Healthcare professionals and community coordinator linking local clinics and hospitals through LifeLink"
                      onError={() => markImgError('hero')}
                      className="aspect-[4/3] w-full object-cover"
                    />
                  ) : (
                    <div className="flex aspect-[4/3] w-full flex-col items-center justify-center bg-[#14213D] p-8 text-center text-white">
                      <HeartPulse className="h-12 w-12 text-[#D62839]" />
                      <p className="mt-3 font-display text-xl font-bold">LifeLink Healthcare Network</p>
                    </div>
                  )}
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#14213D]">
                  <span className="font-semibold">
                    {language === 'kn' ? 'ಗ್ರಾಮ ಪಂಚಾಯಿತಿ ಮತ್ತು ಆಸ್ಪತ್ರೆ ಸಂಪರ್ಕ' : 'Verified Community & Clinical Coordination'}
                  </span>
                  <span className="text-slate-600">
                    {language === 'kn' ? 'ಪರವಾನಗಿ ಪಡೆದ ರಕ್ತನಿಧಿಗಳ ಸಹಕಾರ' : 'Licensed Blood Bank Guided'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 2. REAL DATABASE-BACKED LIVE IMPACT STATS */}
          <div className="mt-12 border-t border-slate-200 pt-10">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#14213D]">{t.stats.title}</h2>
                <p className="text-sm text-slate-600">{t.stats.subtitle}</p>
              </div>
              {!statsConfigured && !statsLoading && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900">
                  {t.stats.unconfiguredNote}
                </p>
              )}
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-600">{t.stats.registeredDonors}</p>
                  <Users className="h-4 w-4 text-[#14213D]" />
                </div>
                <p className="mt-3 font-mono text-3xl font-bold text-[#14213D] tabular-nums">
                  {statsLoading ? '...' : stats ? stats.registeredDonors : '—'}
                </p>
              </div>

              <div className="rounded-xl border border-[#FAD4D8] bg-[#FFF0F1] p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#8E1824]">{t.stats.activeDonors}</p>
                  <Droplets className="h-4 w-4 text-[#D62839]" />
                </div>
                <p className="mt-3 font-mono text-3xl font-bold text-[#D62839] tabular-nums">
                  {statsLoading ? '...' : stats ? stats.activeDonors : '—'}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-600">{t.stats.bloodRequests}</p>
                  <Activity className="h-4 w-4 text-[#14213D]" />
                </div>
                <p className="mt-3 font-mono text-3xl font-bold text-[#14213D] tabular-nums">
                  {statsLoading ? '...' : stats ? stats.totalRequests : '—'}
                </p>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-emerald-900">{t.stats.successfulConnections}</p>
                  <ShieldCheck className="h-4 w-4 text-emerald-700" />
                </div>
                <p className="mt-3 font-mono text-3xl font-bold text-emerald-700 tabular-nums">
                  {statsLoading ? '...' : stats ? stats.successfulConnections : '—'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. HOW LIFELINK WORKS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              {!imgErrors.care ? (
                <img
                  src={donorCareImg}
                  alt="Medical nurse checking volunteer blood donor blood pressure inside accredited center"
                  onError={() => markImgError('care')}
                  className="aspect-[4/3] w-full object-cover"
                />
              ) : (
                <div className="flex aspect-[4/3] w-full items-center justify-center bg-[#14213D] text-white">
                  <ShieldCheck className="h-12 w-12 text-[#D62839]" />
                </div>
              )}
              <div className="border-t border-slate-200 p-5">
                <p className="text-xs font-semibold text-[#D62839]">
                  {language === 'kn' ? 'ಸುರಕ್ಷತಾ ಮಾನದಂಡ' : 'Clinical Safety & Privacy Standard'}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {language === 'kn'
                    ? 'ರಕ್ತದಾನವು ಯಾವಾಗಲೂ ಪರವಾನಗಿ ಪಡೆದ ಆಸ್ಪತ್ರೆ ಅಥವಾ ರಕ್ತನಿಧಿಯ ಮೇಲ್ವಿಚಾರಣೆಯಲ್ಲಿ ನಡೆಯಬೇಕು.'
                    : 'All blood screening, cross-matching, and collection take place strictly at licensed blood banks.'}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#D62839]">
              {language === 'kn' ? 'ಸರಳ ಪ್ರಕ್ರಿಯೆ' : 'Simple, Consent-Driven Care'}
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#14213D] sm:text-3xl">
              {t.howItWorks.title}
            </h2>
            <p className="mt-2 text-base text-slate-600">{t.howItWorks.subtitle}</p>

            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
              {t.howItWorks.steps.map((step) => (
                <div
                  key={step.num}
                  className="rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-[#FAD4D8]"
                >
                  <span className="font-mono text-sm font-bold text-[#D62839]">{step.num}</span>
                  <h3 className="mt-2 font-display text-base font-bold text-[#14213D]">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. BLOOD GROUP DIRECTORY OVERVIEW */}
      <section className="border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#14213D] sm:text-3xl">
                {t.bloodGroups.title}
              </h2>
              <p className="mt-2 text-sm text-slate-600">{t.bloodGroups.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('find-blood')}
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[#D62839] hover:text-[#B51D2D] whitespace-nowrap shrink-0"
            >
              <span>{t.hero.findDonorCta}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
            {ALL_BLOOD_GROUPS.map((bg) => {
              const count = stats ? stats.bloodGroupCounts[bg] ?? 0 : null;
              return (
                <button
                  key={bg}
                  type="button"
                  onClick={() => onQuickSearchBloodGroup(bg)}
                  className="group flex flex-col items-start justify-between rounded-xl border border-slate-200 bg-[#F7F8FA] p-4 text-left transition-all hover:border-[#D62839] hover:bg-[#FFF0F1]"
                >
                  <span className="font-mono text-2xl font-bold text-[#D62839]">
                    {bg}
                  </span>
                  <div className="mt-4">
                    <p className="font-mono text-lg font-bold text-[#14213D] tabular-nums">
                      {statsLoading ? '...' : count !== null ? count : '—'}
                    </p>
                    <p className="text-xs text-slate-600">{t.bloodGroups.availableLabel}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-6 rounded-xl border border-slate-200 bg-[#F7F8FA] p-4 text-xs leading-relaxed text-slate-700">
            {t.bloodGroups.medicalNotice}
          </div>
        </div>
      </section>

      {/* 5. EMERGENCY ASSISTANCE & HOSPITAL NETWORK SPLIT */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Emergency Assistance Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#FAD4D8] bg-[#FFF0F1] p-7 sm:p-8">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#D62839]">
                <Siren className="h-4 w-4 shrink-0" />
                <span>{language === 'kn' ? 'ತುರ್ತು ರಕ್ತದ ನೆರವು' : 'Emergency Blood Assistance'}</span>
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold text-[#14213D]">
                {language === 'kn'
                  ? 'ತುರ್ತು ರಕ್ತದ ಅವಶ್ಯಕತೆಯನ್ನು ತಕ್ಷಣ ಹಂಚಿಕೊಳ್ಳಿ'
                  : 'Urgent Blood Need? Coordinate With Verified Donors'}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-700">
                {language === 'kn'
                  ? 'ಆಸ್ಪತ್ರೆ ವಿವರಗಳೊಂದಿಗೆ ತುರ್ತು ರಕ್ತದ ವಿನಂತಿಯನ್ನು ಸಲ್ಲಿಸಿ ಅಥವಾ ನಿಮ್ಮ ಜಿಲ್ಲೆಯ ಸಕ್ರಿಯ ವಿನಂತಿಗಳಿಗೆ ದಾನಿಯಾಗಿ ಪ್ರತಿಕ್ರಿಯಿಸಿ.'
                  : 'Submit a hospital-verified blood request by district and urgency level, or pledge your support directly to active patient requests in your region.'}
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('emergency')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D62839] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#B51D2D] whitespace-nowrap shrink-0"
              >
                <span>{t.hero.emergencyLink}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Hospital & Blood Bank Network Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7 sm:p-8">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#14213D]">
                <Building2 className="h-4 w-4 shrink-0 text-[#D62839]" />
                <span>{language === 'kn' ? 'ಆಸ್ಪತ್ರೆ ಮತ್ತು ರಕ್ತನಿಧಿ ಜಾಲ' : 'Hospitals & Blood Banks'}</span>
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold text-[#14213D]">
                {language === 'kn'
                  ? 'ಪರಿಶೀಲಿಸಿದ ಆಸ್ಪತ್ರೆಗಳು ಮತ್ತು ರಕ್ತನಿಧಿ ಪೋರ್ಟಲ್'
                  : 'Institutional Portal for Verified Hospitals'}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {language === 'kn'
                  ? 'ಸರ್ಕಾರಿ ಆಸ್ಪತ್ರೆಗಳು, ಪ್ರಾಥಮಿಕ ಆರೋಗ್ಯ ಕೇಂದ್ರಗಳು ಮತ್ತು ಪರವಾನಗಿ ಪಡೆದ ರಕ್ತನಿಧಿಗಳು ತಮ್ಮ ಸಂಸ್ಥೆಯನ್ನು ನೋಂದಾಯಿಸಿ ತುರ್ತು ವಿನಂತಿಗಳನ್ನು ಸಮನ್ವಯಗೊಳಿಸಬಹುದು.'
                  : 'Government hospitals, PHCs/CHCs, and licensed blood banks can register for Super Administrator verification, view the verified directory, and track regional emergency needs.'}
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('hospital-portal')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#14213D] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1F325C] whitespace-nowrap shrink-0"
              >
                <span>{t.nav.hospitalPortal}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('hospital-register')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold text-[#14213D] transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <span>Register Hospital</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 6. ORGAN DONATION AWARENESS SPOTLIGHT */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-[#14213D] text-white">
          <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
            <div className="flex flex-col justify-center p-8 sm:p-10 lg:col-span-7">
              <p className="text-xs font-semibold tracking-wide text-[#FF9CA6]">
                {language === 'kn' ? 'ಅಂಗಾಂಗ ದಾನ ಜಾಗೃತಿ' : 'Official Organ Donation Awareness'}
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {t.organSpotlight.title}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-200 sm:text-base">
                {t.organSpotlight.subtitle}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => navigate('organ-donation')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D62839] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B51D2D] whitespace-nowrap shrink-0"
                >
                  <span>{t.organSpotlight.cta}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href="https://notto.mohfw.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/25 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
                >
                  <span>{t.organSpotlight.nottoCta}</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>

              <p className="mt-6 text-xs leading-relaxed text-slate-300">
                {t.organSpotlight.disclaimer}
              </p>
            </div>

            <div className="lg:col-span-5">
              {!imgErrors.organ ? (
                <img
                  src={organAwarenessImg}
                  alt="Symbolic green sapling and pledge card representing organ donation awareness"
                  onError={() => markImgError('organ')}
                  className="h-64 w-full object-cover lg:h-full"
                />
              ) : (
                <div className="flex h-64 w-full items-center justify-center bg-[#1F325C] lg:h-full">
                  <HeartPulse className="h-12 w-12 text-[#D62839]" />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 7. ELIGIBILITY & GRAM PANCHAYAT COMMUNITY OUTREACH */}
      <section className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            {/* Eligibility */}
            <div className="lg:col-span-6">
              <h2 className="font-display text-2xl font-bold text-[#14213D]">{t.eligibility.title}</h2>
              <p className="mt-2 text-sm text-slate-600">{t.eligibility.subtitle}</p>
              <div className="mt-6 space-y-3.5">
                {t.eligibility.items.map((item) => (
                  <div key={item.title} className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-4">
                    <h3 className="text-sm font-bold text-[#14213D]">{item.title}</h3>
                    <p className="mt-1 text-sm text-slate-600">{item.detail}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Village & Gram Panchayat Outreach */}
            <div className="lg:col-span-6">
              <h2 className="font-display text-2xl font-bold text-[#14213D]">
                {language === 'kn' ? 'ಗ್ರಾಮ ಪಂಚಾಯಿತಿ ಆರೋಗ್ಯ ಸಹಕಾರ' : 'Rural & Gram Panchayat Outreach'}
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                {language === 'kn'
                  ? 'ಗ್ರಾಮೀಣ ಸಮುದಾಯಗಳು ಮತ್ತು ಪ್ರಾಥಮಿಕ ಆರೋಗ್ಯ ಕೇಂದ್ರಗಳಿಗೆ ಸುರಕ್ಷಿತ ರಕ್ತದಾನ ಸಮನ್ವಯ.'
                  : 'Designed for accessible village-level coordination with bilingual English and Kannada guidance.'}
              </p>

              <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-[#F7F8FA]">
                {!imgErrors.outreach ? (
                  <img
                    src={ruralOutreachImg}
                    alt="Gram Panchayat community health awareness gathering in rural village courtyard"
                    onError={() => markImgError('outreach')}
                    className="h-56 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-56 items-center justify-center bg-[#14213D] text-white">
                    <Users className="h-10 w-10 text-[#D62839]" />
                  </div>
                )}

                <div className="border-t border-slate-200 bg-white p-6 space-y-4">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#14213D]">
                      {language === 'kn'
                        ? 'ನಿಮ್ಮ ಗ್ರಾಮ ಪಂಚಾಯಿತಿಯನ್ನು ಸೇರಿಸಿ'
                        : 'Built for Rural Accessibility & Donor Privacy'}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {language === 'kn'
                        ? 'ಜಿಲ್ಲೆ, ತಾಲೂಕು ಮತ್ತು ಗ್ರಾಮ ಮಟ್ಟದ ಹುಡುಕಾಟ ಹಾಗೂ ದಾನಿಗಳ ಅನುಮತಿಯ ನಂತರವೇ ಫೋನ್ ಹಂಚಿಕೆ ಲಭ್ಯವಿದೆ.'
                        : 'District, taluk, and village search filters pair with strict per-request donor consent so phone numbers are shared only when explicitly approved.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => navigate('contact')}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#14213D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1F325C] whitespace-nowrap"
                    >
                      <span>Partner With LifeLink</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('about')}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-[#14213D] hover:bg-slate-50 whitespace-nowrap"
                    >
                      <span>Learn More</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. FAQ ACCORDION */}
      <section className="border-t border-slate-200 bg-[#F7F8FA] py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-bold text-[#14213D] sm:text-3xl">{t.faq.title}</h2>
          <div className="mt-8 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
            {t.faq.items.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div key={item.q} className="p-5 sm:p-6">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : idx)}
                    aria-expanded={open}
                    className="flex min-h-[44px] w-full items-center justify-between gap-4 text-left"
                  >
                    <span className="font-display text-base font-semibold text-[#14213D]">{item.q}</span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-slate-500 transition-transform ${open ? 'rotate-180 text-[#D62839]' : ''}`}
                    />
                  </button>
                  {open && <p className="mt-3 text-sm leading-relaxed text-slate-600">{item.a}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
