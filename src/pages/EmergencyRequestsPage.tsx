import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Calendar, CheckCircle2, HeartHandshake, Hospital, Plus, X } from 'lucide-react';
import { DonorMap, type MapMarkerItem } from '../components/DonorMap';
import { useApp } from '../context/AppContext';
import { INDIA_LOCATIONS } from '../data/locations';
import { getSupabaseClient } from '../lib/supabaseClient';
import { ALL_BLOOD_GROUPS, type BloodRequestRecord } from '../types/lifelink';

async function parseResponseSafely(res: Response): Promise<{ data: Record<string, any> | null; rawText: string }> {
  const rawText = await res.text();
  if (!rawText) return { data: null, rawText: '' };
  try {
    return { data: JSON.parse(rawText) as Record<string, any>, rawText };
  } catch {
    return { data: null, rawText };
  }
}

export function EmergencyRequestsPage() {
  const { user, profile, apiFetch, notify, navigate, supabaseConfigured, language } = useApp();

  const [tab, setTab] = useState<'list' | 'create'>('list');
  const [statusFilter, setStatusFilter] = useState<string>('active');
  const [bloodFilter, setBloodFilter] = useState<string>('');
  const [requests, setRequests] = useState<BloodRequestRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string>('');

  // Create Form State
  const [patientName, setPatientName] = useState('');
  const [requiredBloodGroup, setRequiredBloodGroup] = useState('O+');
  const [unitsRequested, setUnitsRequested] = useState('1');
  const [hospitalName, setHospitalName] = useState('');
  const [hospitalLocation, setHospitalLocation] = useState('');
  const [stateName, setStateName] = useState('Karnataka');
  const [district, setDistrict] = useState('Mandya');
  const [villageCity, setVillageCity] = useState('');
  const [requiredDate, setRequiredDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [emergencyPriority, setEmergencyPriority] = useState<'critical' | 'urgent' | 'normal'>('urgent');
  const [contactPersonName, setContactPersonName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [additionalInfo, setAdditionalInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Donor Respond Modal
  const [respondTarget, setRespondTarget] = useState<BloodRequestRecord | null>(null);
  const [respondMessage, setRespondMessage] = useState('');
  const [respondConsent, setRespondConsent] = useState(false);
  const [sendingResponse, setSendingResponse] = useState(false);

  useEffect(() => {
    if (profile) {
      setContactPersonName((prev) => prev || profile.full_name || '');
      setContactNumber((prev) => prev || profile.phone || '');
    }
  }, [profile]);

  const districtsForState = useMemo(() => {
    return INDIA_LOCATIONS.find((s) => s.name === stateName)?.districts || [];
  }, [stateName]);

  const activeAbortRef = useRef<AbortController | null>(null);

  const loadRequests = useCallback(async () => {
    if (!supabaseConfigured) return;
    activeAbortRef.current?.abort();
    const controller = new AbortController();
    activeAbortRef.current = controller;

    setLoading(true);
    setLoadError('');
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (bloodFilter) params.set('blood_group', bloodFilter);

      const res = await apiFetch(`/api/requests?${params.toString()}`, {
        signal: controller.signal,
      });
      const { data } = await parseResponseSafely(res);

      if (res.ok && data) {
        setRequests(Array.isArray(data.requests) ? (data.requests as BloodRequestRecord[]) : []);
        return;
      }

      if (!data || res.status === 404) {
        const client = await getSupabaseClient();
        if (client) {
          if (!user) {
            const rpcRes = await client.rpc('get_public_blood_requests', {
              p_status: statusFilter || null,
              p_blood_group: bloodFilter || null,
              p_district: null,
            });
            if (!rpcRes.error) {
              setRequests((rpcRes.data || []) as BloodRequestRecord[]);
              return;
            }
            const rpcCode = rpcRes.error.code ? ` [Code: ${rpcRes.error.code}]` : '';
            setRequests([]);
            setLoadError(`${rpcRes.error.message}${rpcCode}`);
            return;
          }

          let query = client.from('blood_requests').select('*');
          if (statusFilter) {
            query = query.eq('status', statusFilter);
          } else {
            query = query.in('status', ['active', 'fulfilled', 'expired']);
          }
          if (bloodFilter) {
            query = query.eq('required_blood_group', bloodFilter);
          }
          const tableRes = await query.order('created_at', { ascending: false }).limit(50);
          if (!tableRes.error) {
            const mapped = ((tableRes.data || []) as Array<Record<string, unknown>>).map((row) => ({
              ...(row as unknown as BloodRequestRecord),
              contact_masked: false,
              response_count: 0,
              has_responded: false,
              is_owner: row.requester_user_id === user.id,
              responses: [],
            }));
            setRequests(mapped);
            return;
          }
          const tblCode = tableRes.error.code ? ` [Code: ${tableRes.error.code}]` : '';
          setRequests([]);
          setLoadError(`${tableRes.error.message}${tblCode}`);
          return;
        }
      }

      const codeSuffix = data?.code ? ` [Code: ${data.code}]` : '';
      const detailsSuffix =
        data?.details && data.details !== data.error ? ` (${data.details})` : '';
      setRequests([]);
      setLoadError(
        data?.error
          ? `${data.error}${codeSuffix}${detailsSuffix}`
          : `Unable to load blood requests (HTTP ${res.status}${res.statusText ? ` ${res.statusText}` : ''}).`
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setRequests([]);
      const reason =
        err instanceof Error && err.message
          ? `Unable to reach the blood requests service (${err.message}).`
          : 'Unable to reach the blood requests service. Please check your connection and try again.';
      setLoadError(reason);
    } finally {
      if (activeAbortRef.current === controller) {
        setLoading(false);
      }
    }
  }, [apiFetch, bloodFilter, statusFilter, supabaseConfigured, user]);

  useEffect(() => {
    void loadRequests();
    return () => {
      activeAbortRef.current?.abort();
    };
  }, [loadRequests]);

  const mapMarkers: MapMarkerItem[] = useMemo(
    () =>
      requests
        .filter((r) => r.status === 'active')
        .map((r) => ({
          id: r.id,
          label: `${r.hospital_name} (${r.units_requested} units)`,
          sublabel: `${r.hospital_location}, ${r.district}`,
          bloodGroup: r.required_blood_group,
          state: r.state,
          district: r.district,
          latitude: null,
          longitude: null,
        })),
    [requests]
  );

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      notify('info', 'Please sign in to post an emergency blood request.');
      navigate('auth');
      return;
    }

    const cleanPhone = contactNumber.replace(/[\s-]/g, '');
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      notify('error', 'Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch('/api/requests', {
        method: 'POST',
        body: JSON.stringify({
          patient_name: patientName,
          required_blood_group: requiredBloodGroup,
          units_requested: Number(unitsRequested),
          hospital_name: hospitalName,
          hospital_location: hospitalLocation,
          state: stateName,
          district,
          village_city: villageCity,
          required_date: requiredDate,
          emergency_priority: emergencyPriority,
          contact_person_name: contactPersonName,
          contact_number: cleanPhone,
          additional_info: additionalInfo,
        }),
      });
      const { data } = await parseResponseSafely(res);
      if (!res.ok || !data) {
        const codeSuffix = data?.code ? ` [Code: ${data.code}]` : '';
        notify('error', data?.error ? `${data.error}${codeSuffix}` : `Could not post blood request (HTTP ${res.status}).`);
      } else {
        const matchNote =
          typeof data.consentedMatchingDonors === 'number' && data.consentedMatchingDonors > 0
            ? ` ${data.consentedMatchingDonors} consented matching donor(s) found in ${district}.`
            : '';
        notify('success', `${data.message}${matchNote}`);
        setPatientName('');
        setHospitalName('');
        setHospitalLocation('');
        setAdditionalInfo('');
        setTab('list');
        setStatusFilter('active');
        void loadRequests();
      }
    } catch (err) {
      notify(
        'error',
        err instanceof Error && err.message
          ? `Unable to submit emergency request (${err.message}).`
          : 'Unable to submit emergency request. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id: string, status: 'fulfilled' | 'closed') => {
    try {
      const res = await apiFetch(`/api/requests/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      const { data } = await parseResponseSafely(res);
      if (!res.ok || !data) {
        const codeSuffix = data?.code ? ` [Code: ${data.code}]` : '';
        notify('error', data?.error ? `${data.error}${codeSuffix}` : `Unable to update request status (HTTP ${res.status}).`);
      } else {
        notify('success', data.message || `Request marked as ${status}.`);
        void loadRequests();
      }
    } catch (err) {
      notify(
        'error',
        err instanceof Error && err.message
          ? `Unable to update request status (${err.message}).`
          : 'Unable to update request status.'
      );
    }
  };

  const handleDonorRespond = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!respondTarget) return;
    if (!user) {
      notify('info', 'Please sign in as a registered donor to respond.');
      navigate('auth');
      return;
    }

    setSendingResponse(true);
    try {
      const res = await apiFetch(`/api/requests/${respondTarget.id}/respond`, {
        method: 'POST',
        body: JSON.stringify({
          message: respondMessage,
          consent_to_share_contact: respondConsent,
        }),
      });
      const { data } = await parseResponseSafely(res);
      if (!res.ok || !data) {
        const codeSuffix = data?.code ? ` [Code: ${data.code}]` : '';
        notify('error', data?.error ? `${data.error}${codeSuffix}` : `Could not submit donor response (HTTP ${res.status}).`);
      } else {
        notify('success', data.message || 'Response recorded.');
        setRespondTarget(null);
        setRespondMessage('');
        setRespondConsent(false);
        void loadRequests();
      }
    } catch (err) {
      notify(
        'error',
        err instanceof Error && err.message
          ? `Failed to send response (${err.message}).`
          : 'Failed to send response.'
      );
    } finally {
      setSendingResponse(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-semibold text-[#D62839]">Hospital &amp; Community Coordination</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#14213D]">
            {language === 'kn' ? 'ತುರ್ತು ರಕ್ತದ ವಿನಂತಿಗಳು' : 'Emergency Blood Requests'}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            {language === 'kn'
              ? 'ಆಸ್ಪತ್ರೆ ಮತ್ತು ತುರ್ತು ರಕ್ತದ ಅವಶ್ಯಕತೆಗಳನ್ನು ಹಂಚಿಕೊಳ್ಳಿ ಅಥವಾ ಸ್ವಯಂಪ್ರೇರಿತ ದಾನಿಯಾಗಿ ಪ್ರತಿಕ್ರಿಯಿಸಿ.'
              : 'View active community blood requests, respond as an approved donor with consent, or submit a verified patient request.'}
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-white p-1 border border-slate-200 self-start md:self-auto">
          <button
            type="button"
            onClick={() => setTab('list')}
            className={`min-h-[40px] rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'list' ? 'bg-[#14213D] text-white' : 'text-slate-700 hover:text-[#14213D]'
            }`}
          >
            Active &amp; Recent Requests
          </button>
          <button
            type="button"
            onClick={() => setTab('create')}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'create' ? 'bg-[#D62839] text-white' : 'text-slate-700 hover:text-[#D62839]'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Post Blood Request</span>
          </button>
        </div>
      </div>

      {/* Medical Verification Disclaimer */}
      <div className="mt-6 flex items-start gap-3 rounded-xl border border-[#FAD4D8] bg-[#FFF0F1] p-4 text-xs leading-relaxed text-[#14213D]">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D62839]" />
        <p>
          <strong>Hospital &amp; Blood Bank Verification Required:</strong> Posting or responding to an emergency request
          does not imply that any donor is medically cleared or that blood units are available. Final compatibility,
          screening, and cross-matching must always be confirmed by a licensed blood bank.
        </p>
      </div>

      {tab === 'create' ? (
        <form onSubmit={handleCreateRequest} className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
          <h2 className="font-display text-xl font-bold text-[#14213D]">Submit Emergency Blood Request</h2>
          {!user && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <span>You must be signed in to post a blood request so you can mark it fulfilled or closed later.</span>
              <button
                type="button"
                onClick={() => navigate('auth')}
                className="min-h-[38px] rounded-lg bg-[#14213D] px-4 py-1.5 font-semibold text-white"
              >
                Sign In
              </button>
            </div>
          )}

          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#14213D]">Patient Name *</label>
              <input
                type="text"
                required
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#D62839] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14213D]">Required Blood Group *</label>
              <select
                required
                value={requiredBloodGroup}
                onChange={(e) => setRequiredBloodGroup(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-[#D62839] focus:outline-none"
              >
                {ALL_BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14213D]">Units Requested (1–20) *</label>
              <input
                type="number"
                min={1}
                max={20}
                required
                value={unitsRequested}
                onChange={(e) => setUnitsRequested(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#D62839] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14213D]">Hospital Name *</label>
              <input
                type="text"
                required
                value={hospitalName}
                onChange={(e) => setHospitalName(e.target.value)}
                placeholder="Enter admitting hospital name"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#D62839] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14213D]">Hospital Area / Location *</label>
              <input
                type="text"
                required
                value={hospitalLocation}
                onChange={(e) => setHospitalLocation(e.target.value)}
                placeholder="Town / Road / Locality"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#D62839] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14213D]">Emergency Priority *</label>
              <select
                value={emergencyPriority}
                onChange={(e) => setEmergencyPriority(e.target.value as 'critical' | 'urgent' | 'normal')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-[#D62839] focus:outline-none"
              >
                <option value="critical">Critical (Immediate)</option>
                <option value="urgent">Urgent (Within 24 Hours)</option>
                <option value="normal">Scheduled / Planned</option>
              </select>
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
                required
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

            <div>
              <label className="block text-xs font-semibold text-[#14213D]">Village / Town (Optional)</label>
              <input
                type="text"
                value={villageCity}
                onChange={(e) => setVillageCity(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#D62839] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14213D]">Required Date *</label>
              <input
                type="date"
                required
                min={new Date().toISOString().slice(0, 10)}
                value={requiredDate}
                onChange={(e) => setRequiredDate(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#D62839] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14213D]">Contact Person Name *</label>
              <input
                type="text"
                required
                value={contactPersonName}
                onChange={(e) => setContactPersonName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#D62839] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14213D]">Contact Mobile (10 digits) *</label>
              <input
                type="tel"
                required
                pattern="[6-9][0-9]{9}"
                placeholder="9876543210"
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#D62839] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-semibold text-[#14213D]">Additional Information</label>
              <textarea
                rows={3}
                value={additionalInfo}
                onChange={(e) => setAdditionalInfo(e.target.value)}
                placeholder="Ward / blood bank desk instructions or timings"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#D62839] focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-3 border-t border-slate-200 pt-5">
            <button
              type="button"
              onClick={() => setTab('list')}
              className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold text-[#14213D] hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !user}
              className="min-h-[44px] rounded-xl bg-[#D62839] px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#B51D2D] disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Publish Emergency Request'}
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="font-display text-sm font-bold text-[#14213D]">Filter Requests</h2>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600">Status</label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#14213D] focus:border-[#D62839] focus:outline-none"
                  >
                    <option value="active">Active</option>
                    <option value="fulfilled">Fulfilled</option>
                    <option value="expired">Expired</option>
                    <option value="">All Visible</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600">Blood Group</label>
                  <select
                    value={bloodFilter}
                    onChange={(e) => setBloodFilter(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#14213D] focus:border-[#D62839] focus:outline-none"
                  >
                    <option value="">All</option>
                    {ALL_BLOOD_GROUPS.map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <DonorMap items={mapMarkers} emptyCaption="No active request pins to display" />
          </div>

          <div className="lg:col-span-7 space-y-4">
            {loadError && (
              <div
                role="alert"
                className="rounded-2xl border border-[#FAD4D8] bg-[#FFF0F1] p-5 text-sm text-[#8E1824]"
              >
                <p className="font-display font-bold">Unable to Load Blood Requests</p>
                <p className="mt-1 text-xs leading-relaxed">{loadError}</p>
                <button
                  type="button"
                  onClick={() => void loadRequests()}
                  disabled={loading}
                  className="mt-3 min-h-[38px] rounded-lg bg-[#D62839] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#B51D2D] disabled:opacity-50"
                >
                  {loading ? 'Retrying...' : 'Retry'}
                </button>
              </div>
            )}

            {loading ? (
              <div className="space-y-4">
                {[1, 2].map((n) => (
                  <div key={n} className="h-40 animate-pulse rounded-xl border border-slate-200 bg-white p-6" />
                ))}
              </div>
            ) : loadError ? null : requests.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
                <p className="font-display text-base font-bold text-[#14213D]">
                  {supabaseConfigured
                    ? 'No blood requests match the selected filter.'
                    : 'Connect Supabase to view and publish emergency blood requests.'}
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  You can submit a new emergency request using the button above.
                </p>
              </div>
            ) : (
              requests.map((reqItem) => (
                <div key={reqItem.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#FAD4D8] bg-[#FFF0F1] font-mono text-base font-bold text-[#D62839]">
                        {reqItem.required_blood_group}
                      </div>
                      <div>
                        <h3 className="font-display text-base font-bold text-[#14213D]">
                          {reqItem.patient_name} ·{' '}
                          <span className="font-mono tabular-nums">{reqItem.units_requested}</span>{' '}
                          {reqItem.units_requested === 1 ? 'unit' : 'units'}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1 font-medium text-[#14213D]">
                            <Hospital className="h-3.5 w-3.5 text-slate-400" />
                            {reqItem.hospital_name}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {reqItem.hospital_location}, {reqItem.district}
                          </span>
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                            <Calendar className="h-3.5 w-3.5" />
                            Needed by {reqItem.required_date}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`font-semibold capitalize ${
                              reqItem.emergency_priority === 'critical'
                                ? 'text-[#D62839]'
                                : reqItem.emergency_priority === 'urgent'
                                  ? 'text-amber-700'
                                  : 'text-slate-700'
                            }`}
                          >
                            Priority: {reqItem.emergency_priority}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`font-semibold capitalize ${
                              reqItem.status === 'active'
                                ? 'text-emerald-700'
                                : reqItem.status === 'expired'
                                  ? 'text-amber-700'
                                  : 'text-slate-600'
                            }`}
                          >
                            Status: {reqItem.status}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-left sm:text-right text-xs text-slate-600">
                      <p className="font-semibold text-[#14213D]">{reqItem.contact_person_name}</p>
                      <p className="font-mono tabular-nums">{reqItem.contact_number}</p>
                      {reqItem.contact_masked && (
                        <p className="text-[11px] text-slate-500">Sign in to view patient &amp; contact details</p>
                      )}
                    </div>
                  </div>

                  {reqItem.additional_info && (
                    <p className="mt-3 text-sm text-slate-600">{reqItem.additional_info}</p>
                  )}

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <span className="font-mono text-xs text-slate-600 tabular-nums">
                      {reqItem.response_count || 0} volunteer donor responses
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                      {reqItem.status === 'active' && !reqItem.is_owner && (
                        <button
                          type="button"
                          disabled={reqItem.has_responded}
                          onClick={() => setRespondTarget(reqItem)}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#D62839] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B51D2D] disabled:bg-slate-200 disabled:text-slate-600"
                        >
                          <HeartHandshake className="h-3.5 w-3.5" />
                          <span>{reqItem.has_responded ? 'Responded' : 'Respond as Donor'}</span>
                        </button>
                      )}

                      {reqItem.is_owner && reqItem.status === 'active' && (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleStatusChange(reqItem.id, 'fulfilled')}
                            className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Mark Fulfilled</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleStatusChange(reqItem.id, 'closed')}
                            className="min-h-[40px] rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-[#14213D] hover:bg-slate-50"
                          >
                            Close Request
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Donor Response Modal */}
      {respondTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14213D]/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#14213D]">Respond to Emergency Request</h2>
                <p className="mt-1 text-xs text-slate-600">
                  {respondTarget.required_blood_group} · {respondTarget.hospital_name}, {respondTarget.district}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRespondTarget(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleDonorRespond} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#14213D]">Note for Patient Coordinator</label>
                <textarea
                  rows={3}
                  value={respondMessage}
                  onChange={(e) => setRespondMessage(e.target.value)}
                  placeholder="Mention when you can reach the hospital blood bank."
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#D62839] focus:outline-none"
                />
              </div>

              <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-[#F7F8FA] p-3.5 text-xs text-slate-700">
                <input
                  type="checkbox"
                  required
                  checked={respondConsent}
                  onChange={(e) => setRespondConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#D62839]"
                />
                <span>
                  I explicitly consent to sharing my response with the request coordinator and understand final eligibility
                  will be checked at a licensed blood bank.
                </span>
              </label>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setRespondTarget(null)}
                  className="min-h-[40px] rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-[#14213D]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingResponse}
                  className="min-h-[40px] rounded-lg bg-[#D62839] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B51D2D]"
                >
                  {sendingResponse ? 'Submitting...' : 'Confirm Response'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
