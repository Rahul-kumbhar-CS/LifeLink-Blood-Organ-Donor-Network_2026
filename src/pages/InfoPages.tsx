import React, { useState } from 'react';
import { ExternalLink, ShieldCheck } from 'lucide-react';
import ruralOutreachImg from '../assets/images/rural_outreach_panchayat_1796638625001.jpg';
import { useApp } from '../context/AppContext';

export function AboutUsPage() {
  const { navigate } = useApp();

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-10">
        <p className="text-xs font-semibold text-[#D62839]">Community Healthcare Initiative</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-[#14213D]">About LifeLink</h1>
        <p className="mt-4 text-base leading-relaxed text-slate-600">
          LifeLink – Blood &amp; Organ Donor Network is designed for villages, Gram Panchayats, taluk centers, and rural
          towns across India. Its sole mission is to make voluntary blood donor coordination accessible, fast, and
          privacy-safe for ordinary citizens, while spreading accurate awareness about official Government organ donation
          programs.
        </p>

        <div className="mt-8 overflow-hidden rounded-xl border border-slate-200">
          <img
            src={ruralOutreachImg}
            alt="Gram Panchayat community health awareness outreach session"
            className="h-72 w-full object-cover"
          />
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-6">
            <h2 className="font-display text-lg font-bold text-[#14213D]">Built for Rural Accessibility</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              With English and Kannada language switching, mobile-first forms, and district/taluk/village filtering, local
              volunteers and families can coordinate quickly without technical barriers.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-6">
            <h2 className="font-display text-lg font-bold text-[#14213D]">Medical Boundaries &amp; Safety</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              LifeLink is strictly a community connection and awareness directory. It is not a medical service, hospital,
              or blood bank. Every transfusion must be screened and supervised by licensed medical professionals.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => navigate('find-blood')}
            className="min-h-[44px] rounded-xl bg-[#D62839] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#B51D2D]"
          >
            Find a Blood Donor
          </button>
          <button
            type="button"
            onClick={() => navigate('contact')}
            className="min-h-[44px] rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-[#14213D] transition-colors hover:bg-slate-50"
          >
            Contact Community Team
          </button>
        </div>
      </div>
    </div>
  );
}

export function ContactUsPage() {
  const { apiFetch, notify, profile, user } = useApp();
  const [name, setName] = useState(profile?.full_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [subject, setSubject] = useState('Gram Panchayat Coordination');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/contact-requests', {
        method: 'POST',
        body: JSON.stringify({
          request_type: 'general_inquiry',
          requester_name: name,
          requester_email: email,
          requester_phone: phone.replace(/[\s-]/g, ''),
          subject,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify('error', data.error || 'Could not send message.');
      } else {
        notify('success', data.message || 'Message submitted successfully.');
        setMessage('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
        <div className="md:col-span-5">
          <p className="text-xs font-semibold text-[#D62839]">Community Support</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#14213D]">Contact Us</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Reach out to collaborate on Gram Panchayat donor drives, report technical issues, or request community
            coordinator onboarding.
          </p>

          <div className="mt-6 rounded-2xl border border-[#FAD4D8] bg-[#FFF0F1] p-5 text-xs leading-relaxed text-[#14213D] space-y-2.5">
            <p className="font-semibold text-[#8E1824]">Emergency Medical Note</p>
            <p>
              Do not wait for contact form replies during a medical emergency. Please visit your nearest District
              Government Hospital or check{' '}
              <a
                href="https://eraktkosh.mohfw.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#D62839] underline"
              >
                <span>e-RaktKosh</span>
                <ExternalLink className="h-3 w-3" />
              </a>{' '}
              immediately.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="md:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#14213D]">Your Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#D62839] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
              <label className="block text-xs font-semibold text-[#14213D]">Mobile (Optional)</label>
              <input
                type="tel"
                pattern="[6-9][0-9]{9}"
                placeholder="9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#D62839] focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#14213D]">Subject *</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#D62839] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#14213D]">Message *</label>
            <textarea
              required
              rows={4}
              minLength={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#D62839] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] w-full rounded-xl bg-[#D62839] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B51D2D] disabled:opacity-50"
          >
            {submitting ? 'Sending...' : 'Submit Inquiry'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 space-y-5 text-sm leading-relaxed text-slate-700">
        <div className="flex items-center gap-2.5 text-[#14213D]">
          <ShieldCheck className="h-5 w-5 text-[#D62839]" />
          <h1 className="font-display text-2xl font-bold">Privacy Policy</h1>
        </div>
        <p>
          LifeLink collects personal contact and location details solely with explicit user consent to facilitate
          voluntary blood donor connections and organ donation awareness guidance.
        </p>
        <h2 className="font-display text-base font-bold text-[#14213D]">1. Phone Number &amp; Contact Protection</h2>
        <p>
          Registered donor phone numbers and email addresses are never exposed in public search results. Public search
          cards display only a privacy-friendly display name, blood group, district/village, and availability status.
          Phone or WhatsApp details are shared only after a donor explicitly approves an individual contact request.
        </p>
        <h2 className="font-display text-base font-bold text-[#14213D]">2. User Control &amp; Deactivation</h2>
        <p>
          Registered donors may update their details, revoke phone/WhatsApp sharing preferences, or deactivate their
          availability at any time from their account dashboard.
        </p>
        <h2 className="font-display text-base font-bold text-[#14213D]">3. Row-Level Database Security</h2>
        <p>
          All records are stored in PostgreSQL with Row Level Security (RLS) policies ensuring users can only edit
          their own records and administrative actions are restricted to authorized administrators.
        </p>
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 space-y-5 text-sm leading-relaxed text-slate-700">
        <h1 className="font-display text-2xl font-bold text-[#14213D]">Terms &amp; Conditions</h1>
        <h2 className="font-display text-base font-bold text-[#14213D]">1. Community Platform Scope</h2>
        <p>
          LifeLink is a voluntary community connection and awareness platform. It is not a medical provider, hospital,
          diagnostic laboratory, or licensed blood bank.
        </p>
        <h2 className="font-display text-base font-bold text-[#14213D]">2. No Medical Screening Guarantee</h2>
        <p>
          Blood group and district search filters are preliminary discovery tools only. LifeLink does not verify medical
          eligibility, infectious disease status, or blood compatibility. All clinical screening, cross-matching, and
          transfusions must be conducted by qualified medical professionals at a licensed blood bank.
        </p>
        <h2 className="font-display text-base font-bold text-[#14213D]">3. Organ Donation Compliance</h2>
        <p>
          LifeLink does not match organ donors to recipients, allocate organs, or facilitate organ transactions. All
          official organ pledges must be completed through the Government of India NOTTO portal in accordance with the
          Transplantation of Human Organs and Tissues Act (THOTA).
        </p>
      </div>
    </div>
  );
}
