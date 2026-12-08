import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Droplets,
  ExternalLink,
  HeartPulse,
  Inbox,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Phone,
  Send,
  Shield,
  UserCheck,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { INDIA_LOCATIONS } from '../data/locations';
import type {
  BloodRequestRecord,
  IncomingContactRequest,
  OutgoingContactRequest,
  OwnDonorProfile,
} from '../types/lifelink';

type DashboardView = 'all' | 'contacts' | 'requests' | 'profile';

async function parseResponseSafely(res: Response): Promise<{ data: Record<string, any> | null; rawText: string }> {
  const rawText = await res.text();
  if (!rawText) return { data: null, rawText: '' };
  try {
    return { data: JSON.parse(rawText) as Record<string, any>, rawText };
  } catch {
    return { data: null, rawText };
  }
}

export function DashboardPage() {
  const {
    user,
    profile,
    isAdmin,
    canClaimInitialAdmin,
    hasServiceRole,
    serviceRoleMisconfigured,
    schemaSetupRequired,
    schemaError,
    apiFetch,
    refreshProfile,
    signOut,
    navigate,
    notify,
  } = useApp();

  const [view, setView] = useState<DashboardView>('all');

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [stateName, setStateName] = useState('Karnataka');
  const [district, setDistrict] = useState('');
  const [villageCity, setVillageCity] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [myDonor, setMyDonor] = useState<OwnDonorProfile | null>(null);
  const [incomingContacts, setIncomingContacts] = useState<IncomingContactRequest[]>([]);
  const [outgoingContacts, setOutgoingContacts] = useState<OutgoingContactRequest[]>([]);
  const [myRequests, setMyRequests] = useState<BloodRequestRecord[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [inboxError, setInboxError] = useState('');
  const [copiedRequestId, setCopiedRequestId] = useState<string | null>(null);
  const [claimingAdmin, setClaimingAdmin] = useState(false);
  const [claimAdminError, setClaimAdminError] = useState('');

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setPhone(profile.phone || '');
      setStateName(profile.state || 'Karnataka');
      setDistrict(profile.district || '');
      setVillageCity(profile.village_city || '');
    }
  }, [profile]);

  const loadDashboardData = useCallback(async () => {
    if (!user) return;
    setLoadingData(true);
    setInboxError('');
    try {
      const [donorRes, inboxRes, reqRes] = await Promise.all([
        apiFetch('/api/donors/me'),
        apiFetch('/api/contact-requests/inbox'),
        apiFetch('/api/requests?mine=true'),
      ]);

      if (donorRes.ok) {
        const d = await donorRes.json();
        setMyDonor(d.donor || null);
      }
      const inboxParsed = await parseResponseSafely(inboxRes);
      if (inboxRes.ok && inboxParsed.data) {
        setIncomingContacts((inboxParsed.data.incoming as IncomingContactRequest[]) || []);
        setOutgoingContacts((inboxParsed.data.outgoing as OutgoingContactRequest[]) || []);
      } else {
        setInboxError(inboxParsed.data?.error || 'Unable to load donor contact requests right now.');
      }
      if (reqRes.ok) {
        const r = await reqRes.json();
        setMyRequests(r.requests || []);
      }
    } catch {
      setInboxError('Unable to reach the donor contact service.');
    } finally {
      setLoadingData(false);
    }
  }, [apiFetch, user]);

  useEffect(() => {
    void loadDashboardData();
  }, [loadDashboardData]);

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
          <h1 className="font-display text-2xl font-bold text-[#14213D]">Protected Account Dashboard</h1>
          <p className="mt-2 text-sm text-slate-600">Please sign in to manage your profile, donor status, and requests.</p>
          <button
            type="button"
            onClick={() => navigate('auth')}
            className="mt-6 min-h-[44px] rounded-xl bg-[#D62839] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#B51D2D]"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await apiFetch('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          full_name: fullName,
          phone: phone.replace(/[\s-]/g, ''),
          state: stateName,
          district,
          village_city: villageCity,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify('error', data.error || 'Could not update profile.');
        if (data.schemaSetupRequired) {
          await refreshProfile();
        }
      } else {
        await refreshProfile();
        notify('success', 'Profile saved.');
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleContactDecision = async (id: string, decision: 'approve' | 'decline') => {
    const res = await apiFetch(`/api/contact-requests/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ decision }),
    });
    const { data } = await parseResponseSafely(res);
    if (!res.ok || !data) {
      notify('error', data?.error || 'Unable to update request.');
    } else {
      notify('success', data.message || 'Contact request updated.');
      void loadDashboardData();
    }
  };

  const handleCopyPhone = async (requestId: string, cleanTenDigitPhone: string) => {
    const formattedPhone = `+91${cleanTenDigitPhone}`;
    let copied = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(formattedPhone);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      try {
        const tempInput = document.createElement('textarea');
        tempInput.value = formattedPhone;
        tempInput.setAttribute('readonly', '');
        tempInput.style.position = 'fixed';
        tempInput.style.opacity = '0';
        document.body.appendChild(tempInput);
        tempInput.select();
        copied = document.execCommand('copy');
        document.body.removeChild(tempInput);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setCopiedRequestId(requestId);
      notify('success', `Donor mobile number (+91 ${cleanTenDigitPhone}) copied.`);
      window.setTimeout(() => {
        setCopiedRequestId((prev) => (prev === requestId ? null : prev));
      }, 2000);
    } else {
      notify('error', 'Clipboard access was blocked. Please copy the displayed number manually.');
    }
  };

  const handleRequestStatus = async (id: string, status: 'fulfilled' | 'closed') => {
    const res = await apiFetch(`/api/requests/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify('error', data.error || 'Failed to update status.');
    } else {
      notify('success', data.message);
      void loadDashboardData();
    }
  };

  const handleClaimAdmin = async () => {
    setClaimingAdmin(true);
    setClaimAdminError('');
    try {
      const res = await apiFetch('/api/admin/bootstrap', { method: 'POST', body: JSON.stringify({}) });
      const { data } = await parseResponseSafely(res);
      if (!res.ok || !data) {
        const message = data?.error || `Unable to claim initial administrator role (HTTP ${res.status}).`;
        setClaimAdminError(message);
        notify('error', message);
        if (data?.schemaSetupRequired) {
          await refreshProfile();
        }
      } else {
        await refreshProfile();
        notify('success', data.message || 'Administrator role activated.');
        navigate('admin');
      }
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? `Unable to reach administrator bootstrap service (${err.message}).`
          : 'Unable to reach administrator bootstrap service.';
      setClaimAdminError(message);
      notify('error', message);
    } finally {
      setClaimingAdmin(false);
    }
  };

  const districtsForState = INDIA_LOCATIONS.find((s) => s.name === stateName)?.districts || [];

  const pendingIncomingCount = incomingContacts.filter((c) => c.status === 'pending').length;
  const approvedOutgoingCount = outgoingContacts.filter(
    (c) => c.donor_approved && c.status === 'approved' && c.phone_share_consent && c.can_call
  ).length;
  const activeMyRequestsCount = myRequests.filter((r) => r.status === 'active').length;

  const sidebarItems: { id: DashboardView; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'all', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    {
      id: 'contacts',
      label: 'Contact Inbox',
      icon: <Inbox className="h-4 w-4" />,
      count: incomingContacts.length + outgoingContacts.length,
    },
    {
      id: 'requests',
      label: 'My Blood Requests',
      icon: <HeartPulse className="h-4 w-4" />,
      count: myRequests.length,
    },
    { id: 'profile', label: 'Profile & Donor Status', icon: <UserCheck className="h-4 w-4" /> },
  ];

  const showProfileColumn = view === 'all' || view === 'profile';
  const showContacts = view === 'all' || view === 'contacts';
  const showRequests = view === 'all' || view === 'requests';

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-semibold text-[#D62839]">Personal Healthcare Workspace</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#14213D]">My Account Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            {user.email} · Role:{' '}
            <span className="font-semibold capitalize text-[#14213D]">
              {isAdmin ? 'Administrator' : myDonor ? 'Blood Donor' : 'General User'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && (
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#14213D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1F325C]"
            >
              <Shield className="h-4 w-4" />
              <span>Open Admin Dashboard</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#14213D] hover:bg-slate-50"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {(schemaSetupRequired || serviceRoleMisconfigured) && (
        <div className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-950">
          <p className="font-display text-sm font-bold">Supabase Database Permissions Setup Required</p>
          {schemaSetupRequired && (
            <p className="mt-1 text-xs leading-relaxed">
              {schemaError ||
                'Database table permissions are missing in Supabase. Please run the latest supabase/migrations/001_lifelink_schema.sql in your Supabase SQL Editor.'}
            </p>
          )}
          {serviceRoleMisconfigured && (
            <p className="mt-1 text-xs leading-relaxed">
              The server secret <span className="font-mono font-semibold">SUPABASE_SERVICE_ROLE_KEY</span> appears to hold
              an anon or publishable key instead of a Supabase <span className="font-mono">service_role</span> or{' '}
              <span className="font-mono">sb_secret_</span> key.
            </p>
          )}
        </div>
      )}

      {/* First-Run Admin Claim Banner if 0 admins exist */}
      {canClaimInitialAdmin && !isAdmin && hasServiceRole && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-[#14213D] p-5 text-white shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-display text-sm font-bold">Initial Administrator Setup Available</p>
              <p className="mt-1 text-xs text-slate-300">
                No administrator has been configured yet for this LifeLink instance. Claim primary administrator access
                to review donor verifications and moderate requests.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClaimAdmin}
              disabled={claimingAdmin}
              className="min-h-[42px] rounded-xl bg-[#D62839] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B51D2D] disabled:opacity-50 whitespace-nowrap"
            >
              {claimingAdmin ? 'Activating...' : 'Claim Initial Admin Access'}
            </button>
          </div>
          {claimAdminError && (
            <div role="alert" className="mt-4 rounded-xl border border-red-400/40 bg-red-950/70 p-3 text-xs text-red-100">
              <p className="font-semibold">Administrator Bootstrap Blocked</p>
              <p className="mt-0.5 leading-relaxed">{claimAdminError}</p>
            </div>
          )}
        </div>
      )}

      {/* KPI Summary Strip */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500">Donor Profile</p>
            <Droplets className="h-4 w-4 text-[#D62839]" />
          </div>
          <p className="mt-2 font-display text-xl font-bold text-[#14213D]">
            {myDonor ? `${myDonor.blood_group} · ${myDonor.verification_status}` : 'Not Registered'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500">Pending Approvals</p>
            <Inbox className="h-4 w-4 text-[#14213D]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#14213D]">
            {pendingIncomingCount}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-emerald-900">Ready to Call</p>
            <Phone className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-700">
            {approvedOutgoingCount}
          </p>
        </div>

        <div className="rounded-2xl border border-[#FAD4D8] bg-[#FFF0F1] p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[#8E1824]">Active Blood Requests</p>
            <Send className="h-4 w-4 text-[#D62839]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#D62839]">
            {activeMyRequestsCount}
          </p>
        </div>
      </div>

      {/* Responsive Workspace Shell: Sidebar + Main Panel */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <nav
            aria-label="Dashboard Navigation"
            className="flex flex-row gap-1.5 overflow-x-auto pb-2 lg:flex-col lg:pb-0"
          >
            {sidebarItems.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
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

        <div className="lg:col-span-9">
          <div className={`grid grid-cols-1 gap-8 ${view === 'all' ? 'xl:grid-cols-12' : ''}`}>
            {/* Profile & Donor Status Column */}
            {showProfileColumn && (
              <div className={`${view === 'all' ? 'xl:col-span-5' : ''} space-y-6`}>
                <form onSubmit={handleSaveProfile} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                  <h2 className="font-display text-lg font-bold text-[#14213D]">Account Profile</h2>
                  <div className="mt-4 space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#14213D]">Full Name</label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#D62839] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#14213D]">Mobile Number (Optional)</label>
                      <input
                        type="tel"
                        pattern="[6-9][0-9]{9}"
                        placeholder="9876543210"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#D62839] focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#14213D]">State</label>
                        <select
                          value={stateName}
                          onChange={(e) => {
                            setStateName(e.target.value);
                            setDistrict('');
                          }}
                          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#D62839] focus:outline-none"
                        >
                          {INDIA_LOCATIONS.map((s) => (
                            <option key={s.name} value={s.name}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#14213D]">District</label>
                        <select
                          value={district}
                          onChange={(e) => setDistrict(e.target.value)}
                          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#D62839] focus:outline-none"
                        >
                          <option value="">Select District</option>
                          {districtsForState.map((d) => (
                            <option key={d.name} value={d.name}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#14213D]">Village / Town</label>
                      <input
                        type="text"
                        value={villageCity}
                        onChange={(e) => setVillageCity(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#D62839] focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="min-h-[42px] w-full rounded-xl bg-[#14213D] py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1F325C]"
                    >
                      {savingProfile ? 'Saving...' : 'Save Profile'}
                    </button>
                  </div>
                </form>

                {/* Donor Status Summary */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                  <h2 className="font-display text-lg font-bold text-[#14213D]">Blood Donor Status</h2>
                  {myDonor ? (
                    <div className="mt-3 space-y-2 text-sm text-slate-700">
                      <p>
                        Blood Group: <span className="font-mono font-bold text-[#D62839]">{myDonor.blood_group}</span>
                      </p>
                      <p>
                        Verification: <span className="font-semibold capitalize text-[#14213D]">{myDonor.verification_status}</span>
                      </p>
                      <p>
                        Availability:{' '}
                        <span className={`font-semibold ${myDonor.is_available ? 'text-emerald-700' : 'text-amber-700'}`}>
                          {myDonor.is_available ? 'Available' : 'Paused'}
                        </span>
                      </p>
                      <button
                        type="button"
                        onClick={() => navigate('become-donor')}
                        className="mt-3 min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-[#14213D] hover:bg-slate-50"
                      >
                        Update Donor Settings
                      </button>
                    </div>
                  ) : (
                    <div className="mt-3">
                      <p className="text-sm text-slate-600">You have not registered as a blood donor yet.</p>
                      <button
                        type="button"
                        onClick={() => navigate('become-donor')}
                        className="mt-4 min-h-[42px] rounded-xl bg-[#D62839] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B51D2D]"
                      >
                        Register as a Donor
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Contact Inbox & My Blood Requests Column */}
            {(showContacts || showRequests) && (
              <div className={`${view === 'all' ? 'xl:col-span-7' : ''} space-y-6`}>
                {showContacts && (
                  <>
                    {/* Incoming Contact Requests (For Donors) */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                      <h2 className="font-display text-lg font-bold text-[#14213D]">
                        Incoming Donor Contact Requests
                      </h2>
                      <p className="mt-1 text-xs text-slate-600">
                        Approve a request only if you consent to sharing your registered mobile number or WhatsApp link with that requester.
                      </p>

                      {myDonor && !myDonor.phone_share_consent && (
                        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                          <span>
                            Mobile number sharing is currently paused on your donor profile. Requesters will only see{' '}
                            <strong>Call Now</strong> and <strong>Copy Number</strong> when you enable mobile sharing in{' '}
                          </span>
                          <button
                            type="button"
                            onClick={() => navigate('become-donor')}
                            className="font-semibold underline hover:text-amber-800"
                          >
                            Donor Settings
                          </button>
                          .
                        </div>
                      )}

                      {inboxError && (
                        <p role="alert" className="mt-3 text-xs font-medium text-[#D62839]">
                          {inboxError}
                        </p>
                      )}

                      {loadingData ? (
                        <p className="mt-4 text-sm text-slate-500">Loading inbox...</p>
                      ) : incomingContacts.length === 0 ? (
                        <p className="mt-4 text-sm text-slate-500">No incoming donor contact requests.</p>
                      ) : (
                        <div className="mt-4 space-y-3">
                          {incomingContacts.map((item) => (
                            <div key={item.id} className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-4">
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                  <p className="text-sm font-bold text-[#14213D]">{item.requester_name}</p>
                                  <p className="font-mono tabular-nums text-xs text-slate-600">
                                    {item.requester_phone || 'No phone provided'}
                                  </p>
                                </div>
                                <span className="text-xs font-semibold capitalize text-[#14213D]">
                                  Status: {item.status}
                                </span>
                              </div>
                              <p className="mt-2 text-sm text-slate-700">{item.message}</p>
                              {item.status === 'pending' && (
                                <div className="mt-3 flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    onClick={() => void handleContactDecision(item.id, 'approve')}
                                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap shrink-0"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                    <span>Approve &amp; Share Contact</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleContactDecision(item.id, 'decline')}
                                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#14213D] hover:bg-slate-50 whitespace-nowrap shrink-0"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                    <span>Decline</span>
                                  </button>
                                </div>
                              )}
                              {item.status === 'approved' && (
                                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
                                  <span className="text-xs font-medium text-emerald-800">
                                    {myDonor?.phone_share_consent
                                      ? 'Contact sharing approved for this requester.'
                                      : 'Request approved (phone remains hidden until Donor Settings consent is enabled).'}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => void handleContactDecision(item.id, 'decline')}
                                    className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#14213D] hover:bg-slate-50 whitespace-nowrap shrink-0"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                    <span>Revoke Access</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Outgoing Contact Requests */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                      <h2 className="font-display text-lg font-bold text-[#14213D]">Sent Donor Contact Requests</h2>
                      {loadingData ? (
                        <p className="mt-3 text-sm text-slate-500">Loading sent contact requests...</p>
                      ) : outgoingContacts.length === 0 ? (
                        <p className="mt-3 text-sm text-slate-500">You have not sent any donor contact requests yet.</p>
                      ) : (
                        <div className="mt-4 space-y-3">
                          {outgoingContacts.map((item) => {
                            const cleanPhone =
                              typeof item.revealed_phone === 'string'
                                ? item.revealed_phone.replace(/\D/g, '').slice(-10)
                                : '';
                            const isContactAllowed =
                              item.donor_approved &&
                              item.status === 'approved' &&
                              item.phone_share_consent &&
                              item.can_call &&
                              /^[6-9]\d{9}$/.test(cleanPhone);
                            const safeWhatsappLink =
                              isContactAllowed &&
                              item.whatsapp_consent &&
                              typeof item.whatsapp_link === 'string' &&
                              item.whatsapp_link.startsWith('https://wa.me/91')
                                ? item.whatsapp_link
                                : null;
                            const isCopied = copiedRequestId === item.id;

                            return (
                              <div key={item.id} className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <p className="text-sm font-bold text-[#14213D]">
                                    {item.donor_display_name} · <span className="font-mono text-[#D62839]">{item.donor_blood_group}</span>
                                  </p>
                                  <span
                                    className={`text-xs font-semibold capitalize ${
                                      item.status === 'approved'
                                        ? 'text-emerald-700'
                                        : item.status === 'declined'
                                          ? 'text-[#D62839]'
                                          : 'text-amber-700'
                                    }`}
                                  >
                                    {item.status}
                                  </span>
                                </div>
                                <p className="mt-1 text-xs text-slate-600">{item.donor_location}</p>

                                {isContactAllowed ? (
                                  <div className="mt-3 border-t border-slate-200 pt-3">
                                    <p className="text-xs text-emerald-900">
                                      Consented Mobile:{' '}
                                      <strong className="font-mono tabular-nums text-[#14213D]">+91 {cleanPhone}</strong>
                                    </p>
                                    <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                                      <a
                                        href={`tel:+91${cleanPhone}`}
                                        aria-label={`Call ${item.donor_display_name} at +91 ${cleanPhone}`}
                                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 whitespace-nowrap shrink-0"
                                      >
                                        <Phone className="h-4 w-4" />
                                        <span>Call Now</span>
                                      </a>

                                      <button
                                        type="button"
                                        onClick={() => void handleCopyPhone(item.id, cleanPhone)}
                                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-[#14213D] transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14213D] whitespace-nowrap shrink-0"
                                      >
                                        {isCopied ? (
                                          <>
                                            <Check className="h-4 w-4 text-emerald-700" />
                                            <span>Copied</span>
                                          </>
                                        ) : (
                                          <>
                                            <Copy className="h-4 w-4 text-slate-600" />
                                            <span>Copy Number</span>
                                          </>
                                        )}
                                      </button>

                                      {safeWhatsappLink && (
                                        <a
                                          href={safeWhatsappLink}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-emerald-700 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 whitespace-nowrap shrink-0"
                                        >
                                          <MessageCircle className="h-4 w-4" />
                                          <span>Open WhatsApp</span>
                                          <ExternalLink className="h-3 w-3" />
                                        </a>
                                      )}
                                    </div>
                                  </div>
                                ) : (
                                  <p className="mt-3 border-t border-slate-200 pt-2.5 text-xs text-slate-600">
                                    {item.status === 'declined'
                                      ? 'Contact permission was declined or withdrawn by the donor. Their mobile number remains private.'
                                      : item.donor_approved && item.status === 'approved' && !item.phone_share_consent
                                        ? 'Contact permission is incomplete: the donor has not granted (or has withdrawn) mobile number sharing consent. Phone calling and messaging are hidden.'
                                        : item.donor_approved && item.status === 'approved' && !item.has_valid_phone
                                          ? 'Contact request was approved, but a valid mobile number is not currently available.'
                                          : 'Contact permission has not been granted yet. Waiting for explicit donor approval before phone number can be viewed or called.'}
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* My Emergency Blood Requests */}
                {showRequests && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-lg font-bold text-[#14213D]">My Blood Requests</h2>
                      <button
                        type="button"
                        onClick={() => navigate('emergency')}
                        className="text-xs font-semibold text-[#D62839] hover:underline"
                      >
                        New Request
                      </button>
                    </div>
                    {myRequests.length === 0 ? (
                      <p className="mt-3 text-sm text-slate-500">You have not posted any blood requests.</p>
                    ) : (
                      <div className="mt-4 space-y-3">
                        {myRequests.map((reqItem) => (
                          <div key={reqItem.id} className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-sm font-bold text-[#14213D]">
                                {reqItem.patient_name} · <span className="font-mono text-[#D62839]">{reqItem.required_blood_group}</span>
                              </p>
                              <span className="text-xs font-semibold capitalize text-[#14213D]">{reqItem.status}</span>
                            </div>
                            <p className="mt-1 text-xs text-slate-600">
                              {reqItem.hospital_name}, {reqItem.district} · Needed by {reqItem.required_date} ·{' '}
                              <span className="font-mono">{reqItem.response_count || 0}</span> responses
                            </p>
                            {reqItem.status === 'active' && (
                              <div className="mt-3 flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => void handleRequestStatus(reqItem.id, 'fulfilled')}
                                  className="min-h-[38px] rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                                >
                                  Mark Fulfilled
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleRequestStatus(reqItem.id, 'closed')}
                                  className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#14213D] hover:bg-slate-50"
                                >
                                  Close
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
