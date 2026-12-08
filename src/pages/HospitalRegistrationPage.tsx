import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Building2, CheckCircle2, Info, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { INDIA_LOCATIONS } from '../data/locations';
import type { HospitalType } from '../types/lifelink';

const HOSPITAL_TYPE_OPTIONS: { value: HospitalType; label: string }[] = [
  { value: 'government', label: 'Government Hospital' },
  { value: 'private', label: 'Private Hospital' },
  { value: 'trust_ngo', label: 'Trust / NGO Charitable Hospital' },
  { value: 'blood_bank', label: 'Licensed Blood Bank / Component Centre' },
  { value: 'medical_college', label: 'Medical College Hospital' },
  { value: 'phc_chc', label: 'Primary / Community Health Centre (PHC / CHC)' },
];

async function parseResponseSafely(res: Response): Promise<{ data: Record<string, any> | null; rawText: string }> {
  const rawText = await res.text();
  if (!rawText) return { data: null, rawText: '' };
  try {
    return { data: JSON.parse(rawText) as Record<string, any>, rawText };
  } catch {
    return { data: null, rawText };
  }
}

export function HospitalRegistrationPage() {
  const { user, profile, apiFetch, navigate, notify, supabaseConfigured, language } = useApp();

  const [hospitalName, setHospitalName] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [hospitalType, setHospitalType] = useState<HospitalType>('government');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('Karnataka');
  const [district, setDistrict] = useState('Mandya');
  const [pinCode, setPinCode] = useState('');
  const [officialEmail, setOfficialEmail] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [repName, setRepName] = useState('');
  const [repDesignation, setRepDesignation] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedHospitalName, setSubmittedHospitalName] = useState('');

  useEffect(() => {
    if (profile) {
      setRepName((prev) => prev || profile.full_name || '');
      setOfficialEmail((prev) => prev || profile.email || '');
      if (profile.state) setStateName(profile.state);
      if (profile.district) setDistrict(profile.district);
    }
  }, [profile]);

  const districtsForState = useMemo(() => {
    return INDIA_LOCATIONS.find((s) => s.name === stateName)?.districts || [];
  }, [stateName]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (!user) {
      notify('info', 'Please sign in with an authorized staff account to register your hospital.');
      navigate('auth');
      return;
    }

    const cleanPin = pinCode.replace(/\s/g, '');
    if (!/^[1-9]\d{5}$/.test(cleanPin)) {
      setSubmitError('Please enter a valid 6-digit Indian PIN code.');
      return;
    }

    const cleanPhone = contactNumber.replace(/[\s-]/g, '');
    if (!/^([6-9]\d{9}|0\d{9,11})$/.test(cleanPhone)) {
      setSubmitError('Please enter a valid 10-digit Indian mobile number or STD landline starting with 0.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch('/api/hospitals/register', {
        method: 'POST',
        body: JSON.stringify({
          hospital_name: hospitalName.trim(),
          registration_number: registrationNumber.trim(),
          hospital_type: hospitalType,
          address: address.trim(),
          city: city.trim(),
          district: district.trim(),
          state: stateName.trim(),
          pin_code: cleanPin,
          official_email: officialEmail.trim(),
          contact_number: cleanPhone,
          authorized_rep_name: repName.trim(),
          authorized_rep_designation: repDesignation.trim(),
        }),
      });

      const { data } = await parseResponseSafely(res);
      if (!res.ok || !data) {
        const codeSuffix = data?.code ? ` [Code: ${data.code}]` : '';
        const msg = data?.error
          ? `${data.error}${codeSuffix}`
          : `Unable to submit hospital registration (HTTP ${res.status}).`;
        setSubmitError(msg);
        notify('error', msg);
        return;
      }

      setSubmittedHospitalName(hospitalName.trim());
      notify('success', data.message || 'Hospital registered and pending Super Admin verification.');
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? `Unable to reach registration service (${err.message}).`
          : 'Unable to reach registration service. Please check your connection.';
      setSubmitError(msg);
      notify('error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedHospitalName) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
          <div className="flex items-center gap-3 text-emerald-700">
            <CheckCircle2 className="h-6 w-6 shrink-0" />
            <h1 className="font-display text-2xl font-bold text-[#14213D]">Hospital Registration Submitted</h1>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            <strong className="text-[#14213D]">{submittedHospitalName}</strong> has been registered with status{' '}
            <strong className="font-mono text-amber-700">pending</strong>. A LifeLink Super Administrator must review and
            approve your license details before blood inventory can be published or displayed in the verified directory.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate('hospital-portal')}
              className="min-h-[44px] rounded-xl bg-[#14213D] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1F325C] whitespace-nowrap"
            >
              Open Hospital Dashboard
            </button>
            <button
              type="button"
              onClick={() => navigate('home')}
              className="min-h-[44px] rounded-xl border border-slate-300 px-5 py-2.5 text-xs font-semibold text-[#14213D] hover:bg-slate-50 whitespace-nowrap"
            >
              Return Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={() => navigate('hospital-portal')}
        className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[#14213D] hover:text-[#D62839]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Hospital Portal</span>
      </button>

      <div className="mt-4 border-b border-slate-200 pb-6">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#D62839]">
          <Building2 className="h-4 w-4" />
          <span>Hospital &amp; Blood Bank Onboarding</span>
        </div>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#14213D]">
          {language === 'kn' ? 'ಆಸ್ಪತ್ರೆ ನೋಂದಣಿ' : 'Register Your Hospital or Blood Bank'}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Enroll your clinical establishment or licensed blood bank on LifeLink. All new hospital registrations begin
          with <strong className="text-[#14213D]">pending</strong> verification status until approved by a Super
          Administrator.
        </p>
      </div>

      {/* Governance & Verification Notice */}
      <div className="mt-6 flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-700">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#14213D]" />
        <p>
          <strong className="text-[#14213D]">Super Administrator Verification Required:</strong> Unverified hospitals
          cannot publish blood stock inventory or appear in the verified public hospital directory. Your signed-in
          account will be linked as the primary hospital administrator.
        </p>
      </div>

      {!user && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 shrink-0 text-amber-700" />
            <span>Sign in or create an account first so your hospital staff profile is securely linked.</span>
          </div>
          <button
            type="button"
            onClick={() => navigate('auth')}
            className="min-h-[40px] rounded-lg bg-[#14213D] px-4 py-2 font-semibold text-white hover:bg-[#1F325C] whitespace-nowrap"
          >
            Sign In / Register Account
          </button>
        </div>
      )}

      {submitError && (
        <div role="alert" className="mt-5 rounded-xl border border-[#FAD4D8] bg-[#FFF0F1] p-4 text-xs text-[#8E1824]">
          <p className="font-semibold">Hospital Registration Error</p>
          <p className="mt-1 leading-relaxed">{submitError}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-8 space-y-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
        {/* Section 1: Institution Identity */}
        <div>
          <h2 className="font-display text-base font-bold text-[#14213D]">01. Institution Details</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Official legal name and government registration or blood bank license identifier.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="hosp-name" className="block text-xs font-semibold text-[#14213D]">
                Hospital Name *
              </label>
              <input
                id="hosp-name"
                type="text"
                required
                minLength={2}
                value={hospitalName}
                onChange={(e) => setHospitalName(e.target.value)}
                placeholder="e.g. Mandya Institute of Medical Sciences"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-[#14213D] focus:border-[#D62839] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="hosp-reg-no" className="block text-xs font-semibold text-[#14213D]">
                Hospital Registration / License Number *
              </label>
              <input
                id="hosp-reg-no"
                type="text"
                required
                minLength={3}
                value={registrationNumber}
                onChange={(e) => setRegistrationNumber(e.target.value)}
                placeholder="e.g. KA-BLB-2026-0412"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-mono text-sm text-[#14213D] focus:border-[#D62839] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="hosp-type" className="block text-xs font-semibold text-[#14213D]">
                Hospital Type *
              </label>
              <select
                id="hosp-type"
                required
                value={hospitalType}
                onChange={(e) => setHospitalType(e.target.value as HospitalType)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-[#14213D] focus:border-[#D62839] focus:outline-none"
              >
                {HOSPITAL_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Section 2: Address & Geography */}
        <div className="border-t border-slate-200 pt-6">
          <h2 className="font-display text-base font-bold text-[#14213D]">02. Location &amp; Address</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Used to route regional emergency blood alerts and coordinate nearby district support.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="hosp-address" className="block text-xs font-semibold text-[#14213D]">
                Street Address *
              </label>
              <input
                id="hosp-address"
                type="text"
                required
                minLength={5}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Building, road, ward, and landmark"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-[#14213D] focus:border-[#D62839] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="hosp-city" className="block text-xs font-semibold text-[#14213D]">
                City / Town *
              </label>
              <input
                id="hosp-city"
                type="text"
                required
                minLength={2}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Mandya"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-[#14213D] focus:border-[#D62839] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="hosp-state" className="block text-xs font-semibold text-[#14213D]">
                State *
              </label>
              <select
                id="hosp-state"
                required
                value={stateName}
                onChange={(e) => {
                  const next = e.target.value;
                  setStateName(next);
                  setDistrict(INDIA_LOCATIONS.find((s) => s.name === next)?.districts[0]?.name || '');
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-[#14213D] focus:border-[#D62839] focus:outline-none"
              >
                {INDIA_LOCATIONS.map((s) => (
                  <option key={s.name} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="hosp-district" className="block text-xs font-semibold text-[#14213D]">
                District *
              </label>
              {districtsForState.length > 0 ? (
                <select
                  id="hosp-district"
                  required
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-[#14213D] focus:border-[#D62839] focus:outline-none"
                >
                  {districtsForState.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="hosp-district"
                  type="text"
                  required
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="District name"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-[#14213D] focus:border-[#D62839] focus:outline-none"
                />
              )}
            </div>

            <div>
              <label htmlFor="hosp-pin" className="block text-xs font-semibold text-[#14213D]">
                PIN Code (6 digits) *
              </label>
              <input
                id="hosp-pin"
                type="text"
                required
                inputMode="numeric"
                pattern="[1-9][0-9]{5}"
                maxLength={6}
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                placeholder="571401"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-mono text-sm tabular-nums text-[#14213D] focus:border-[#D62839] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Official Contact & Authorized Representative */}
        <div className="border-t border-slate-200 pt-6">
          <h2 className="font-display text-base font-bold text-[#14213D]">
            03. Official Contact &amp; Authorized Representative
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Used strictly for Super Administrator verification and authorized institutional coordination.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="hosp-email" className="block text-xs font-semibold text-[#14213D]">
                Official Email *
              </label>
              <input
                id="hosp-email"
                type="email"
                required
                value={officialEmail}
                onChange={(e) => setOfficialEmail(e.target.value)}
                placeholder="bloodbank@hospital.org"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-[#14213D] focus:border-[#D62839] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="hosp-contact" className="block text-xs font-semibold text-[#14213D]">
                Contact Number (10-digit Mobile or STD Landline) *
              </label>
              <input
                id="hosp-contact"
                type="tel"
                required
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
                placeholder="9876543210 or 08232220100"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-mono text-sm tabular-nums text-[#14213D] focus:border-[#D62839] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="hosp-rep-name" className="block text-xs font-semibold text-[#14213D]">
                Authorized Representative Name *
              </label>
              <input
                id="hosp-rep-name"
                type="text"
                required
                minLength={2}
                value={repName}
                onChange={(e) => setRepName(e.target.value)}
                placeholder="Dr. Kavitha Rao"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-[#14213D] focus:border-[#D62839] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="hosp-rep-desig" className="block text-xs font-semibold text-[#14213D]">
                Representative Designation *
              </label>
              <input
                id="hosp-rep-desig"
                type="text"
                required
                minLength={2}
                value={repDesignation}
                onChange={(e) => setRepDesignation(e.target.value)}
                placeholder="e.g. Medical Superintendent / Blood Bank Officer"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-[#14213D] focus:border-[#D62839] focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6">
          <p className="text-xs text-slate-500">
            Initial status upon submission: <strong className="font-mono text-[#14213D]">pending</strong>
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('hospital-portal')}
              className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold text-[#14213D] hover:bg-slate-50 whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !supabaseConfigured || !user}
              className="min-h-[44px] rounded-xl bg-[#D62839] px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#B51D2D] disabled:opacity-50 whitespace-nowrap"
            >
              {submitting ? 'Submitting Registration...' : 'Submit Hospital Registration'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
