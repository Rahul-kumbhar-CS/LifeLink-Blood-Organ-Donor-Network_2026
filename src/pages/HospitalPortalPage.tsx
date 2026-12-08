import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Building2,
  CheckCircle2,
  ClipboardList,
  Droplets,
  HeartHandshake,
  Lock,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type {
  BloodRequestRecord,
  HospitalInventorySummaryItem,
  HospitalNotification,
  HospitalRecord,
  HospitalStaffRecord,
  PublicVerifiedHospital,
} from '../types/lifelink';

type PortalSection = 'overview' | 'inventory' | 'requests' | 'responses' | 'notifications';

interface HospitalResponseRow {
  id: string;
  request_id: string;
  required_blood_group: string;
  units_requested: number;
  request_status: string;
  response_status: string;
  message: string | null;
  created_at: string;
}

const HOSPITAL_TYPE_LABELS: Record<string, string> = {
  government: 'Government Hospital',
  private: 'Private Hospital',
  trust_ngo: 'Trust / NGO Hospital',
  blood_bank: 'Licensed Blood Bank',
  medical_college: 'Medical College Hospital',
  phc_chc: 'PHC / CHC',
};

async function parseResponseSafely(res: Response): Promise<{ data: Record<string, any> | null; rawText: string }> {
  const rawText = await res.text();
  if (!rawText) return { data: null, rawText: '' };
  try {
    return { data: JSON.parse(rawText) as Record<string, any>, rawText };
  } catch {
    return { data: null, rawText };
  }
}

