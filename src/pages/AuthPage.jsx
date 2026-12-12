import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Lock, User, Sparkles, ShieldAlert, CheckCircle2, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { BrandLogo } from '../components/common/BrandLogo';

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') || 'login';
  const nextPath = searchParams.get('next') || '';

  const [mode, setMode] = useState(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('learner');
  const [bio, setBio] = useState('');
  const [expertise, setExpertise] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const { login, register, sendPasswordReset, loginDemoPreset, isLiveFirebase } = useAuth();
  const { subjects } = useMarketplace();
  const navigate = useNavigate();

  const toggleExpertise = (name) => {
    setExpertise((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const redirectAfterAuth = (userRole, isAdmin) => {
    if (nextPath) return navigate(nextPath);
    if (isAdmin) return navigate('/admin');
    if (userRole === 'explainer') return navigate('/explainer');
    return navigate('/learner');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      if (mode === 'forgot') {
        const msg = await sendPasswordReset(email);
        setInfo(msg);
      } else if (mode === 'register') {
        if (password.length < 6) throw new Error('Password must be at least 6 characters.');
        const user = await register({ displayName, email, password, role, expertise, bio });
        redirectAfterAuth(user.role, false);
      } else {
        const user = await login(email, password);
        redirectAfterAuth(user?.role || 'learner', user?.isAdmin);
      }
    } catch (err) {
      setError(err?.message || 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleQuickDemo = (uid) => {
    const user = loginDemoPreset(uid);
    if (user) redirectAfterAuth(user.role, user.isAdmin);
  };

  return (
    <div className="min-h-[85vh] bg-[#000000] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-12">
        {/* Left Auth Card */}
        <div className="rounded-3xl border border-white/15 bg-[#121214] p-7 shadow-2xl sm:p-10 lg:col-span-7">
          <BrandLogo showTagline />

          <div className="mt-6 flex gap-2 rounded-xl bg-[#000000] p-1 border border-white/10">
            {[
              { id: 'login', label: 'Sign In' },
              { id: 'register', label: 'Create Account' },
              { id: 'forgot', label: 'Reset Password' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMode(tab.id);
                  setError('');
                  setInfo('');
                }}
                className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
                  mode === tab.id
                    ? 'bg-[#6D001A] text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="mt-5 flex items-start gap-2 rounded-xl border border-[#6D001A] bg-[#6D001A]/25 p-3 text-xs text-rose-100">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#E85D75]" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="mt-5 flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{info}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">Full Name</label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Aarav Kulkarni"
                    className="w-full rounded-xl border border-white/15 bg-[#000000] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-zinc-600 focus:border-[#E85D75] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">Email Address</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full rounded-xl border border-white/15 bg-[#000000] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-zinc-600 focus:border-[#E85D75] focus:outline-none"
                />
              </div>
            </div>

            {mode !== 'forgot' && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full rounded-xl border border-white/15 bg-[#000000] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-zinc-600 focus:border-[#E85D75] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {mode === 'register' && (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Select Your Platform Role
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { value: 'learner', title: 'Learner', sub: 'Ask & Pay' },
                      { value: 'explainer', title: 'Explainer', sub: 'Claim & Earn' },
                      { value: 'both', title: 'Both', sub: 'Ask & Explain' },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setRole(opt.value)}
                        className={`rounded-xl border p-3 text-left transition ${
                          role === opt.value
                            ? 'border-[#6D001A] bg-[#6D001A] text-white'
                            : 'border-white/10 bg-[#000000] text-zinc-400 hover:border-white/25'
                        }`}
                      >
                        <div className="text-xs font-bold">{opt.title}</div>
                        <div className={`text-[11px] ${role === opt.value ? 'text-[#F2B8C6]' : 'text-zinc-500'}`}>
                          {opt.sub}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {['explainer', 'both'].includes(role) && (
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                      Subject Expertise
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {subjects.filter((s) => s.active).map((sub) => {
                        const selected = expertise.includes(sub.name);
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => toggleExpertise(sub.name)}
                            className={`rounded-full border px-3 py-1 text-xs transition ${
                              selected
                                ? 'border-[#6D001A] bg-[#6D001A] font-semibold text-white'
                                : 'border-white/15 bg-[#000000] text-zinc-300 hover:border-white/30'
                            }`}
                          >
                            {sub.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Short Bio (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Academic background or topics you specialize in..."
                    className="w-full rounded-xl border border-white/15 bg-[#000000] p-3 text-sm text-white placeholder:text-zinc-600 focus:border-[#E85D75] focus:outline-none"
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#6D001A] py-3 text-sm font-bold text-white shadow-[0_8px_24px_rgba(109,0,26,0.45)] transition hover:bg-[#8A0826] disabled:opacity-60"
            >
              {busy
                ? 'Processing...'
                : mode === 'register'
                ? 'Create DoubtX Account'
                : mode === 'forgot'
                ? 'Send Password Reset Link'
                : 'Sign In to DoubtX'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        {/* Right Column: Security & Demo Quick Login */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-3xl border border-white/15 bg-[#121214] p-7">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F2B8C6]">
              <Sparkles className="h-4 w-4 text-[#E85D75]" />
              {isLiveFirebase ? 'Firebase Authentication Active' : 'Demo Sandbox Quick Switch'}
            </div>

            {isLiveFirebase ? (
              <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                DoubtX is connected to live Firebase Authentication. Email verification is
                sent upon registration, and admin privileges are granted solely via server
                custom claims.
              </p>
            ) : (
              <>
                <p className="mt-3 text-xs leading-relaxed text-zinc-400">
                  Firebase environment variables are not configured yet, so you can explore
                  every workflow using these clearly labeled sample sandbox accounts:
                </p>

                <div className="mt-5 space-y-3">
                  {[
                    {
                      uid: 'demo-learner-1',
                      name: 'Ananya Sharma',
                      badge: 'Learner + Explainer (Both)',
                      desc: 'View uploaded doubts, review submitted explanations, approve simulated payouts.',
                    },
                    {
                      uid: 'demo-explainer-1',
                      name: 'Vikramaditya Rao',
                      badge: 'Verified Explainer',
                      desc: 'Claim open doubts, submit written/video solutions, inspect INR earnings.',
                    },
                    {
                      uid: 'demo-admin-1',
                      name: 'Moderation Admin (Sandbox)',
                      badge: 'Demo Admin Only',
                      desc: 'Inspect user management, content moderation, reports, and subject management.',
                    },
                  ].map((acct) => (
                    <button
                      key={acct.uid}
                      type="button"
                      onClick={() => handleQuickDemo(acct.uid)}
                      className="w-full rounded-2xl border border-white/10 bg-[#000000] p-4 text-left transition hover:border-[#6D001A]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-white">{acct.name}</span>
                        <span className="rounded-full bg-[#6D001A] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                          {acct.badge}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-zinc-400">{acct.desc}</p>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
