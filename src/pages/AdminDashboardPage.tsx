import { useCallback, useEffect, useState } from 'react';
import { Building2, Check, ChevronLeft, ChevronRight, Search, ShieldAlert, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { BloodRequestRecord, HospitalRecord, OwnDonorProfile } from '../types/lifelink';

interface AdminOverview {
  totalDonors: number;
  activeDonors: number;
  pendingDonors: number;
  reportedDonors: number;
  totalRequests: number;
  pendingRequests: number;
  fulfilledRequests: number;
  organInterests: number;
  generalInquiries: number;
}

async function parseResponseSafely(res: Response): Promise<{ data: Record<string, any> | null; rawText: string }> {
  const rawText = await res.text();
  if (!rawText) return { data: null, rawText: '' };
  try {
    return { data: JSON.parse(rawText) as Record<string, any>, rawText };
  } catch {
    return { data: null, rawText };
  }
}

export function AdminDashboardPage() {
  const { user, isAdmin, isSuperAdmin, apiFetch, notify, navigate } = useApp();

  const [tab, setTab] = useState<'donors' | 'hospitals' | 'requests' | 'inquiries'>('donors');
  const [overview, setOverview] = useState<AdminOverview | null>(null);

  // Donor Management State
  const [donors, setDonors] = useState<OwnDonorProfile[]>([]);
  const [donorTotal, setDonorTotal] = useState(0);
  const [donorPage, setDonorPage] = useState(1);
  const [donorSearch, setDonorSearch] = useState('');
  const [donorStatus, setDonorStatus] = useState('');
  const [reportedOnly, setReportedOnly] = useState(false);

  // Request Management State
  const [requests, setRequests] = useState<BloodRequestRecord[]>([]);
  const [reqTotal, setReqTotal] = useState(0);
  const [reqPage, setReqPage] = useState(1);
  const [reqSearch, setReqSearch] = useState('');
  const [reqStatus, setReqStatus] = useState('');

  // Inquiries & Organ Interest
  const [inquiries, setInquiries] = useState<Record<string, unknown>[]>([]);
  const [organInterests, setOrganInterests] = useState<Record<string, unknown>[]>([]);

  // Hospital Verification State (Super Admin Only)
  const [hospitals, setHospitals] = useState<HospitalRecord[]>([]);
  const [hospitalSearch, setHospitalSearch] = useState('');
  const [hospitalStatus, setHospitalStatus] = useState('');
  const [hospitalError, setHospitalError] = useState('');

  const loadOverview = useCallback(async () => {
    try {
      const res = await apiFetch('/api/admin/overview');
      const { data } = await parseResponseSafely(res);
      if (res.ok && data) {
        setOverview((data.overview as AdminOverview) || null);
      }
    } catch {
      // Keep UI resilient
    }
  }, [apiFetch]);

  const loadDonors = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      params.set('page', String(donorPage));
      if (donorSearch.trim()) params.set('search', donorSearch.trim());
      if (donorStatus) params.set('status', donorStatus);
      if (reportedOnly) params.set('reported', 'true');

      const res = await apiFetch(`/api/admin/donors?${params.toString()}`);
      const { data } = await parseResponseSafely(res);
      if (res.ok && data) {
        setDonors((data.donors as OwnDonorProfile[]) || []);
        setDonorTotal(Number(data.total || 0));
      }
    } catch {
      // Keep UI resilient
    }
  }, [apiFetch, donorPage, donorSearch, donorStatus, reportedOnly]);

  const loadRequests = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      params.set('page', String(reqPage));
      if (reqSearch.trim()) params.set('search', reqSearch.trim());
      if (reqStatus) params.set('status', reqStatus);

      const res = await apiFetch(`/api/admin/requests?${params.toString()}`);
      const { data } = await parseResponseSafely(res);
      if (res.ok && data) {
        setRequests((data.requests as BloodRequestRecord[]) || []);
        setReqTotal(Number(data.total || 0));
      }
    } catch {
      // Keep UI resilient
    }
  }, [apiFetch, reqPage, reqSearch, reqStatus]);

  const loadInquiries = useCallback(async () => {
    try {
      const res = await apiFetch('/api/admin/inquiries');
      const { data } = await parseResponseSafely(res);
      if (res.ok && data) {
        setInquiries((data.inquiries as Record<string, unknown>[]) || []);
        setOrganInterests((data.organInterests as Record<string, unknown>[]) || []);
      }
    } catch {
      // Keep UI resilient
    }
  }, [apiFetch]);

  const loadHospitals = useCallback(async () => {
    if (!isSuperAdmin) return;
    setHospitalError('');
    try {
      const params = new URLSearchParams();
      if (hospitalSearch.trim()) params.set('search', hospitalSearch.trim());
      if (hospitalStatus) params.set('status', hospitalStatus);
      const res = await apiFetch(`/api/admin/hospitals?${params.toString()}`);
      const { data } = await parseResponseSafely(res);
      if (!res.ok || !data) {
        const codeSuffix = data?.code ? ` [Code: ${data.code}]` : '';
        setHospitalError(
          data?.error
            ? `${data.error}${codeSuffix}`
            : `Failed to load hospital registrations (HTTP ${res.status}).`
        );
        setHospitals([]);
      } else {
        setHospitals((data.hospitals as HospitalRecord[]) || []);
      }
    } catch {
      setHospitalError('Unable to load hospital registrations.');
    }
  }, [apiFetch, hospitalSearch, hospitalStatus, isSuperAdmin]);

  useEffect(() => {
    if (!user || !isAdmin) return;
    void loadOverview();
    void loadDonors();
    void loadRequests();
    void loadInquiries();
    if (isSuperAdmin) {
      void loadHospitals();
    }
  }, [isAdmin, isSuperAdmin, loadDonors, loadHospitals, loadInquiries, loadOverview, loadRequests, user]);

  if (!user || !isAdmin) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
          <ShieldAlert className="mx-auto h-10 w-10 text-[#D62839]" />
          <h1 className="mt-3 font-display text-2xl font-bold text-[#14213D]">Administrator Access Required</h1>
          <p className="mt-2 text-sm text-slate-600">
            Only authorized LifeLink administrators can verify donor profiles or moderate community requests.
          </p>
          <button
            type="button"
            onClick={() => navigate(user ? 'dashboard' : 'auth')}
            className="mt-6 min-h-[44px] rounded-xl bg-[#14213D] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1F325C]"
          >
            {user ? 'Return to My Dashboard' : 'Sign In'}
          </button>
        </div>
      </div>
    );
  }

  const updateDonorStatus = async (
    id: string,
    payload: { verification_status?: string; is_reported?: boolean; report_reason?: string | null }
  ) => {
    try {
      const res = await apiFetch(`/api/admin/donors/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      const { data } = await parseResponseSafely(res);
      if (!res.ok || !data) {
        notify('error', data?.error || `Failed to update donor (HTTP ${res.status}).`);
      } else {
        notify('success', data.message || 'Donor record updated.');
        void loadOverview();
        void loadDonors();
      }
    } catch {
      notify('error', 'Unable to update donor record.');
    }
  };

  const updateRequestStatus = async (id: string, status: 'active' | 'fulfilled' | 'closed') => {
    try {
      const res = await apiFetch(`/api/admin/requests/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      const { data } = await parseResponseSafely(res);
      if (!res.ok || !data) {
        notify('error', data?.error || `Failed to update blood request (HTTP ${res.status}).`);
      } else {
        notify('success', data.message || 'Request updated.');
        void loadOverview();
        void loadRequests();
      }
    } catch {
      notify('error', 'Unable to update blood request.');
    }
  };

  const verifyHospital = async (
    id: string,
    verificationStatus: 'approved' | 'rejected' | 'suspended',
    notes?: string
  ) => {
    try {
      const res = await apiFetch(`/api/admin/hospitals/${id}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({
          verification_status: verificationStatus,
          verification_notes: notes || null,
        }),
      });
      const { data } = await parseResponseSafely(res);
      if (!res.ok || !data) {
        const codeSuffix = data?.code ? ` [Code: ${data.code}]` : '';
        notify(
          'error',
          data?.error ? `${data.error}${codeSuffix}` : `Failed to update hospital verification (HTTP ${res.status}).`
        );
      } else {
        notify('success', data.message || `Hospital marked as ${verificationStatus}.`);
        void loadHospitals();
      }
    } catch {
      notify('error', 'Unable to update hospital verification.');
    }
  };

  const donorTotalPages = Math.max(1, Math.ceil(donorTotal / 10));
  const reqTotalPages = Math.max(1, Math.ceil(reqTotal / 10));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-semibold text-[#D62839]">Governance &amp; Verification</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#14213D]">Administrator Operations Console</h1>
          <p className="mt-1 text-sm text-slate-600">
            Verify donor profiles, manage emergency blood requests, and review reported accounts.
          </p>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Total Donors</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#14213D] tabular-nums">
            {overview?.totalDonors ?? '—'}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
          <p className="text-xs text-emerald-900">Active Approved</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {overview?.activeDonors ?? '—'}
          </p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
          <p className="text-xs text-amber-900">Pending Review</p>
          <p className="mt-1 font-mono text-2xl font-bold text-amber-700 tabular-nums">
            {overview?.pendingDonors ?? '—'}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Total Requests</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#14213D] tabular-nums">
            {overview?.totalRequests ?? '—'}
          </p>
        </div>
        <div className="rounded-2xl border border-[#FAD4D8] bg-[#FFF0F1] p-4">
          <p className="text-xs text-[#8E1824]">Active Requests</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#D62839] tabular-nums">
            {overview?.pendingRequests ?? '—'}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
          <p className="text-xs text-emerald-900">Fulfilled Requests</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {overview?.fulfilledRequests ?? '—'}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-8 flex flex-wrap items-center gap-1 rounded-xl bg-white p-1 border border-slate-200 w-fit">
        <button
          type="button"
          onClick={() => setTab('donors')}
          className={`min-h-[40px] rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
            tab === 'donors' ? 'bg-[#14213D] text-white' : 'text-slate-700 hover:text-[#14213D]'
          }`}
        >
          Donor Verification &amp; Moderation
        </button>
        <button
          type="button"
          onClick={() => setTab('hospitals')}
          className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
            tab === 'hospitals' ? 'bg-[#14213D] text-white' : 'text-slate-700 hover:text-[#14213D]'
          }`}
        >
          <Building2 className="h-3.5 w-3.5" />
          <span>Hospital Verification</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('requests')}
          className={`min-h-[40px] rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
            tab === 'requests' ? 'bg-[#14213D] text-white' : 'text-slate-700 hover:text-[#14213D]'
          }`}
        >
          Emergency Requests
        </button>
        <button
          type="button"
          onClick={() => setTab('inquiries')}
          className={`min-h-[40px] rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
            tab === 'inquiries' ? 'bg-[#14213D] text-white' : 'text-slate-700 hover:text-[#14213D]'
          }`}
        >
          Inquiries &amp; Organ Awareness
        </button>
      </div>

      {/* DONOR TABLE */}
      {tab === 'donors' && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={donorSearch}
                onChange={(e) => {
                  setDonorSearch(e.target.value);
                  setDonorPage(1);
                }}
                placeholder="Search name, district, village, blood group"
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs focus:border-[#D62839] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                value={donorStatus}
                onChange={(e) => {
                  setDonorStatus(e.target.value);
                  setDonorPage(1);
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#14213D]"
              >
                <option value="">All Verification States</option>
                <option value="pending">Pending Review</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="suspended">Suspended</option>
              </select>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={reportedOnly}
                  onChange={(e) => {
                    setReportedOnly(e.target.checked);
                    setDonorPage(1);
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-[#D62839]"
                />
                <span>Reported Only ({overview?.reportedDonors ?? 0})</span>
              </label>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-3 pr-4 font-semibold">Donor</th>
                  <th className="py-3 pr-4 font-semibold">Group</th>
                  <th className="py-3 pr-4 font-semibold">Location</th>
                  <th className="py-3 pr-4 font-semibold">Mobile</th>
                  <th className="py-3 pr-4 font-semibold">Status</th>
                  <th className="py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {donors.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      No donor records match the current filters.
                    </td>
                  </tr>
                ) : (
                  donors.map((d) => (
                    <tr key={d.id} className="hover:bg-[#F7F8FA]">
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-[#14213D]">{d.full_name}</p>
                        <p className="text-slate-500">{d.email}</p>
                        {d.is_reported && (
                          <p className="mt-0.5 text-[11px] font-semibold text-[#D62839]">
                            Reported: {d.report_reason || 'Flagged for review'}
                          </p>
                        )}
                      </td>
                      <td className="py-3 pr-4 font-mono font-bold text-[#D62839]">{d.blood_group}</td>
                      <td className="py-3 pr-4 text-slate-700">
                        {d.village_city}, {d.district}
                      </td>
                      <td className="py-3 pr-4 font-mono tabular-nums text-slate-700">{d.mobile_number}</td>
                      <td className="py-3 pr-4">
                        <span
                          className={`font-semibold capitalize ${
                            d.verification_status === 'approved'
                              ? 'text-emerald-700'
                              : d.verification_status === 'pending'
                                ? 'text-amber-700'
                                : 'text-[#D62839]'
                          }`}
                        >
                          {d.verification_status}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {d.verification_status !== 'approved' && (
                            <button
                              type="button"
                              onClick={() =>
                                void updateDonorStatus(d.id, {
                                  verification_status: 'approved',
                                  is_reported: false,
                                  report_reason: null,
                                })
                              }
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800"
                            >
                              <Check className="h-3 w-3" />
                              <span>Approve</span>
                            </button>
                          )}
                          {d.verification_status !== 'suspended' && (
                            <button
                              type="button"
                              onClick={() => void updateDonorStatus(d.id, { verification_status: 'suspended' })}
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 px-3 py-1 text-[11px] font-semibold text-[#14213D] hover:bg-slate-100"
                            >
                              <X className="h-3 w-3" />
                              <span>Suspend</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-4 text-xs text-slate-600">
            <span className="font-mono tabular-nums">
              Page {donorPage} of {donorTotalPages} ({donorTotal} total)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={donorPage <= 1}
                onClick={() => setDonorPage((p) => p - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Prev</span>
              </button>
              <button
                type="button"
                disabled={donorPage >= donorTotalPages}
                onClick={() => setDonorPage((p) => p + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 disabled:opacity-40"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HOSPITAL VERIFICATION (SUPER ADMIN ONLY) */}
      {tab === 'hospitals' && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
          {!isSuperAdmin ? (
            <div className="py-8 text-center">
              <ShieldAlert className="mx-auto h-8 w-8 text-amber-700" />
              <h2 className="mt-3 font-display text-lg font-bold text-[#14213D]">Super Administrator Required</h2>
              <p className="mt-1 text-xs text-slate-600">
                Only accounts with <code className="font-mono">super_admin</code> privileges can review, approve, or
                reject hospital registrations.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={hospitalSearch}
                    onChange={(e) => setHospitalSearch(e.target.value)}
                    placeholder="Search hospital name, license no., city, district"
                    className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs focus:border-[#D62839] focus:outline-none"
                  />
                </div>

                <select
                  value={hospitalStatus}
                  onChange={(e) => setHospitalStatus(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#14213D]"
                >
                  <option value="">All Hospital States</option>
                  <option value="pending">Pending Review</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>

              {hospitalError && (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
                  {hospitalError}
                </div>
              )}

              <div className="mt-5 overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-3 pr-4 font-semibold">Hospital &amp; License</th>
                      <th className="py-3 pr-4 font-semibold">Location</th>
                      <th className="py-3 pr-4 font-semibold">Representative &amp; Contact</th>
                      <th className="py-3 pr-4 font-semibold">Status</th>
                      <th className="py-3 text-right font-semibold">Super Admin Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {hospitals.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-500">
                          No hospital registrations match the current filters.
                        </td>
                      </tr>
                    ) : (
                      hospitals.map((h) => (
                        <tr key={h.id} className="hover:bg-[#F7F8FA]">
                          <td className="py-3 pr-4">
                            <p className="font-semibold text-[#14213D]">{h.hospital_name}</p>
                            <p className="font-mono text-[11px] text-slate-600">
                              {h.registration_number} · {h.hospital_type}
                            </p>
                          </td>
                          <td className="py-3 pr-4 text-slate-700">
                            {h.city}, {h.district}
                            <p className="font-mono text-[11px] text-slate-500">
                              {h.state} — {h.pin_code}
                            </p>
                          </td>
                          <td className="py-3 pr-4 text-slate-700">
                            <p className="font-medium text-[#14213D]">
                              {h.authorized_rep_name} ({h.authorized_rep_designation})
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {h.official_email} · <span className="font-mono">{h.contact_number}</span>
                            </p>
                          </td>
                          <td className="py-3 pr-4">
                            <span
                              className={`font-semibold capitalize ${
                                h.verification_status === 'approved'
                                  ? 'text-emerald-700'
                                  : h.verification_status === 'pending'
                                    ? 'text-amber-700'
                                    : 'text-[#D62839]'
                              }`}
                            >
                              {h.verification_status}
                            </span>
                          </td>
                          <td className="py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {h.verification_status !== 'approved' && (
                                <button
                                  type="button"
                                  onClick={() => void verifyHospital(h.id, 'approved')}
                                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800"
                                >
                                  <Check className="h-3 w-3" />
                                  <span>Approve</span>
                                </button>
                              )}
                              {h.verification_status !== 'rejected' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void verifyHospital(
                                      h.id,
                                      'rejected',
                                      'License or institutional verification details require review.'
                                    )
                                  }
                                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#FAD4D8] px-3 py-1 text-[11px] font-semibold text-[#D62839] hover:bg-[#FFF0F1]"
                                >
                                  <X className="h-3 w-3" />
                                  <span>Reject</span>
                                </button>
                              )}
                              {h.verification_status === 'approved' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void verifyHospital(
                                      h.id,
                                      'suspended',
                                      'Temporarily suspended by Super Administrator.'
                                    )
                                  }
                                  className="min-h-[34px] rounded-lg border border-slate-300 px-3 py-1 text-[11px] font-semibold text-[#14213D] hover:bg-slate-100"
                                >
                                  Suspend
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* REQUESTS TABLE */}
      {tab === 'requests' && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={reqSearch}
                onChange={(e) => {
                  setReqSearch(e.target.value);
                  setReqPage(1);
                }}
                placeholder="Search patient, hospital, district"
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs focus:border-[#D62839] focus:outline-none"
              />
            </div>

            <select
              value={reqStatus}
              onChange={(e) => {
                setReqStatus(e.target.value);
                setReqPage(1);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#14213D]"
            >
              <option value="">All Request States</option>
              <option value="active">Active</option>
              <option value="fulfilled">Fulfilled</option>
              <option value="closed">Closed</option>
              <option value="expired">Expired</option>
            </select>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-3 pr-4 font-semibold">Patient &amp; Hospital</th>
                  <th className="py-3 pr-4 font-semibold">Group / Units</th>
                  <th className="py-3 pr-4 font-semibold">District</th>
                  <th className="py-3 pr-4 font-semibold">Needed By</th>
                  <th className="py-3 pr-4 font-semibold">Status</th>
                  <th className="py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      No blood requests found.
                    </td>
                  </tr>
                ) : (
                  requests.map((r) => (
                    <tr key={r.id} className="hover:bg-[#F7F8FA]">
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-[#14213D]">{r.patient_name}</p>
                        <p className="text-slate-500">{r.hospital_name}</p>
                      </td>
                      <td className="py-3 pr-4 font-mono">
                        <span className="font-bold text-[#D62839]">{r.required_blood_group}</span> · {r.units_requested}u
                      </td>
                      <td className="py-3 pr-4 text-slate-700">{r.district}</td>
                      <td className="py-3 pr-4 font-mono tabular-nums text-slate-700">{r.required_date}</td>
                      <td className="py-3 pr-4 font-semibold capitalize text-[#14213D]">{r.status}</td>
                      <td className="py-3 text-right">
                        {r.status === 'active' && (
                          <div className="inline-flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => void updateRequestStatus(r.id, 'fulfilled')}
                              className="min-h-[34px] rounded-lg bg-emerald-700 px-3 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800"
                            >
                              Fulfilled
                            </button>
                            <button
                              type="button"
                              onClick={() => void updateRequestStatus(r.id, 'closed')}
                              className="min-h-[34px] rounded-lg border border-slate-300 px-3 py-1 text-[11px] font-semibold text-[#14213D] hover:bg-slate-100"
                            >
                              Close
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-4 text-xs text-slate-600">
            <span className="font-mono tabular-nums">
              Page {reqPage} of {reqTotalPages} ({reqTotal} total)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={reqPage <= 1}
                onClick={() => setReqPage((p) => p - 1)}
                className="rounded-lg border border-slate-300 px-2.5 py-1 disabled:opacity-40"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={reqPage >= reqTotalPages}
                onClick={() => setReqPage((p) => p + 1)}
                className="rounded-lg border border-slate-300 px-2.5 py-1 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* INQUIRIES & ORGAN INTEREST */}
      {tab === 'inquiries' && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="font-display text-lg font-bold text-[#14213D]">Contact Us Submissions</h2>
            {inquiries.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No inquiries yet.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {inquiries.map((inq) => (
                  <div key={String(inq.id)} className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-4 text-xs">
                    <p className="font-bold text-[#14213D]">
                      {String(inq.requester_name)} · {String(inq.subject || 'Inquiry')}
                    </p>
                    <p className="text-slate-600">{String(inq.requester_email || '')}</p>
                    <p className="mt-2 text-slate-700">{String(inq.message)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="font-display text-lg font-bold text-[#14213D]">Organ Awareness Interest Records</h2>
            {organInterests.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No awareness records submitted yet.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {organInterests.map((org) => (
                  <div key={String(org.id)} className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-4 text-xs">
                    <p className="font-bold text-[#14213D]">
                      {String(org.full_name)} · Age {String(org.age)}
                    </p>
                    <p className="text-slate-600">
                      {String(org.district)}, {String(org.state)}
                    </p>
                    <p className="mt-1 text-slate-700">
                      Interests: {Array.isArray(org.organs_of_interest) ? org.organs_of_interest.join(', ') : 'General'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