export function HospitalPortalPage() {
  const { user, apiFetch, navigate, notify, supabaseConfigured, language } = useApp();

  const [section, setSection] = useState<PortalSection>('overview');
  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [dashboardError, setDashboardError] = useState('');

  const [hospital, setHospital] = useState<HospitalRecord | null>(null);
  const [staff, setStaff] = useState<HospitalStaffRecord | null>(null);
  const [inventorySummary, setInventorySummary] = useState<HospitalInventorySummaryItem[]>([]);
  const [emergencyRequests, setEmergencyRequests] = useState<BloodRequestRecord[]>([]);
  const [hospitalResponses, setHospitalResponses] = useState<HospitalResponseRow[]>([]);
  const [notifications, setNotifications] = useState<HospitalNotification[]>([]);

  // Verified public directory
  const [verifiedHospitals, setVerifiedHospitals] = useState<PublicVerifiedHospital[]>([]);
  const [loadingDirectory, setLoadingDirectory] = useState(false);
  const [directoryError, setDirectoryError] = useState('');

  // Editable Hospital Profile fields
  const [editingProfile, setEditingProfile] = useState(false);
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [stateName, setStateName] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [officialEmail, setOfficialEmail] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [repName, setRepName] = useState('');
  const [repDesignation, setRepDesignation] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const loadVerifiedDirectory = useCallback(async () => {
    if (!supabaseConfigured) return;
    setLoadingDirectory(true);
    setDirectoryError('');
    try {
      const res = await fetch('/api/hospitals/verified');
      const { data } = await parseResponseSafely(res);
      if (res.ok && data) {
        setVerifiedHospitals(
          Array.isArray(data.hospitals) ? (data.hospitals as PublicVerifiedHospital[]) : []
        );
      } else {
        const codeSuffix = data?.code ? ` [Code: ${data.code}]` : '';
        setVerifiedHospitals([]);
        setDirectoryError(
          data?.error
            ? `${data.error}${codeSuffix}`
            : `Unable to load verified hospital directory (HTTP ${res.status}).`
        );
      }
    } catch (err) {
      setVerifiedHospitals([]);
      setDirectoryError(
        err instanceof Error && err.message
          ? `Unable to load verified hospitals (${err.message}).`
          : 'Unable to reach verified hospital directory.'
      );
    } finally {
      setLoadingDirectory(false);
    }
  }, [supabaseConfigured]);

  const loadHospitalDashboard = useCallback(async () => {
    if (!supabaseConfigured || !user) {
      setHospital(null);
      setStaff(null);
      return;
    }
    setLoadingDashboard(true);
    setDashboardError('');
    try {
      const res = await apiFetch('/api/hospitals/me');
      const { data } = await parseResponseSafely(res);
      if (!res.ok || !data) {
        const codeSuffix = data?.code ? ` [Code: ${data.code}]` : '';
        setDashboardError(
          data?.error
            ? `${data.error}${codeSuffix}`
            : `Unable to load hospital dashboard (HTTP ${res.status}).`
        );
        return;
      }

      const hosp = (data.hospital || null) as HospitalRecord | null;
      setHospital(hosp);
      setStaff((data.staff || null) as HospitalStaffRecord | null);
      setInventorySummary(Array.isArray(data.inventorySummary) ? data.inventorySummary : []);
      setEmergencyRequests(Array.isArray(data.emergencyRequests) ? data.emergencyRequests : []);
      setHospitalResponses(Array.isArray(data.hospitalResponses) ? data.hospitalResponses : []);
      setNotifications(Array.isArray(data.notifications) ? data.notifications : []);

      if (hosp) {
        setAddress(hosp.address || '');
        setCity(hosp.city || '');
        setDistrict(hosp.district || '');
        setStateName(hosp.state || '');
        setPinCode(hosp.pin_code || '');
        setOfficialEmail(hosp.official_email || '');
        setContactNumber(hosp.contact_number || '');
        setRepName(hosp.authorized_rep_name || '');
        setRepDesignation(hosp.authorized_rep_designation || '');
      }
    } catch (err) {
      setDashboardError(
        err instanceof Error && err.message
          ? `Unable to reach hospital portal service (${err.message}).`
          : 'Unable to reach hospital portal service.'
      );
    } finally {
      setLoadingDashboard(false);
    }
  }, [apiFetch, supabaseConfigured, user]);

  useEffect(() => {
    void loadVerifiedDirectory();
  }, [loadVerifiedDirectory]);

  useEffect(() => {
    void loadHospitalDashboard();
  }, [loadHospitalDashboard]);

  const handleSaveHospitalProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanAddress = address.trim();
    const cleanCity = city.trim();
    const cleanDistrict = district.trim();
    const cleanState = stateName.trim();
    const cleanPin = pinCode.replace(/\s/g, '');
    const cleanEmail = officialEmail.trim().toLowerCase();
    const cleanPhone = contactNumber.replace(/[\s-]/g, '');
    const cleanRepName = repName.trim();
    const cleanRepDesig = repDesignation.trim();

    if (cleanAddress.length < 5) {
      notify('error', 'Street address must be at least 5 characters.');
      return;
    }
    if (cleanCity.length < 2 || cleanDistrict.length < 2 || cleanState.length < 2) {
      notify('error', 'City, district, and state must each be at least 2 characters.');
      return;
    }
    if (!/^[1-9]\d{5}$/.test(cleanPin)) {
      notify('error', 'Please enter a valid 6-digit Indian PIN code.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      notify('error', 'Please enter a valid official email address.');
      return;
    }
    if (!/^([6-9]\d{9}|0\d{9,11})$/.test(cleanPhone)) {
      notify('error', 'Please enter a valid 10-digit Indian mobile number or STD landline starting with 0.');
      return;
    }
    if (cleanRepName.length < 2 || cleanRepDesig.length < 2) {
      notify('error', 'Authorized representative name and designation must be at least 2 characters.');
      return;
    }

    setSavingProfile(true);
    try {
      const res = await apiFetch('/api/hospitals/me', {
        method: 'PATCH',
        body: JSON.stringify({
          hospital_id: hospital?.id,
          address: cleanAddress,
          city: cleanCity,
          district: cleanDistrict,
          state: cleanState,
          pin_code: cleanPin,
          official_email: cleanEmail,
          contact_number: cleanPhone,
          authorized_rep_name: cleanRepName,
          authorized_rep_designation: cleanRepDesig,
        }),
      });
      const { data } = await parseResponseSafely(res);
      if (!res.ok || !data) {
        const codeSuffix = data?.code ? ` [Code: ${data.code}]` : '';
        notify('error', data?.error ? `${data.error}${codeSuffix}` : 'Unable to update hospital profile.');
      } else {
        notify('success', data.message || 'Hospital profile updated.');
        setEditingProfile(false);
        void loadHospitalDashboard();
      }
    } catch (err) {
      notify(
        'error',
        err instanceof Error && err.message
          ? `Failed to save profile (${err.message}).`
          : 'Failed to save hospital profile.'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  // CASE 1: SIGNED IN + LINKED HOSPITAL -> HOSPITAL DASHBOARD
  if (user && (loadingDashboard || hospital || dashboardError)) {
    const status = hospital?.verification_status || 'pending';
    const isVerified = status === 'approved' && Boolean(hospital?.can_publish_inventory);

    const navTabs: { id: PortalSection; label: string; icon: React.ReactNode; count?: number }[] = [
      { id: 'overview', label: 'Hospital Profile & Status', icon: <Building2 className="h-4 w-4" /> },
      { id: 'inventory', label: 'Blood Inventory Summary', icon: <Droplets className="h-4 w-4" /> },
      {
        id: 'requests',
        label: 'Emergency Requests',
        icon: <ClipboardList className="h-4 w-4" />,
        count: emergencyRequests.length,
      },
      {
        id: 'responses',
        label: 'Hospital Responses',
        icon: <HeartHandshake className="h-4 w-4" />,
        count: hospitalResponses.length,
      },
      {
        id: 'notifications',
        label: 'Notifications',
        icon: <Bell className="h-4 w-4" />,
        count: notifications.length,
      },
    ];

    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Top Breadcrumb Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <p className="text-xs font-semibold text-[#D62839]">Hospital Portal / Staff Dashboard</p>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#14213D] sm:text-3xl">
              {hospital ? hospital.hospital_name : 'Loading Hospital Workspace...'}
            </h1>
            {hospital && (
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span>{HOSPITAL_TYPE_LABELS[hospital.hospital_type] || hospital.hospital_type}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">Reg: {hospital.registration_number}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {hospital.city}, {hospital.district}, {hospital.state}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => void loadHospitalDashboard()}
              disabled={loadingDashboard}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#14213D] hover:bg-slate-50 whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingDashboard ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('emergency')}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#D62839] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B51D2D] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Emergency Requests</span>
            </button>
          </div>
        </div>

        {dashboardError && (
          <div role="alert" className="mt-6 rounded-xl border border-[#FAD4D8] bg-[#FFF0F1] p-5 text-sm text-[#8E1824]">
            <p className="font-display font-bold">Unable to Load Hospital Dashboard</p>
            <p className="mt-1 text-xs leading-relaxed">{dashboardError}</p>
            <button
              type="button"
              onClick={() => void loadHospitalDashboard()}
              className="mt-3 min-h-[38px] rounded-lg bg-[#D62839] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#B51D2D]"
            >
              Retry
            </button>
          </div>
        )}

        {loadingDashboard && !hospital ? (
          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-3 space-y-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <div key={n} className="h-10 animate-pulse rounded-lg bg-slate-200" />
              ))}
            </div>
            <div className="lg:col-span-9 space-y-4">
              <div className="h-24 animate-pulse rounded-xl bg-white border border-slate-200" />
              <div className="h-64 animate-pulse rounded-xl bg-white border border-slate-200" />
            </div>
          </div>
        ) : hospital ? (
          <>
            {/* Verification Status Banner */}
            <div
              className={`mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 text-xs ${
                isVerified
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                  : status === 'pending'
                    ? 'border-amber-200 bg-amber-50 text-amber-950'
                    : 'border-[#FAD4D8] bg-[#FFF0F1] text-[#8E1824]'
              }`}
            >
              <div className="flex items-start gap-3">
                {isVerified ? (
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                ) : status === 'pending' ? (
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                ) : (
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#D62839]" />
                )}
                <div>
                  <p className="font-semibold text-sm">
                    Verification Status:{' '}
                    <span className="capitalize">{hospital.verification_status}</span>
                  </p>
                  <p className="mt-0.5 leading-relaxed">
                    {isVerified
                      ? 'Your hospital is verified by a LifeLink Super Administrator and appears in the verified hospital directory.'
                      : status === 'pending'
                        ? 'Your hospital is awaiting Super Administrator approval. Unverified hospitals cannot publish blood inventory or appear as verified hospitals.'
                        : hospital.verification_notes ||
                          'Your hospital verification was restricted or rejected. Inventory publishing is disabled.'}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-current/20 bg-white/80 px-3 py-1.5 font-mono text-[11px] font-semibold whitespace-nowrap">
                {isVerified ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                    <span>Verified Institution</span>
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5" />
                    <span>Inventory Locked</span>
                  </>
                )}
              </span>
            </div>

            {/* SaaS Workspace Layout: Left Sidebar + Main Viewport */}
            <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
              <aside className="lg:col-span-3">
                <nav
                  aria-label="Hospital Dashboard Sections"
                  className="flex flex-row gap-1.5 overflow-x-auto pb-2 lg:flex-col lg:pb-0"
                >
                  {navTabs.map((item) => {
                    const active = section === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSection(item.id)}
                        className={`flex min-h-[44px] items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[#14213D] text-white'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-[#14213D]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          {item.icon}
                          <span>{item.label}</span>
                        </span>
                        {typeof item.count === 'number' && (
                          <span
                            className={`font-mono tabular-nums text-[11px] ${
                              active ? 'text-slate-300' : 'text-slate-500'
                            }`}
                          >
                            {item.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </aside>

              <div className="lg:col-span-9 space-y-6">
                {/* SECTION 1: HOSPITAL PROFILE & VERIFICATION STATUS */}
                {section === 'overview' && (
                  <div className="space-y-6">
                    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                        <div>
                          <h2 className="font-display text-lg font-bold text-[#14213D]">Hospital Profile</h2>
                          <p className="text-xs text-slate-500">
                            Registered institutional identity and authorized contact details.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditingProfile((prev) => !prev)}
                          className="min-h-[38px] rounded-lg border border-slate-300 px-3.5 py-1.5 text-xs font-semibold text-[#14213D] hover:bg-slate-50 whitespace-nowrap"
                        >
                          {editingProfile ? 'Cancel Edit' : 'Update Contact Details'}
                        </button>
                      </div>

                      {editingProfile ? (
                        <form onSubmit={handleSaveHospitalProfile} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div className="sm:col-span-2">
                            <label className="block text-xs font-semibold text-[#14213D]">Address *</label>
                            <input
                              type="text"
                              required
                              minLength={5}
                              value={address}
                              onChange={(e) => setAddress(e.target.value)}
                              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#D62839] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#14213D]">City *</label>
                            <input
                              type="text"
                              required
                              minLength={2}
                              value={city}
                              onChange={(e) => setCity(e.target.value)}
                              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#D62839] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#14213D]">District *</label>
                            <input
                              type="text"
                              required
                              minLength={2}
                              value={district}
                              onChange={(e) => setDistrict(e.target.value)}
                              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#D62839] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#14213D]">State *</label>
                            <input
                              type="text"
                              required
                              minLength={2}
                              value={stateName}
                              onChange={(e) => setStateName(e.target.value)}
                              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#D62839] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#14213D]">PIN Code *</label>
                            <input
                              type="text"
                              required
                              inputMode="numeric"
                              pattern="[1-9][0-9]{5}"
                              maxLength={6}
                              value={pinCode}
                              onChange={(e) => setPinCode(e.target.value)}
                              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-[#D62839] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#14213D]">Official Email *</label>
                            <input
                              type="email"
                              required
                              value={officialEmail}
                              onChange={(e) => setOfficialEmail(e.target.value)}
                              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#D62839] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#14213D]">Contact Number *</label>
                            <input
                              type="tel"
                              required
                              value={contactNumber}
                              onChange={(e) => setContactNumber(e.target.value)}
                              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-[#D62839] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#14213D]">Representative Name *</label>
                            <input
                              type="text"
                              required
                              minLength={2}
                              value={repName}
                              onChange={(e) => setRepName(e.target.value)}
                              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#D62839] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#14213D]">Representative Designation *</label>
                            <input
                              type="text"
                              required
                              minLength={2}
                              value={repDesignation}
                              onChange={(e) => setRepDesignation(e.target.value)}
                              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#D62839] focus:outline-none"
                            />
                          </div>
                          <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
                            <button
                              type="submit"
                              disabled={savingProfile}
                              className="min-h-[42px] rounded-xl bg-[#14213D] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1F325C] disabled:opacity-50"
                            >
                              {savingProfile ? 'Saving...' : 'Save Hospital Profile'}
                            </button>
                          </div>
                        </form>
                      ) : (
                        <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
                          <div>
                            <dt className="text-xs text-slate-500">Hospital Name</dt>
                            <dd className="mt-0.5 font-semibold text-[#14213D]">{hospital.hospital_name}</dd>
                          </div>
                          <div>
                            <dt className="text-xs text-slate-500">Registration / License Number</dt>
                            <dd className="mt-0.5 font-mono tabular-nums font-medium text-[#14213D]">
                              {hospital.registration_number}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs text-slate-500">Hospital Type</dt>
                            <dd className="mt-0.5 text-[#14213D]">
                              {HOSPITAL_TYPE_LABELS[hospital.hospital_type] || hospital.hospital_type}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs text-slate-500">Verification Status</dt>
                            <dd className="mt-0.5 font-semibold capitalize text-[#14213D]">
                              {hospital.verification_status}
                              {hospital.verified_at
                                ? ` · Verified ${new Date(hospital.verified_at).toLocaleDateString()}`
                                : ''}
                            </dd>
                          </div>
                          <div className="sm:col-span-2">
                            <dt className="text-xs text-slate-500">Full Address</dt>
                            <dd className="mt-0.5 text-[#14213D]">
                              {hospital.address}, {hospital.city}, {hospital.district}, {hospital.state} —{' '}
                              <span className="font-mono tabular-nums">{hospital.pin_code}</span>
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs text-slate-500">Official Email</dt>
                            <dd className="mt-0.5 text-[#14213D]">{hospital.official_email}</dd>
                          </div>
                          <div>
                            <dt className="text-xs text-slate-500">Contact Number</dt>
                            <dd className="mt-0.5 font-mono tabular-nums text-[#14213D]">{hospital.contact_number}</dd>
                          </div>
                          <div>
                            <dt className="text-xs text-slate-500">Authorized Representative</dt>
                            <dd className="mt-0.5 text-[#14213D]">
                              {hospital.authorized_rep_name} ({hospital.authorized_rep_designation})
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs text-slate-500">Your Staff Access Role</dt>
                            <dd className="mt-0.5 font-mono text-xs text-[#14213D]">
                              {staff?.staff_role || 'hospital_admin'} · {staff?.is_active === false ? 'Inactive' : 'Active'}
                            </dd>
                          </div>
                        </dl>
                      )}
                    </div>

                    {/* Quick KPI Summary Row */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div className="rounded-2xl border border-slate-200 bg-white p-5">
                        <p className="text-xs text-slate-500">Verification Gate</p>
                        <p className="mt-1 font-display text-lg font-bold capitalize text-[#14213D]">
                          {hospital.verification_status}
                        </p>
                        <p className="mt-1 text-xs text-slate-600">
                          {isVerified ? 'Eligible for verified hospital directory' : 'Pending Super Admin review'}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-[#FAD4D8] bg-[#FFF0F1] p-5">
                        <p className="text-xs text-[#8E1824]">Active Regional Requests</p>
                        <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#D62839]">
                          {emergencyRequests.filter((r) => r.status === 'active').length}
                        </p>
                        <p className="mt-1 text-xs text-slate-700">Community blood requests visible</p>
                      </div>
                      <div className="rounded-2xl border border-slate-200 bg-white p-5">
                        <p className="text-xs text-slate-500">Inventory Module</p>
                        <p className="mt-1 font-display text-lg font-bold text-[#14213D]">
                          {isVerified ? 'Ready (Phase 2)' : 'Locked'}
                        </p>
                        <p className="mt-1 text-xs text-slate-600">
                          {isVerified
                            ? 'Stock publishing module will activate next'
                            : 'Requires Super Admin approval'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* SECTION 2: BLOOD INVENTORY SUMMARY */}
                {section === 'inventory' && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                      <div>
                        <h2 className="font-display text-lg font-bold text-[#14213D]">Blood Inventory Summary</h2>
                        <p className="mt-0.5 text-xs text-slate-600">
                          Component availability overview across standard ABO/Rh blood groups.
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F7F8FA] px-3 py-1.5 text-xs font-semibold text-[#14213D]">
                        <Lock className="h-3.5 w-3.5 text-slate-500" />
                        <span>{isVerified ? 'Read-Only Preview' : 'Locked Until Verified'}</span>
                      </span>
                    </div>

                    {!isVerified ? (
                      <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950">
                        <strong>Publishing Restricted:</strong> Unverified hospitals cannot publish or broadcast blood
                        stock levels. Once a LifeLink Super Administrator approves{' '}
                        <strong>{hospital.hospital_name}</strong>, blood inventory operations will be unlocked.
                      </div>
                    ) : (
                      <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs leading-relaxed text-emerald-950">
                        <strong>Verified Institution Ready:</strong> Your hospital is verified
                        and authorized. Live unit-level inventory updates and expiry tracking will be enabled in the
                        next module release.
                      </div>
                    )}

                    <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {inventorySummary.map((slot) => (
                        <div
                          key={slot.blood_group}
                          className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-4 text-center"
                        >
                          <p className="font-mono text-lg font-bold text-[#D62839]">{slot.blood_group}</p>
                          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#14213D]">—</p>
                          <p className="mt-1 text-[11px] text-slate-500">
                            {slot.status === 'locked' ? 'Verification Required' : 'Pending Stock Setup'}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* SECTION 3: EMERGENCY BLOOD REQUESTS */}
                {section === 'requests' && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                      <div>
                        <h2 className="font-display text-lg font-bold text-[#14213D]">Emergency Blood Requests</h2>
                        <p className="mt-0.5 text-xs text-slate-600">
                          Active and recent requests, prioritizing {hospital.district} district.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate('emergency')}
                        className="min-h-[40px] rounded-xl bg-[#D62839] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B51D2D] whitespace-nowrap"
                      >
                        Open Full Requests Board
                      </button>
                    </div>

                    {emergencyRequests.length === 0 ? (
                      <div className="py-10 text-center text-sm text-slate-500">
                        No active or recent emergency blood requests found right now.
                      </div>
                    ) : (
                      <div className="mt-4 overflow-x-auto">
                        <table className="w-full border-collapse text-left text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 text-slate-500">
                              <th className="py-3 pr-4 font-semibold">Group</th>
                              <th className="py-3 pr-4 font-semibold">Hospital &amp; Patient</th>
                              <th className="py-3 pr-4 font-semibold">Location</th>
                              <th className="py-3 pr-4 font-semibold">Units</th>
                              <th className="py-3 pr-4 font-semibold">Needed By</th>
                              <th className="py-3 font-semibold">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {emergencyRequests.map((reqItem) => (
                              <tr key={reqItem.id} className="hover:bg-[#F7F8FA]">
                                <td className="py-3 pr-4 font-mono font-bold text-[#D62839]">
                                  {reqItem.required_blood_group}
                                </td>
                                <td className="py-3 pr-4">
                                  <p className="font-semibold text-[#14213D]">{reqItem.hospital_name}</p>
                                  <p className="text-slate-500">Patient: {reqItem.patient_name}</p>
                                </td>
                                <td className="py-3 pr-4 text-slate-700">
                                  {reqItem.district}, {reqItem.state}
                                </td>
                                <td className="py-3 pr-4 font-mono tabular-nums text-[#14213D]">
                                  {reqItem.units_requested}
                                </td>
                                <td className="py-3 pr-4 font-mono tabular-nums text-slate-700">
                                  {reqItem.required_date}
                                </td>
                                <td className="py-3 font-semibold capitalize text-[#14213D]">{reqItem.status}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* SECTION 4: HOSPITAL RESPONSES */}
                {section === 'responses' && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                    <div className="border-b border-slate-200 pb-4">
                      <h2 className="font-display text-lg font-bold text-[#14213D]">Hospital Responses</h2>
                      <p className="mt-0.5 text-xs text-slate-600">
                        Volunteer donor pledges and responses coordinated on emergency requests submitted by your
                        hospital account.
                      </p>
                    </div>

                    {hospitalResponses.length === 0 ? (
                      <div className="py-10 text-center">
                        <p className="text-sm font-semibold text-[#14213D]">No donor responses recorded yet</p>
                        <p className="mt-1 text-xs text-slate-600">
                          When your hospital posts an emergency blood request and verified donors pledge support, their
                          coordination records appear here.
                        </p>
                      </div>
                    ) : (
                      <div className="mt-4 overflow-x-auto">
                        <table className="w-full border-collapse text-left text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 text-slate-500">
                              <th className="py-3 pr-4 font-semibold">Blood Group</th>
                              <th className="py-3 pr-4 font-semibold">Units</th>
                              <th className="py-3 pr-4 font-semibold">Response Status</th>
                              <th className="py-3 pr-4 font-semibold">Donor Note</th>
                              <th className="py-3 font-semibold">Date</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {hospitalResponses.map((resp) => (
                              <tr key={resp.id} className="hover:bg-[#F7F8FA]">
                                <td className="py-3 pr-4 font-mono font-bold text-[#D62839]">
                                  {resp.required_blood_group}
                                </td>
                                <td className="py-3 pr-4 font-mono tabular-nums">{resp.units_requested}</td>
                                <td className="py-3 pr-4 font-semibold capitalize text-[#14213D]">
                                  {resp.response_status}
                                </td>
                                <td className="py-3 pr-4 text-slate-700">{resp.message || '—'}</td>
                                <td className="py-3 font-mono tabular-nums text-slate-500">
                                  {new Date(resp.created_at).toLocaleDateString()}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* SECTION 5: NOTIFICATIONS */}
                {section === 'notifications' && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                    <div className="border-b border-slate-200 pb-4">
                      <h2 className="font-display text-lg font-bold text-[#14213D]">Notifications</h2>
                      <p className="mt-0.5 text-xs text-slate-600">
                        Verification updates and regional blood request alerts for {hospital.hospital_name}.
                      </p>
                    </div>

                    {notifications.length === 0 ? (
                      <p className="py-8 text-center text-sm text-slate-500">No notifications at this time.</p>
                    ) : (
                      <div className="mt-4 space-y-3">
                        {notifications.map((note) => (
                          <div
                            key={note.id}
                            className={`rounded-xl border p-4 text-xs ${
                              note.severity === 'success'
                                ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                                : note.severity === 'warning'
                                  ? 'border-amber-200 bg-amber-50/70 text-amber-950'
                                  : note.severity === 'critical'
                                    ? 'border-[#FAD4D8] bg-[#FFF0F1] text-[#8E1824]'
                                    : 'border-slate-200 bg-[#F7F8FA] text-[#14213D]'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="font-semibold text-sm">{note.title}</p>
                              <span className="font-mono text-[11px] tabular-nums opacity-75">
                                {new Date(note.created_at).toLocaleDateString()}
                              </span>
                            </div>
                            <p className="mt-1 leading-relaxed">{note.message}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </>
        ) : null}
      </div>
    );
  }

  // CASE 2: PUBLIC / UNLINKED ACCOUNT -> PORTAL ENTRY + VERIFIED DIRECTORY
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Hero Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 shadow-xs">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#D62839]">
              <Building2 className="h-4 w-4" />
              <span>LifeLink Institutional Network</span>
            </div>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#14213D] sm:text-4xl">
              {language === 'kn' ? 'ಆಸ್ಪತ್ರೆ ಮತ್ತು ರಕ್ತನಿಧಿ ಪೋರ್ಟಲ್' : 'Hospital & Blood Bank Portal'}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
              Connecting licensed hospitals, primary health centres, and blood banks with community donors. Register
              your institution, track Super Administrator verification, and coordinate regional emergency blood needs.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('hospital-register')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D62839] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#B51D2D] whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>Register Your Hospital</span>
              </button>

              {!user ? (
                <button
                  type="button"
                  onClick={() => navigate('auth')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#14213D] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1F325C] whitespace-nowrap"
                >
                  <span>Hospital Staff Sign In</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void loadHospitalDashboard()}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold text-[#14213D] hover:bg-slate-50 whitespace-nowrap"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Check Staff Dashboard</span>
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-[#F7F8FA] p-6">
            <h2 className="font-display text-sm font-bold text-[#14213D]">Verification &amp; Access Standards</h2>
            <ul className="mt-4 space-y-3 text-xs leading-relaxed text-slate-600">
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#14213D]" />
                <span>
                  Every registered hospital starts in <strong className="text-[#14213D]">pending</strong> status and is
                  verified by a LifeLink Super Administrator.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#D62839]" />
                <span>
                  Unverified hospitals cannot publish blood inventory or appear in the verified directory.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-700" />
                <span>
                  Hospital staff accounts strictly access only their own institution&apos;s profile and coordination
                  workspace.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Verified Partner Hospitals Directory */}
      <section className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#14213D]">Verified Partner Hospitals</h2>
            <p className="mt-1 text-xs text-slate-600">
              Only hospitals approved by a LifeLink Super Administrator appear in this public directory.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadVerifiedDirectory()}
            disabled={loadingDirectory}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#14213D] hover:bg-slate-50 whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingDirectory ? 'animate-spin' : ''}`} />
            <span>Refresh List</span>
          </button>
        </div>

        {directoryError && (
          <div role="alert" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
            <p className="font-semibold">Hospital Directory Notice</p>
            <p className="mt-1 leading-relaxed">{directoryError}</p>
            <button
              type="button"
              onClick={() => void loadVerifiedDirectory()}
              className="mt-3 min-h-[38px] rounded-lg bg-[#14213D] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1F325C]"
            >
              Retry
            </button>
          </div>
        )}

        {loadingDirectory ? (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white p-5" />
            ))}
          </div>
        ) : directoryError ? null : verifiedHospitals.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <p className="font-display text-base font-bold text-[#14213D]">No verified hospitals published yet</p>
            <p className="mt-1 text-xs text-slate-600">
              Hospitals become visible here only after Super Administrator review and approval.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {verifiedHospitals.map((h) => (
              <div key={h.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-[#14213D]">{h.hospital_name}</h3>
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-label="Verified hospital" />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <span>{HOSPITAL_TYPE_LABELS[h.hospital_type] || h.hospital_type}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {h.city}, {h.district}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">{h.state}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
