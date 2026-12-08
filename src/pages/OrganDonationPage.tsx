import React, { useMemo, useState } from 'react';
import { ExternalLink, Info, ShieldAlert } from 'lucide-react';
import organAwarenessImg from '../assets/images/organ_awareness_hope_1796638623263.jpg';
import { useApp } from '../context/AppContext';
import { INDIA_LOCATIONS } from '../data/locations';

const DONATABLE_ORGANS = ['Kidneys', 'Liver', 'Heart', 'Lungs', 'Pancreas', 'Intestines'];
const DONATABLE_TISSUES = ['Corneas (Eyes)', 'Skin', 'Bone & Tendons', 'Heart Valves', 'Blood Vessels'];

const MYTHS_AND_FACTS = [
  {
    myth: 'My family will not be able to have a respectful funeral if I pledge my organs.',
    fact: 'Organ and tissue retrieval is performed with the utmost surgical dignity by authorized medical teams, leaving the body respectful for traditional last rites.',
  },
  {
    myth: 'I am too old or live in a rural village, so I cannot pledge.',
    fact: 'Any adult aged 18+ can pledge on the official NOTTO portal regardless of rural or urban residence. Medical suitability is assessed by doctors only at the appropriate time.',
  },
  {
    myth: 'Organ donation involves buying or selling organs.',
    fact: 'Under the Transplantation of Human Organs and Tissues Act (THOTA) in India, commercial trading in organs is strictly illegal and punishable by law.',
  },
  {
    myth: 'If I sign a pledge card, doctors will not try as hard to save me.',
    fact: 'Emergency doctors work solely to save the patient’s life. Organ donation is considered only after brain stem death or cardiac death is legally certified by an authorized medical board.',
  },
];

