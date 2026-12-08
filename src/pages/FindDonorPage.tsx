import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, Flag, MapPin, MessageSquare, Search, ShieldAlert, X } from 'lucide-react';
import { DonorMap, type MapMarkerItem } from '../components/DonorMap';
import { useApp } from '../context/AppContext';
import { INDIA_LOCATIONS } from '../data/locations';
import { getSupabaseClient } from '../lib/supabaseClient';
import { ALL_BLOOD_GROUPS, type BloodGroup, type PublicDonorCard } from '../types/lifelink';

interface FindDonorPageProps {
  initialBloodGroup?: BloodGroup | '';
}

export function FindDonorPage({ initialBloodGroup = '' }: FindDonorPageProps) {
  const { user, profile, apiFetch, notify, navigate, supabaseConfigured, language } = useApp();

  const [bloodGroup, setBloodGroup] = useState<string>(initialBloodGroup);
  const [stateFilter, setStateFilter] = useState<string>('Karnataka');
  const [districtFilter, setDistrictFilter] = useState<string>('');
  const [villageFilter, setVillageFilter] = useState<string>('');
  const [availability, setAvailability] = useState<'available' | 'all'>('available');

  const [donors, setDonors] = useState<PublicDonorCard[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [searchedOnce, setSearchedOnce] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Contact Request Modal
  const [contactTarget, setContactTarget] = useState<PublicDonorCard | null>(null);
  const [reqName, setReqName] = useState('');
  const [reqPhone, setReqPhone] = useState('');
  const [reqMessage, setReqMessage] = useState('');
  const [sendingContact, setSendingContact] = useState(false);

  // Report Modal
  const [reportTarget, setReportTarget] = useState<PublicDonorCard | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [sendingReport, setSendingReport] = useState(false);

  useEffect(() => {
    if (initialBloodGroup) {
      setBloodGroup(initialBloodGroup);
    }
  }, [initialBloodGroup]);

  useEffect(() => {
    if (profile) {
      setReqName((prev) => prev || profile.full_name || '');
      setReqPhone((prev) => prev || profile.phone || '');
    }
  }, [profile]);

  const districtsForState = useMemo(() => {
    const found = INDIA_LOCATIONS.find((s) => s.name === stateFilter);
    return found ? found.districts : [];
  }, [stateFilter]);

  const activeAbortRef = useRef<AbortController | null>(null);

  const runSearch = useCallback(async () => {
    activeAbortRef.current?.abort();
    const controller = new AbortController();
    activeAbortRef.current = controller;

    setLoading(true);
    setErrorMsg('');
    try {
      const params = new URLSearchParams();
      if (bloodGroup) params.set('blood_group', bloodGroup);
      if (stateFilter) params.set('state', stateFilter);
      if (districtFilter) params.set('district', districtFilter);
      if (villageFilter.trim()) params.set('village_city', villageFilter.trim());
      params.set('availability', availability);

      const res = await fetch(`/api/donors/search?${params.toString()}`, {
        signal: controller.signal,
      });

      const rawText = await res.text();
      let data: Record<string, any> | null = null;
      if (rawText) {
        try {
          data = JSON.parse(rawText) as Record<string, any>;
        } catch {
          data = null;
        }
      }

      if (res.ok && data) {
        const list = Array.isArray(data.donors) ? (data.donors as PublicDonorCard[]) : [];
        setDonors(list.filter((d) => d.verification_status === 'approved'));
        return;
      }

      // If API endpoint returned non-JSON or 404 (e.g. static deployment), try anon search_public_donors RPC directly
      if (!data || res.status === 404) {
        const client = await getSupabaseClient();
        if (client) {
          const rpcRes = await client.rpc('search_public_donors', {
            p_blood_group: bloodGroup || null,
            p_state: stateFilter || null,
            p_district: districtFilter || null,
            p_village_city: villageFilter.trim() || null,
            p_availability: availability,
          });
          if (!rpcRes.error) {
            const safeList = ((rpcRes.data || []) as PublicDonorCard[])
              .filter((d) => d.verification_status === 'approved')
              .map((d) => ({ ...d, latitude: null, longitude: null }));
            setDonors(safeList);
            return;
          }
          const rpcCode = rpcRes.error.code ? ` [Code: ${rpcRes.error.code}]` : '';
          setErrorMsg(`${rpcRes.error.message}${rpcCode}`);
          setDonors([]);
          return;
        }
      }

      const codeSuffix = data?.code ? ` [Code: ${data.code}]` : '';
      setErrorMsg(
        data?.error
          ? `${data.error}${codeSuffix}`
          : `Unable to search donors right now (HTTP ${res.status} ${res.statusText || ''}).`
      );
      setDonors([]);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      const reason =
        err instanceof Error && err.message
          ? `Unable to reach the donor search service (${err.message}).`
          : 'Unable to reach the donor search service. Please check your connection and try again.';
      setErrorMsg(reason);
      setDonors([]);
    } finally {
      if (activeAbortRef.current === controller) {
        setLoading(false);
        setSearchedOnce(true);
      }
    }
  }, [availability, bloodGroup, districtFilter, stateFilter, villageFilter]);

  useEffect(() => {
    if (supabaseConfigured) {
      void runSearch();
    } else {
      setSearchedOnce(true);
    }
    return () => {
      activeAbortRef.current?.abort();
    };
  }, [supabaseConfigured, runSearch]);

  const mapMarkers: MapMarkerItem[] = useMemo(
    () =>
      donors.map((d) => ({
        id: d.id,
        label: d.display_name,
        sublabel: `${d.village_city}, ${d.district}`,
        bloodGroup: d.blood_group,
        state: d.state,
        district: d.district,
        latitude: d.latitude,
        longitude: d.longitude,
      })),
    [donors]
  );

  const handleSubmitContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactTarget) return;
    if (!user) {
      notify('info', 'Please sign in first to send a privacy-protected contact request.');
      navigate('auth');
      return;
    }

    setSendingContact(true);
    try {
      const res = await apiFetch('/api/contact-requests', {
        method: 'POST',
        body: JSON.stringify({
          request_type: 'donor_contact',
          donor_id: contactTarget.id,
          requester_name: reqName,
          requester_phone: reqPhone,
          message: reqMessage,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify('error', data.error || 'Could not send contact request.');
      } else {
        notify('success', data.message || 'Contact request sent to donor.');
        setContactTarget(null);
        setReqMessage('');
      }
    } catch {
      notify('error', 'Failed to send contact request.');
    } finally {
      setSendingContact(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget) return;
    if (!user) {
      notify('info', 'Please sign in to report a profile.');
      navigate('auth');
      return;
    }

    setSendingReport(true);
    try {
      const res = await apiFetch('/api/report', {
        method: 'POST',
        body: JSON.stringify({
          target_type: 'donor',
          target_id: reportTarget.id,
          reason: reportReason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify('error', data.error || 'Could not submit report.');
      } else {
        notify('success', data.message || 'Report submitted for administrator review.');
        setReportTarget(null);
        setReportReason('');
      }
    } catch {
      notify('error', 'Failed to submit report.');
    } finally {
      setSendingReport(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-semibold text-[#D62839]">Verified Donor Directory</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#14213D]">
            {language === 'kn' ? 'ರಕ್ತದಾನಿಯನ್ನು ಹುಡುಕಿ' : 'Find a Blood Donor'}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            {language === 'kn'
              ? 'ನಿಮ್ಮ ಜಿಲ್ಲೆ, ತಾಲೂಕು ಅಥವಾ ಗ್ರಾಮದ ಹತ್ತಿರ ಲಭ್ಯವಿರುವ ಪರಿಶೀಲಿತ ದಾನಿಗಳನ್ನು ಹುಡುಕಿ.'
              : 'Search approved volunteer blood donors by blood group, state, district, and village or town.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('emergency')}
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#D62839] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#B51D2D] whitespace-nowrap shrink-0"
        >
          {language === 'kn' ? 'ತುರ್ತು ವಿನಂತಿ ಸಲ್ಲಿಸಿ' : 'Post Emergency Blood Request'}
        </button>
      </div>

      {/* Mandatory Medical Compatibility Disclaimer */}
      <div className="mt-6 flex items-start gap-3 rounded-xl border border-[#FAD4D8] bg-[#FFF0F1] p-4 text-xs leading-relaxed text-[#14213D]">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#D62839]" />
        <p>
          <strong>Preliminary Search Filter Notice:</strong> Blood group and location filters help locate potential
          community volunteers only. They are not a medical compatibility decision. Final blood typing,
          cross-matching, and donor eligibility must always be verified by qualified medical professionals at a
          licensed blood bank. Private donor phone numbers are never shown without explicit donor approval.
        </p>
      </div>

      {/* Filter Panel */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runSearch();
        }}
        className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label htmlFor="filter-blood" className="block text-xs font-semibold text-[#14213D]">
              Blood Group
            </label>
            <select
              id="filter-blood"
              value={bloodGroup}
              onChange={(e) => setBloodGroup(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-[#14213D] focus:border-[#D62839] focus:outline-none"
            >
              <option value="">All Blood Groups</option>
              {ALL_BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-state" className="block text-xs font-semibold text-[#14213D]">
              State
            </label>
            <select
              id="filter-state"
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setDistrictFilter('');
              }}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-[#14213D] focus:border-[#D62839] focus:outline-none"
            >
              <option value="">All States</option>
              {INDIA_LOCATIONS.map((s) => (
                <option key={s.name} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-district" className="block text-xs font-semibold text-[#14213D]">
              District
            </label>
            <select
              id="filter-district"
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-[#14213D] focus:border-[#D62839] focus:outline-none"
            >
              <option value="">All Districts</option>
              {districtsForState.map((d) => (
                <option key={d.name} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-village" className="block text-xs font-semibold text-[#14213D]">
              Village / Taluk / City
            </label>
            <input
              id="filter-village"
              type="text"
              value={villageFilter}
              onChange={(e) => setVillageFilter(e.target.value)}
              placeholder="e.g. Maddur"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-[#14213D] focus:border-[#D62839] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="filter-availability" className="block text-xs font-semibold text-[#14213D]">
              Availability
            </label>
            <select
              id="filter-availability"
              value={availability}
              onChange={(e) => setAvailability(e.target.value as 'available' | 'all')}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-[#14213D] focus:border-[#D62839] focus:outline-none"
            >
              <option value="available">Available Now</option>
              <option value="all">All Approved Donors</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#14213D] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1F325C] disabled:opacity-60"
            >
              <Search className="h-4 w-4" />
              <span>{loading ? 'Searching...' : 'Search'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Map + Results */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <DonorMap
            items={mapMarkers}
            focusState={stateFilter}
            focusDistrict={districtFilter}
            emptyCaption="No approved donors in current filter"
          />
        </div>

        <div className="lg:col-span-7">
          {errorMsg && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-[#FAD4D8] bg-[#FFF0F1] p-4 text-sm text-[#8E1824]"
            >
              <p className="font-semibold">Unable to Load Donor Search Results</p>
              <p className="mt-1 text-xs leading-relaxed">{errorMsg}</p>
              <button
                type="button"
                onClick={() => void runSearch()}
                className="mt-3 min-h-[38px] rounded-lg bg-[#D62839] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#B51D2D]"
              >
                Retry Search
              </button>
            </div>
          )}

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white p-5" />
              ))}
            </div>
          ) : donors.length > 0 ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <span className="font-mono tabular-nums font-semibold text-[#14213D]">
                  {donors.length} approved {donors.length === 1 ? 'donor' : 'donors'} found
                </span>
                <span>Phone numbers hidden until donor consent</span>
              </div>

              {donors.map((donor) => (
                <div
                  key={donor.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#FAD4D8] bg-[#FFF0F1] font-mono text-base font-bold text-[#D62839]">
                      {donor.blood_group}
                    </div>
                    <div>
                      <h3 className="font-display text-base font-bold text-[#14213D]">{donor.display_name}</h3>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-slate-400" />
                          {donor.village_city}, {donor.district}, {donor.state}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={donor.is_available ? 'font-semibold text-emerald-700' : 'text-slate-500'}>
                          {donor.is_available ? 'Available' : 'Temporarily Unavailable'}
                        </span>
                        {donor.whatsapp_consent && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>WhatsApp enabled on approval</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setContactTarget(donor)}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#14213D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1F325C] whitespace-nowrap"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span>Request Contact</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setReportTarget(donor)}
                      title="Report suspicious account"
                      aria-label={`Report ${donor.display_name}`}
                      className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition-colors hover:bg-[#FFF0F1] hover:text-[#D62839]"
                    >
                      <Flag className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : errorMsg ? null : searchedOnce ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8">
              <h3 className="font-display text-lg font-bold text-[#14213D]">
                No Matching Registered Donors Found
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {!supabaseConfigured
                  ? 'Connect your Supabase project credentials to enable live database donor searches.'
                  : 'No approved volunteer donors currently match your selected filters in this area.'}
              </p>

              <div className="mt-5 rounded-xl border border-slate-200 bg-[#F7F8FA] p-4 text-sm text-slate-700">
                <p className="font-semibold text-[#14213D]">Recommended Next Steps</p>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-slate-600">
                  <li>
                    Check verified blood stock and nearest licensed blood banks on the Government of India{' '}
                    <a
                      href="https://eraktkosh.mohfw.gov.in/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#D62839] underline"
                    >
                      <span>e-RaktKosh Portal</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    .
                  </li>
                  <li>Contact your nearest District Government Hospital or Primary Health Centre directly.</li>
                  <li>Broaden your search by clearing the village or blood group filter, or post an Emergency Blood Request.</li>
                </ul>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setDistrictFilter('');
                    setVillageFilter('');
                    setBloodGroup('');
                  }}
                  className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-[#14213D] hover:bg-slate-50"
                >
                  Clear Filters
                </button>
                <button
                  type="button"
                  onClick={() => navigate('emergency')}
                  className="min-h-[44px] rounded-xl bg-[#D62839] px-5 py-2 text-xs font-semibold text-white hover:bg-[#B51D2D]"
                >
                  Post Emergency Blood Request
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Contact Request Modal */}
      {contactTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14213D]/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#14213D]">
                  Request Contact · {contactTarget.display_name}
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  {contactTarget.blood_group} · {contactTarget.village_city}, {contactTarget.district}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setContactTarget(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitContact} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#14213D]">Your Name</label>
                <input
                  type="text"
                  required
                  value={reqName}
                  onChange={(e) => setReqName(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#D62839] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#14213D]">
                  Your 10-Digit Mobile Number
                </label>
                <input
                  type="tel"
                  required
                  pattern="[6-9][0-9]{9}"
                  placeholder="9876543210"
                  value={reqPhone}
                  onChange={(e) => setReqPhone(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#D62839] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#14213D]">
                  Hospital &amp; Support Details
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Mention hospital name, district, and urgency. The donor will see this before deciding to share contact details."
                  value={reqMessage}
                  onChange={(e) => setReqMessage(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#D62839] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setContactTarget(null)}
                  className="min-h-[40px] rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-[#14213D] hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingContact}
                  className="min-h-[40px] rounded-lg bg-[#D62839] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B51D2D] disabled:opacity-60"
                >
                  {sendingContact ? 'Sending...' : 'Send Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {reportTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14213D]/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#14213D]">Report Suspicious Profile</h2>
                <p className="mt-1 text-xs text-slate-600">
                  Flag {reportTarget.display_name} for administrator verification review.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitReport} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#14213D]">Reason</label>
                <textarea
                  required
                  rows={3}
                  minLength={5}
                  placeholder="Describe why this profile appears inaccurate or suspicious."
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#D62839] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setReportTarget(null)}
                  className="min-h-[40px] rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-[#14213D]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingReport}
                  className="min-h-[40px] rounded-lg bg-[#14213D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1F325C]"
                >
                  {sendingReport ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
