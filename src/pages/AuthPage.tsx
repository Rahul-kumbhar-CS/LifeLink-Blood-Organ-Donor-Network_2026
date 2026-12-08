import React, { useState } from 'react';
import { Lock, Mail, ShieldCheck, UserPlus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getSupabaseClient } from '../lib/supabaseClient';

export function AuthPage() {
  const { supabaseConfigured, navigate, notify, refreshProfile, user } = useApp();

  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
          <h1 className="font-display text-2xl font-bold text-[#14213D]">You Are Signed In</h1>
          <p className="mt-2 text-sm text-slate-600">{user.email}</p>
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="mt-6 min-h-[44px] rounded-xl bg-[#D62839] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#B51D2D]"
          >
            Open My Dashboard
          </button>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabaseConfigured) {
      notify('error', 'Supabase credentials are not configured yet on this server.');
      return;
    }

    const client = await getSupabaseClient();
    if (!client) {
      notify('error', 'Authentication client is unavailable.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'forgot') {
        const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/#/auth`,
        });
        if (error) {
          notify('error', error.message);
        } else {
          notify('success', 'Password reset instructions sent to your email address.');
          setMode('login');
        }
        return;
      }

      if (mode === 'register') {
        if (password.length < 8) {
          notify('error', 'Password must be at least 8 characters long.');
          return;
        }
        const { data, error } = await client.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: fullName.trim() },
          },
        });
        if (error) {
          notify('error', error.message);
        } else if (data.session) {
          await refreshProfile();
          notify('success', 'Account created and signed in successfully.');
          navigate('dashboard');
        } else {
          notify(
            'success',
            'Account created! Please check your email inbox to confirm your address before signing in.'
          );
          setMode('login');
        }
        return;
      }

      const { error } = await client.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        notify('error', error.message);
      } else {
        await refreshProfile();
        notify('success', 'Signed in successfully.');
        navigate('dashboard');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#D62839]">
          <ShieldCheck className="h-4 w-4" />
          <span>Protected Account Access</span>
        </div>
        <h1 className="mt-2 font-display text-2xl font-bold text-[#14213D]">
          {mode === 'login'
            ? 'Sign In to LifeLink'
            : mode === 'register'
              ? 'Create LifeLink Account'
              : 'Reset Password'}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          {mode === 'login'
            ? 'Manage your donor profile, emergency requests, and contact inbox.'
            : mode === 'register'
              ? 'Join as a citizen, volunteer blood donor, or community coordinator.'
              : 'Enter your registered email to receive a password reset link.'}
        </p>

        {!supabaseConfigured && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900">
            Supabase authentication requires <code>SUPABASE_URL</code> and <code>SUPABASE_ANON_KEY</code> in your
            runtime Secrets. See the README for setup instructions.
          </div>
        )}

        <div className="mt-6 flex items-center gap-1 rounded-xl bg-[#F7F8FA] p-1 border border-slate-200">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`min-h-[38px] flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
              mode === 'login' ? 'bg-white text-[#14213D] shadow-xs' : 'text-slate-600 hover:text-[#14213D]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`min-h-[38px] flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
              mode === 'register' ? 'bg-white text-[#14213D] shadow-xs' : 'text-slate-600 hover:text-[#14213D]'
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-semibold text-[#14213D]">Full Name *</label>
              <div className="relative mt-1.5">
                <UserPlus className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3 text-sm focus:border-[#D62839] focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#14213D]">Email Address *</label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3 text-sm focus:border-[#D62839] focus:outline-none"
              />
            </div>
          </div>

          {mode !== 'forgot' && (
            <div>
              <label className="block text-xs font-semibold text-[#14213D]">
                Password {mode === 'register' ? '(min 8 characters)' : ''} *
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={mode === 'register' ? 8 : 6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3 text-sm focus:border-[#D62839] focus:outline-none"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !supabaseConfigured}
            className="min-h-[44px] w-full rounded-xl bg-[#D62839] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B51D2D] disabled:opacity-50"
          >
            {loading
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : mode === 'register'
                  ? 'Create Account'
                  : 'Send Reset Link'}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between text-xs text-slate-600">
          {mode !== 'forgot' ? (
            <button type="button" onClick={() => setMode('forgot')} className="hover:text-[#D62839] underline">
              Forgot password?
            </button>
          ) : (
            <button type="button" onClick={() => setMode('login')} className="hover:text-[#D62839] underline">
              Back to Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