export function OrganDonationPage() {
  const { user, profile, apiFetch, notify, language } = useApp();

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [age, setAge] = useState('25');
  const [email, setEmail] = useState(user?.email || '');
  const [mobileNumber, setMobileNumber] = useState(profile?.phone || '');
  const [stateName, setStateName] = useState('Karnataka');
  const [district, setDistrict] = useState('Mandya');
  const [villageCity, setVillageCity] = useState('');
  const [selectedOrgans, setSelectedOrgans] = useState<string[]>(['Kidneys', 'Corneas (Eyes)']);
  const [awarenessNotes, setAwarenessNotes] = useState('');
  const [consentGiven, setConsentGiven] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const districtsForState = useMemo(() => {
    return INDIA_LOCATIONS.find((s) => s.name === stateName)?.districts || [];
  }, [stateName]);

  const toggleOrgan = (item: string) => {
    setSelectedOrgans((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]));
  };

  const handleInterestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = mobileNumber.replace(/[\s-]/g, '');
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      notify('error', 'Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch('/api/organ-interest', {
        method: 'POST',
        body: JSON.stringify({
          full_name: fullName,
          age: Number(age),
          email,
          mobile_number: cleanPhone,
          state: stateName,
          district,
          village_city: villageCity,
          organs_of_interest: selectedOrgans,
          awareness_notes: awarenessNotes,
          consent_given: consentGiven,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify('error', data.error || 'Could not record organ awareness interest.');
      } else {
        setSubmitted(true);
        notify('success', data.message);
      }
    } catch {
      notify('error', 'Network error while saving voluntary interest.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200 bg-[#14213D] p-8 text-white sm:p-10">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold text-[#FF9CA6]">
              {language === 'kn' ? 'ಅಂಗಾಂಗ ದಾನ ಶಿಕ್ಷಣ ಮತ್ತು NOTTO ಮಾರ್ಗದರ್ಶನ' : 'Organ Donation Education & Official NOTTO Guidance'}
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {language === 'kn' ? 'ಅಂಗಾಂಗ ದಾನ ಜಾಗೃತಿ' : 'Organ Donation Awareness'}
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-slate-200 sm:text-base">
              Organ donation is the voluntary gift of healthy organs or tissues to help save or transform the lives of
              patients suffering from organ failure. In India, all official organ donation pledges and transplant
              allocations are governed strictly by authorized government bodies under Indian law (THOTA).
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3.5">
              <a
                href="https://notto.mohfw.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D62839] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B51D2D] whitespace-nowrap"
              >
                <span>Register Officially on NOTTO</span>
                <ExternalLink className="h-4 w-4" />
              </a>
              <a
                href="#organ-interest-form"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/25 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10 whitespace-nowrap"
              >
                Record Voluntary Awareness Interest
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <img
              src={organAwarenessImg}
              alt="Organ donation awareness sapling and pledge card"
              className="aspect-[4/3] w-full rounded-xl object-cover border border-white/10"
            />
          </div>
        </div>
      </div>

      {/* Strict Compliance Disclaimer */}
      <div className="mt-6 flex items-start gap-3 rounded-xl border border-[#FAD4D8] bg-[#FFF0F1] p-4 text-xs leading-relaxed text-[#14213D]">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#D62839]" />
        <p>
          <strong>Important Legal &amp; Medical Scope:</strong> LifeLink does NOT match organ donors to patients,
          allocate organs, assess transplant eligibility, or facilitate any organ transactions. All official pledges and
          transplants must go strictly through the National Organ &amp; Tissue Transplant Organisation (NOTTO), SOTTO, and
          authorized hospitals under the Transplantation of Human Organs and Tissues Act.
        </p>
      </div>

      {/* What & Why + Living vs Deceased */}
      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7">
          <h2 className="font-display text-xl font-bold text-[#14213D]">What is Organ Donation &amp; Why It Matters</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Organ donation allows a healthy organ or tissue to be transplanted into a patient whose organ has failed. A
            single deceased donor can potentially save up to 8 lives through vital organs and restore sight or mobility to
            many more through tissue donation like corneas, skin, and bone.
          </p>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-4">
              <h3 className="text-sm font-bold text-[#14213D]">Organs That Can Be Donated</h3>
              <ul className="mt-2 space-y-1 text-xs text-slate-700">
                {DONATABLE_ORGANS.map((o) => (
                  <li key={o}>· {o}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-4">
              <h3 className="text-sm font-bold text-[#14213D]">Tissues That Can Be Donated</h3>
              <ul className="mt-2 space-y-1 text-xs text-slate-700">
                {DONATABLE_TISSUES.map((tItem) => (
                  <li key={tItem}>· {tItem}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7">
          <h2 className="font-display text-xl font-bold text-[#14213D]">Living vs. Deceased Donation</h2>
          <div className="mt-4 space-y-4">
            <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-4">
              <h3 className="text-sm font-bold text-[#14213D]">Living Donation</h3>
              <p className="mt-1 text-sm text-slate-600">
                Under Indian law, a healthy living adult can donate one kidney or a portion of the liver, typically to a
                near relative, strictly after thorough medical and statutory authorization committee approval.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-4">
              <h3 className="text-sm font-bold text-[#14213D]">Deceased Donation</h3>
              <p className="mt-1 text-sm text-slate-600">
                After certified brain stem death in an ICU or cardiac death (for tissues like corneas), families can
                honor their loved one’s pledge so authorized NOTTO/SOTTO registries allocate organs transparently to
                waiting patients.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-4">
              <h3 className="text-sm font-bold text-[#14213D]">How to Become an Official Donor</h3>
              <p className="mt-1 text-sm text-slate-600">
                1. Discuss your decision openly with your family. 2. Visit{' '}
                <a
                  href="https://notto.mohfw.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#D62839] underline"
                >
                  notto.mohfw.gov.in
                </a>{' '}
                to complete Form 7 pledge registration using Aadhaar/mobile OTP. 3. Keep your official NOTTO Donor Card.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Myths & Facts */}
      <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <h2 className="font-display text-2xl font-bold text-[#14213D]">Common Myths &amp; Verified Facts</h2>
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {MYTHS_AND_FACTS.map((item) => (
            <div key={item.myth} className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-5">
              <p className="text-xs font-semibold text-[#D62839]">Myth</p>
              <p className="mt-1 text-sm font-semibold text-[#14213D]">{item.myth}</p>
              <p className="mt-3 text-xs font-semibold text-emerald-700">Fact</p>
              <p className="mt-1 text-sm text-slate-700">{item.fact}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Voluntary Awareness Interest Form */}
      <div id="organ-interest-form" className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#14213D]">
              Record Voluntary Organ Donation Awareness Interest
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Receive step-by-step official NOTTO registration guidance for your Gram Panchayat or family. This is an
              awareness record only and is not a legal transplant pledge.
            </p>
          </div>
          <a
            href="https://notto.mohfw.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-[#14213D] hover:bg-slate-50 whitespace-nowrap"
          >
            <span>Go to Official NOTTO</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        {submitted ? (
          <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-6">
            <h3 className="font-display text-lg font-bold text-emerald-950">
              Voluntary Interest Recorded
            </h3>
            <p className="mt-2 text-sm text-emerald-900">
              Thank you for supporting organ donation awareness. Please complete your official Government of India pledge
              directly on the NOTTO website:
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a
                href="https://notto.mohfw.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#D62839] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#B51D2D]"
              >
                <span>Open Official NOTTO Website</span>
                <ExternalLink className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="min-h-[44px] rounded-lg border border-emerald-300 px-4 py-2.5 text-xs font-semibold text-emerald-900"
              >
                Submit Another Entry
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleInterestSubmit} className="mt-6 space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#14213D]">Full Name *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#D62839] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#14213D]">Age (18+) *</label>
                <input
                  type="number"
                  min={18}
                  max={100}
                  required
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#D62839] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#14213D]">Mobile Number (10 digits) *</label>
                <input
                  type="tel"
                  required
                  pattern="[6-9][0-9]{9}"
                  placeholder="9876543210"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#D62839] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#14213D]">Email Address *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#D62839] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#14213D]">State *</label>
                <select
                  value={stateName}
                  onChange={(e) => {
                    const next = e.target.value;
                    setStateName(next);
                    setDistrict(INDIA_LOCATIONS.find((s) => s.name === next)?.districts[0]?.name || '');
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-[#D62839] focus:outline-none"
                >
                  {INDIA_LOCATIONS.map((s) => (
                    <option key={s.name} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#14213D]">District *</label>
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-[#D62839] focus:outline-none"
                >
                  {districtsForState.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14213D]">
                Organs / Tissues You Wish to Learn About
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {[...DONATABLE_ORGANS, ...DONATABLE_TISSUES].map((item) => {
                  const active = selectedOrgans.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleOrgan(item)}
                      className={`min-h-[38px] rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'border-[#14213D] bg-[#14213D] text-white'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14213D]">
                Village / Gram Panchayat &amp; Questions (Optional)
              </label>
              <input
                type="text"
                placeholder="Village / Town name"
                value={villageCity}
                onChange={(e) => setVillageCity(e.target.value)}
                className="mt-1.5 mb-3 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#D62839] focus:outline-none"
              />
              <textarea
                rows={2}
                placeholder="Any awareness questions for community volunteers?"
                value={awarenessNotes}
                onChange={(e) => setAwarenessNotes(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#D62839] focus:outline-none"
              />
            </div>

            <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-[#F7F8FA] p-4 text-xs text-slate-700">
              <input
                type="checkbox"
                required
                checked={consentGiven}
                onChange={(e) => setConsentGiven(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#D62839]"
              />
              <span>
                I understand this records my voluntary interest for awareness and official NOTTO guidance only. LifeLink
                does not allocate organs or perform medical transplant matching.
              </span>
            </label>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                <Info className="h-4 w-4" />
                Guided by NOTTO India standards
              </span>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] rounded-xl bg-[#D62839] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#B51D2D] disabled:opacity-50"
              >
                {submitting ? 'Recording...' : 'Record Interest & Get NOTTO Guide'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
