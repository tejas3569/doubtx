import React from 'react';
import { Timer, Trash2, ShieldCheck, IndianRupee } from 'lucide-react';

export function PlatformRulesBanner({ compact = false }) {
  const rules = [
    {
      icon: Timer,
      title: '3-Hour Claim Limit',
      desc: 'Once an explainer claims a doubt, they must submit an answer within 3 hours — otherwise the claim auto-resets to Open.',
    },
    {
      icon: Trash2,
      title: '30-Hour Auto-Delete After Answer',
      desc: '30 hours after a question is answered, the question, explanation, chat & files auto-delete from the database (INR earnings stay recorded).',
    },
    {
      icon: ShieldCheck,
      title: 'Owner Delete & No Self-Claim',
      desc: 'Learners can delete their own non-completed doubts anytime. Explainers cannot claim their own questions.',
    },
    {
      icon: IndianRupee,
      title: '85% / 15% Transparent INR Split',
      desc: 'Explainers earn 85% net and DoubtX takes 15% (Simulated Payment Mode active until gateway verification is configured).',
    },
  ];

  if (compact) {
    return (
      <div className="rounded-2xl border border-[#6D001A]/70 bg-[#121214] p-4">
        <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#F2B8C6]">
          Important DoubtX Rules
        </div>
        <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {rules.map((r) => {
            const Icon = r.icon;
            return (
              <div
                key={r.title}
                className="flex min-w-0 items-start gap-2.5 rounded-xl border border-white/10 bg-[#000000] p-3"
              >
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#E85D75]" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white">{r.title}</div>
                  <p className="mt-0.5 text-[11px] leading-snug text-zinc-400">{r.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <section className="border-t border-white/10 bg-[#08080A] py-14 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#E85D75]">
            Platform Rules &amp; Data Policy
          </span>
          <h2 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
            Key Marketplace Timers &amp; Guarantees
          </h2>
          <p className="mt-2 text-sm text-zinc-400">
            Clear, automated rules keep DoubtX fast, fair, and clutter-free for every learner and explainer.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {rules.map((r) => {
            const Icon = r.icon;
            return (
              <div
                key={r.title}
                className="min-w-0 rounded-2xl border border-[#6D001A]/60 bg-[#121214] p-5"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#6D001A] text-white">
                  <Icon className="h-4 w-4" />
                </div>
                <h3 className="mt-4 text-sm font-bold text-white">{r.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{r.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
