import React, { useState } from 'react';
import { CheckCircle2, MailCheck, RotateCcw, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';

export function ProfilePage() {
  const { currentUser, updateProfile, triggerEmailVerification, isLiveFirebase } = useAuth();
  const { subjects, actions } = useMarketplace();

  const [displayName, setDisplayName] = useState(currentUser?.displayName || '');
  const [role, setRole] = useState(currentUser?.role || 'learner');
  const [bio, setBio] = useState(currentUser?.bio || '');
  const [expertise, setExpertise] = useState(currentUser?.expertise || []);
  const [savedMsg, setSavedMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const toggleExpertise = (name) => {
    setExpertise((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      await updateProfile({ displayName, role, bio, expertise });
      setSavedMsg('Profile settings saved successfully.');
    } finally {
      setSaving(false);
    }
  };

  const handleVerify = async () => {
    const msg = await triggerEmailVerification();
    setSavedMsg(msg);
  };

  return (
    <div className="min-h-screen bg-[#000000] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#F2B8C6]">
            Account Settings
          </span>
          <h1 className="mt-1 text-3xl font-extrabold text-white">Profile &amp; Role Preferences</h1>
        </div>

        {savedMsg && (
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-200">
            <CheckCircle2 className="h-4 w-4" />
            {savedMsg}
          </div>
        )}

        <form
          onSubmit={handleSave}
          className="space-y-6 rounded-3xl border border-white/10 bg-[#121214] p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#000000] p-4">
            <div>
              <div className="text-xs text-zinc-400">Registered Email</div>
              <div className="text-sm font-semibold text-white">{currentUser.email}</div>
            </div>
            {currentUser.emailVerified ? (
              <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                Email Verified
              </span>
            ) : (
              <button
                type="button"
                onClick={handleVerify}
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/25"
              >
                <MailCheck className="h-3.5 w-3.5" /> Verify Email
              </button>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Display Name
            </label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#000000] px-4 py-2.5 text-sm text-white focus:border-[#6D001A] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Platform Role
            </label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: 'learner', label: 'Learner' },
                { id: 'explainer', label: 'Explainer' },
                { id: 'both', label: 'Both' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRole(opt.id)}
                  className={`rounded-xl border py-2.5 text-xs font-bold transition ${
                    role === opt.id
                      ? 'border-[#6D001A] bg-[#6D001A] text-white'
                      : 'border-white/10 bg-[#000000] text-zinc-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Bio
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#000000] p-3 text-sm text-white focus:border-[#6D001A] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-300">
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
                        : 'border-white/15 bg-[#000000] text-zinc-300'
                    }`}
                  >
                    {sub.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
            {!isLiveFirebase ? (
              <button
                type="button"
                onClick={() => {
                  actions.resetSandbox();
                  setSavedMsg('Demo sandbox data reset to initial sample state.');
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-xs text-zinc-400 hover:border-amber-400 hover:text-amber-300"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Sandbox Data
              </button>
            ) : (
              <span />
            )}

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full bg-[#6D001A] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#8A0826]"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
