import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, LocateFixed, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getDistrictCoordinates, INDIA_LOCATIONS } from '../data/locations';
import { ALL_BLOOD_GROUPS, type OwnDonorProfile } from '../types/lifelink';

export function BecomeDonorPage() {
  const { user, profile, apiFetch, refreshProfile, notify, navigate, language } = useApp();

  const [existingDonor, setExistingDonor] = useState<OwnDonorProfile | null>(null);
  const [loadingExisting, setLoadingExisting] = useState<boolean>(false);

  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('25');
  const [gender, setGender] = useState('');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [stateName, setStateName] = useState('Karnataka');
  const [district, setDistrict] = useState('Mandya');
  const [villageCity, setVillageCity] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [whatsappConsent, setWhatsappConsent] = useState(false);
  const [phoneShareConsent, setPhoneShareConsent] = useState(false);
  const [dataConsent, setDataConsent] = useState(false);
  const [lastDonatedAt, setLastDonatedAt] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [locating, setLocating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const districtsForState = useMemo(() => {
    return INDIA_LOCATIONS.find((s) => s.name === stateName)?.districts || [];
  }, [stateName]);

  useEffect(() => {
    if (!user) return;
    setEmail((prev) => prev || user.email || '');
    if (profile) {
      setFullName((prev) => prev || profile.full_name || '');
      setMobileNumber((prev) => prev || profile.phone || '');
    }

    let mounted = true;
    async function loadExisting() {
      setLoadingExisting(true);
      try {
        const res = await apiFetch('/api/donors/me');
        const raw = await res.text();
        let data: { donor?: OwnDonorProfile; error?: string } = {};
        try {
          data = raw ? (JSON.parse(raw) as { donor?: OwnDonorProfile; error?: string }) : {};
        } catch {
          data = {};
        }
        if (mounted && res.ok && data.donor) {
          const d = data.donor;
          setExistingDonor(d);
          setFullName(d.full_name);
          setAge(String(d.age));
          setGender(d.gender || '');
          setBloodGroup(d.blood_group);
          setMobileNumber(d.mobile_number);
          setEmail(d.email);
          setStateName(d.state);
          setDistrict(d.district);
          setVillageCity(d.village_city);
          setIsAvailable(d.is_available);
          setWhatsappConsent(d.whatsapp_consent);
          setPhoneShareConsent(d.phone_share_consent);
          setDataConsent(d.data_consent);
          setLastDonatedAt(d.last_donated_at || '');
          if (d.latitude != null && d.longitude != null) {
            setCoords({ lat: d.latitude, lng: d.longitude });
          }
        } else if (mounted && !res.ok && data.error) {
          setFormError(data.error);
        }
      } catch {
        // Non-blocking on initial profile check
      } finally {
        if (mounted) setLoadingExisting(false);
      }
    }
    void loadExisting();
    return () => {
      mounted = false;
    };
  }, [apiFetch, profile, user]);

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      notify('error', 'Location services are not supported by your browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: Number(pos.coords.latitude.toFixed(5)), lng: Number(pos.coords.longitude.toFixed(5)) });
        setLocating(false);
        notify('success', 'Approximate area coordinates captured.');
      },
      () => {
        setLocating(false);
        notify('error', 'Unable to access browser location. District coordinates will be used instead.');
      },
      { timeout: 8000 }
    );
  };

  const parseResponseSafely = async (res: Response) => {
    const rawText = await res.text();
    if (!rawText) {
      return { error: `Server returned empty response (HTTP ${res.status}).` } as Record<string, any>;
    }
    try {
      return JSON.parse(rawText) as Record<string, any>;
    } catch {
      return {
        error: `Unexpected server response (HTTP ${res.status} ${res.statusText || ''}). Please verify the backend server is running.`,
      } as Record<string, any>;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!user) {
      notify('info', 'Please sign in or create an account to register as a blood donor.');
      navigate('auth');
      return;
    }

    const cleanMobile = mobileNumber.replace(/[\s-]/g, '');
    if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
      const msg = 'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.';
      setFormError(msg);
      notify('error', msg);
      return;
    }
    const numericAge = Number(age);
    if (!Number.isInteger(numericAge) || numericAge < 18 || numericAge > 65) {
      const msg = 'Eligible donor age must be between 18 and 65 years.';
      setFormError(msg);
      notify('error', msg);
      return;
    }
    if (!dataConsent) {
      const msg = 'Please confirm consent to data usage and contact rules before registering.';
      setFormError(msg);
      notify('error', msg);
      return;
    }

    const fallbackCoords = coords || getDistrictCoordinates(stateName, district);

    setSubmitting(true);
    try {
      if (existingDonor) {
        const res = await apiFetch('/api/donors/me', {
          method: 'PATCH',
          body: JSON.stringify({
            mobile_number: cleanMobile,
            state: stateName,
            district,
            village_city: villageCity,
            is_available: isAvailable,
            whatsapp_consent: whatsappConsent,
            phone_share_consent: phoneShareConsent,
            last_donated_at: lastDonatedAt || null,
            latitude: fallbackCoords?.lat ?? null,
            longitude: fallbackCoords?.lng ?? null,
          }),
        });
        const data = await parseResponseSafely(res);
        if (!res.ok) {
          const detailSuffix = data.code ? ` [Code: ${data.code}]` : '';
          const msg = `${data.error || 'Could not update donor profile.'}${detailSuffix}`;
          setFormError(msg);
          notify('error', msg);
        } else {
          setExistingDonor(data.donor);
          notify('success', data.message || 'Donor profile updated successfully.');
        }
      } else {
        const res = await apiFetch('/api/donors/register', {
          method: 'POST',
          body: JSON.stringify({
            full_name: fullName,
            age: numericAge,
            gender: gender || null,
            blood_group: bloodGroup,
            mobile_number: cleanMobile,
            email,
            state: stateName,
            district,
            village_city: villageCity,
            is_available: isAvailable,
            whatsapp_consent: whatsappConsent,
            phone_share_consent: phoneShareConsent,
            data_consent: dataConsent,
            last_donated_at: lastDonatedAt || null,
            latitude: fallbackCoords?.lat ?? null,
            longitude: fallbackCoords?.lng ?? null,
          }),
        });
        const data = await parseResponseSafely(res);
        if (!res.ok) {
          const detailSuffix = data.code ? ` [Code: ${data.code}]` : '';
          const msg = `${data.error || 'Donor registration failed.'}${detailSuffix}`;
          setFormError(msg);
          notify('error', msg);
        } else {
          setExistingDonor(data.donor);
          await refreshProfile();
          notify('success', data.message || 'Donor registration submitted!');
        }
      }
    } catch (err) {
      const reason =
        err instanceof Error && err.message
          ? `Unable to reach the donor registration service (${err.message}).`
          : 'Unable to reach the donor registration service. Please check your connection and try again.';
      setFormError(reason);
      notify('error', reason);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleAvailabilityQuick = async () => {
    if (!existingDonor) return;
    setSubmitting(true);
    try {
      const nextStatus = !existingDonor.is_available;
      const res = await apiFetch('/api/donors/me', {
        method: 'PATCH',
        body: JSON.stringify({ is_available: nextStatus }),
      });
      const data = await parseResponseSafely(res);
      if (res.ok && data.donor) {
        setExistingDonor(data.donor);
        setIsAvailable(data.donor.is_available);
        notify('success', nextStatus ? 'You are now marked as available.' : 'Your donor availability is now paused.');
      } else {
        const msg = data.error || 'Unable to update availability.';
        setFormError(msg);
        notify('error', msg);
      }
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Unable to update availability.';
      setFormError(reason);
      notify('error', reason);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-semibold text-[#D62839]">Volunteer Donor Registry</p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#14213D]">
          {language === 'kn' ? 'ರಕ್ತದಾನಿಯಾಗಿ ನೋಂದಾಯಿಸಿ' : 'Blood Donor Registration'}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {language === 'kn'
            ? 'ನಿಮ್ಮ ಗ್ರಾಮ ಪಂಚಾಯಿತಿ ಮತ್ತು ತಾಲೂಕಿನ ಜನರಿಗೆ ಸಹಾಯ ಮಾಡಲು ಸ್ವಯಂಪ್ರೇರಿತ ದಾನಿಯಾಗಿ ನೋಂದಾಯಿಸಿ.'
            : 'Register voluntarily to support families in your village, Gram Panchayat, and district. Your phone number stays private unless you approve a request.'}
        </p>
      </div>

      {!user && (
        <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#FAD4D8] bg-[#FFF0F1] p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-base font-bold text-[#14213D]">Sign In Required to Register</h2>
            <p className="mt-1 text-sm text-slate-700">
              Create a LifeLink account or sign in so you can manage your availability, review contact requests, and prevent duplicate profiles.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('auth')}
            className="min-h-[44px] rounded-xl bg-[#D62839] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#B51D2D] whitespace-nowrap shrink-0"
          >
            Sign In / Register
          </button>
        </div>
      )}

      {existingDonor && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-[#14213D]">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                <span>Donor Profile Active in System</span>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Verification Status:{' '}
                <span className="font-semibold capitalize text-[#14213D]">{existingDonor.verification_status}</span>
                {' · '}
                Availability:{' '}
                <span className={`font-semibold ${existingDonor.is_available ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {existingDonor.is_available ? 'Available for Requests' : 'Paused / Unavailable'}
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={toggleAvailabilityQuick}
              disabled={submitting}
              className={`min-h-[42px] rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                existingDonor.is_available
                  ? 'border border-slate-300 bg-white text-[#14213D] hover:bg-slate-50'
                  : 'bg-emerald-700 text-white hover:bg-emerald-800'
              }`}
            >
              {existingDonor.is_available ? 'Deactivate Availability' : 'Reactivate Availability'}
            </button>
          </div>
        </div>
      )}

      {formError && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-[#FAD4D8] bg-[#FFF0F1] p-4 text-xs leading-relaxed text-[#8E1824]"
        >
          <p className="font-bold">Donor Registration Notice</p>
          <p className="mt-1">{formError}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
        {loadingExisting ? (
          <div className="py-10 text-center text-sm text-slate-500">Loading your donor profile...</div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="donor-fullname" className="block text-xs font-semibold text-[#14213D]">
                  Full Name *
                </label>
                <input
                  id="donor-fullname"
                  type="text"
                  required
                  disabled={Boolean(existingDonor)}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter full name"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-[#14213D] disabled:bg-slate-100 focus:border-[#D62839] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="donor-age" className="block text-xs font-semibold text-[#14213D]">
                    Age (18–65) *
                  </label>
                  <input
                    id="donor-age"
                    type="number"
                    min={18}
                    max={65}
                    required
                    disabled={Boolean(existingDonor)}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-[#14213D] disabled:bg-slate-100 focus:border-[#D62839] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="donor-gender" className="block text-xs font-semibold text-[#14213D]">
                    Gender (Optional)
                  </label>
                  <select
                    id="donor-gender"
                    disabled={Boolean(existingDonor)}
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-[#14213D] disabled:bg-slate-100 focus:border-[#D62839] focus:outline-none"
                  >
                    <option value="">Prefer not to say</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="donor-blood" className="block text-xs font-semibold text-[#14213D]">
                  Blood Group *
                </label>
                <select
                  id="donor-blood"
                  required
                  disabled={Boolean(existingDonor)}
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-[#14213D] disabled:bg-slate-100 focus:border-[#D62839] focus:outline-none"
                >
                  {ALL_BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="donor-mobile" className="block text-xs font-semibold text-[#14213D]">
                  Indian Mobile Number (10 digits) *
                </label>
                <input
                  id="donor-mobile"
                  type="tel"
                  required
                  pattern="[6-9][0-9]{9}"
                  placeholder="9876543210"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-[#14213D] focus:border-[#D62839] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="donor-email" className="block text-xs font-semibold text-[#14213D]">
                  Email Address *
                </label>
                <input
                  id="donor-email"
                  type="email"
                  required
                  disabled={Boolean(existingDonor)}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-[#14213D] disabled:bg-slate-100 focus:border-[#D62839] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="donor-last-donated" className="block text-xs font-semibold text-[#14213D]">
                  Last Donation Date (Optional)
                </label>
                <input
                  id="donor-last-donated"
                  type="date"
                  value={lastDonatedAt}
                  onChange={(e) => setLastDonatedAt(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-[#14213D] focus:border-[#D62839] focus:outline-none"
                />
              </div>
            </div>

            <div className="border-t border-slate-200 pt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-[#14213D]">Village &amp; District Location</h2>
                <button
                  type="button"
                  onClick={handleUseLocation}
                  disabled={locating}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-1.5 text-xs font-semibold text-[#14213D] hover:bg-slate-50"
                >
                  <LocateFixed className="h-3.5 w-3.5 text-[#D62839]" />
                  <span>{locating ? 'Capturing...' : coords ? 'Coordinates Captured' : 'Capture Approximate Area'}</span>
                </button>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="donor-state" className="block text-xs font-semibold text-[#14213D]">
                    State *
                  </label>
                  <select
                    id="donor-state"
                    required
                    value={stateName}
                    onChange={(e) => {
                      const nextState = e.target.value;
                      setStateName(nextState);
                      const firstDist = INDIA_LOCATIONS.find((s) => s.name === nextState)?.districts[0]?.name || '';
                      setDistrict(firstDist);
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
                  <label htmlFor="donor-district" className="block text-xs font-semibold text-[#14213D]">
                    District *
                  </label>
                  <select
                    id="donor-district"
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
                </div>

                <div>
                  <label htmlFor="donor-village" className="block text-xs font-semibold text-[#14213D]">
                    Village / Gram Panchayat / City *
                  </label>
                  <input
                    id="donor-village"
                    type="text"
                    required
                    value={villageCity}
                    onChange={(e) => setVillageCity(e.target.value)}
                    placeholder="e.g. Maddur"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-[#14213D] focus:border-[#D62839] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3 border-t border-slate-200 pt-6">
              <h2 className="font-display text-base font-bold text-[#14213D]">Availability &amp; Privacy Consent</h2>

              <label className="flex items-start gap-3 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={isAvailable}
                  onChange={(e) => setIsAvailable(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-[#D62839] focus:ring-[#D62839]"
                />
                <span>I am currently available to receive voluntary blood donation requests in my district.</span>
              </label>

              <label className="flex items-start gap-3 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={whatsappConsent}
                  onChange={(e) => setWhatsappConsent(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-[#D62839] focus:ring-[#D62839]"
                />
                <span>
                  Allow WhatsApp contact link generation ONLY after I explicitly approve a specific contact request.
                </span>
              </label>

              <label className="flex items-start gap-3 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={phoneShareConsent}
                  onChange={(e) => setPhoneShareConsent(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-[#D62839] focus:ring-[#D62839]"
                />
                <span>
                  Allow sharing my phone number ONLY with requesters whose contact request I explicitly approve.
                </span>
              </label>

              <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-[#F7F8FA] p-4 text-sm text-[#14213D]">
                <input
                  type="checkbox"
                  required
                  checked={dataConsent}
                  onChange={(e) => setDataConsent(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-[#D62839] focus:ring-[#D62839]"
                />
                <span>
                  <strong>Mandatory Consent:</strong> I voluntarily consent to storing my donor profile on LifeLink,
                  understand my profile requires administrator verification before public listing, and confirm all final
                  medical screening and blood donation will occur only at a licensed blood bank.
                </span>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <ShieldCheck className="h-4 w-4 text-[#14213D]" />
                <span>Private phone numbers are never shown publicly.</span>
              </div>

              <button
                type="submit"
                disabled={submitting || !user}
                className="min-h-[44px] rounded-xl bg-[#D62839] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B51D2D] disabled:opacity-50"
              >
                {submitting
                  ? 'Saving...'
                  : existingDonor
                    ? 'Update Donor Profile'
                    : 'Submit Donor Registration'}
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
