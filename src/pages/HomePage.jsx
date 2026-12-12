import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  UploadCloud,
  Lock,
  Video,
  IndianRupee,
  CheckCircle2,
  Sparkles,
  BookOpen,
  ShieldCheck,
  ChevronDown,
  Star,
  Cpu,
  Code2,
  Sigma,
  Atom,
  FlaskConical,
  TrendingUp,
  Dna,
  BrainCircuit,
} from 'lucide-react';
import { SAMPLE_TESTIMONIALS, FAQ_ITEMS } from '../data/demoSeed';
import { useMarketplace } from '../context/MarketplaceContext';
import { AI_CAPABILITIES } from '../services/aiArchitecture';
import { formatINR } from '../utils/formatters';

const ICON_MAP = {
  Sigma,
  Code2,
  Atom,
  FlaskConical,
  TrendingUp,
  Dna,
  Cpu,
  BrainCircuit,
  BookOpen,
};

export function HomePage() {
  const { subjects, questions } = useMarketplace();
  const [openFaq, setOpenFaq] = useState(0);
  const navigate = useNavigate();

  const openQuestions = questions.filter((q) => q.status === 'open');
  const activeSubjects = subjects.filter((s) => s.active);

  return (
    <div className="bg-[#000000] text-white">
      {/* HERO SECTION: Pure Black (#000000) + Burgundy (#6D001A) Silk Glow + Crisp White (#FFFFFF) */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="pointer-events-none absolute -top-36 left-1/2 h-[520px] w-[780px] -translate-x-1/2 rounded-full bg-[#6D001A]/45 blur-[140px]" />

        <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 lg:px-8 lg:pb-28 lg:pt-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="animate-fade-up lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#6D001A] bg-[#6D001A]/35 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#F2B8C6]">
                <Sparkles className="h-3.5 w-3.5 text-[#E85D75]" />
                Ask. Explain. Earn.
              </div>

              <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl lg:leading-[1.08]">
                Every doubt deserves an{' '}
                <span className="bg-gradient-to-r from-[#FFFFFF] via-[#F2B8C6] to-[#E85D75] bg-clip-text text-transparent">
                  answer.
                </span>
              </h1>

              <p className="mt-6 max-w-2xl text-base leading-relaxed text-zinc-300 sm:text-lg">
                DoubtX is a peer-to-expert knowledge marketplace. Upload challenging
                questions, diagrams, or PDFs with an INR bounty — or claim open doubts in
                your area of mastery and earn by delivering crisp written or video explanations.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-4">
                <Link
                  to="/upload-doubt"
                  className="inline-flex items-center gap-2 rounded-full bg-[#6D001A] px-7 py-3.5 text-sm font-bold text-white shadow-[0_12px_34px_rgba(109,0,26,0.55)] transition hover:-translate-y-0.5 hover:bg-[#8A0826]"
                >
                  I Have a Doubt
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/marketplace"
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white px-7 py-3.5 text-sm font-bold text-[#000000] transition hover:bg-zinc-200"
                >
                  I Can Explain
                </Link>
              </div>

              <div className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t border-white/10 pt-7">
                <div>
                  <div className="text-2xl font-extrabold text-white">{openQuestions.length}</div>
                  <div className="text-xs text-zinc-400">Open Marketplace Doubts</div>
                </div>
                <div>
                  <div className="text-2xl font-extrabold text-[#F2B8C6]">85%</div>
                  <div className="text-xs text-zinc-400">Explainer Net Payout</div>
                </div>
                <div>
                  <div className="text-2xl font-extrabold text-white">Atomic</div>
                  <div className="text-xs text-zinc-400">1-to-1 Claim Locking</div>
                </div>
              </div>
            </div>

            {/* Right Interactive Preview Card */}
            <div className="lg:col-span-5">
              <div className="animate-float-slow rounded-3xl border border-[#6D001A]/70 bg-gradient-to-b from-[#161619] to-[#08080A] p-6 shadow-[0_24px_80px_rgba(109,0,26,0.28)]">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#F2B8C6]">
                    Live Marketplace Preview (Sample)
                  </span>
                  <span className="rounded-full bg-[#6D001A] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    Atomic Claim Ready
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  {openQuestions.slice(0, 3).map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => navigate(`/questions/${q.id}`)}
                      className="w-full rounded-2xl border border-white/10 bg-[#000000]/80 p-4 text-left transition hover:border-[#6D001A] hover:bg-[#121214]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-medium text-zinc-200">
                          {q.subject}
                        </span>
                        <span className="text-sm font-bold text-[#F2B8C6]">
                          {formatINR(q.offeredPrice)}
                        </span>
                      </div>
                      <h3 className="mt-2 line-clamp-1 text-sm font-semibold text-white">
                        {q.title}
                      </h3>
                      <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-400">
                        <span>{q.difficulty} · {q.expectedFormat}</span>
                        <span>Due {q.deadline}</span>
                      </div>
                    </button>
                  ))}
                </div>

                <Link
                  to="/marketplace"
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-[#6D001A] bg-[#6D001A]/30 py-2.5 text-xs font-semibold text-white transition hover:bg-[#6D001A]"
                >
                  Explore Full Question Marketplace
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS: Crisp Pure White (#FFFFFF) Section with Burgundy (#6D001A) & Black (#000000) */}
      <section id="how-it-works" className="bg-[#FFFFFF] py-20 text-[#000000]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#6D001A]">
              Workflow
            </span>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">
              How DoubtX Works
            </h2>
            <p className="mt-3 text-base text-zinc-600">
              Built to eliminate duplicate effort and guarantee structured clarity from question to verified explanation.
            </p>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-4">
            {[
              {
                step: '01',
                icon: UploadCloud,
                title: 'Post Your Doubt',
                desc: 'Describe your problem, attach images or PDFs, choose written or video format, and set an INR bounty.',
              },
              {
                step: '02',
                icon: Lock,
                title: 'Atomic Claiming',
                desc: 'One qualified explainer claims your question exclusively via atomic database locking — zero overlap.',
              },
              {
                step: '03',
                icon: Video,
                title: 'Structured Explanation',
                desc: 'Receive step-by-step written proofs with attachments or a recorded video walkthrough.',
              },
              {
                step: '04',
                icon: IndianRupee,
                title: 'Review & Release',
                desc: 'Request revisions if needed, approve the explanation, rate clarity, and settle the simulated payout.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="group rounded-3xl border border-zinc-200 bg-[#F7F5F6] p-7 shadow-sm transition hover:-translate-y-1 hover:border-[#6D001A]/40 hover:bg-white hover:shadow-xl"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#6D001A] text-white shadow-md">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-display text-sm font-extrabold text-zinc-300 transition group-hover:text-[#6D001A]">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-[#000000]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* DUAL BENEFITS SECTION: White & Light Grey Learner Card vs Black & Burgundy Explainer Card */}
      <section className="bg-[#F7F5F6] py-20 text-[#000000]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-2">
            {/* Learners */}
            <div className="rounded-3xl border border-zinc-200 bg-white p-8 shadow-sm sm:p-10">
              <span className="inline-block rounded-full bg-[#000000] px-3.5 py-1 text-xs font-semibold text-white">
                For Learners
              </span>
              <h3 className="mt-4 text-2xl font-extrabold sm:text-3xl">
                Unblock complex topics faster, on your terms.
              </h3>
              <ul className="mt-6 space-y-4">
                {[
                  'Upload text, crisp problem screenshots, or multi-page PDF handouts.',
                  'Set your own INR offer price, deadline, and preferred explanation format.',
                  'Track live status from Open → Claimed → Submitted → Completed.',
                  'Message your assigned explainer directly and request revisions before approval.',
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-3 text-sm text-zinc-700">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#6D001A]" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              <Link
                to="/upload-doubt"
                className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#000000] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#6D001A]"
              >
                Upload a Doubt <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {/* Explainers */}
            <div className="rounded-3xl border border-[#6D001A] bg-[#000000] p-8 text-white shadow-[0_20px_60px_rgba(109,0,26,0.2)] sm:p-10">
              <span className="inline-block rounded-full bg-[#6D001A] px-3.5 py-1 text-xs font-semibold text-white">
                For Explainers
              </span>
              <h3 className="mt-4 text-2xl font-extrabold sm:text-3xl">
                Turn deep subject mastery into reliable earnings.
              </h3>
              <ul className="mt-6 space-y-4">
                {[
                  'Filter marketplace doubts by subject, INR bounty, difficulty, and format.',
                  'Claim questions with zero competition once locked to your dashboard.',
                  'Submit step-by-step written solutions or upload recorded video walk-throughs.',
                  'Build verified 5-star reputation and track gross vs. net earnings transparently.',
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-3 text-sm text-zinc-300">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#E85D75]" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              <Link
                to="/marketplace"
                className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#6D001A] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#8A0826]"
              >
                Browse Open Doubts <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* POPULAR SUBJECT CATEGORIES: Black (#000000) + Burgundy (#6D001A) */}
      <section id="categories" className="border-t border-white/10 bg-[#000000] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#E85D75]">
                Domains
              </span>
              <h2 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">
                Popular Subject Categories
              </h2>
            </div>
            <Link
              to="/marketplace"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#F2B8C6] hover:text-white"
            >
              View all in Marketplace <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {activeSubjects.map((sub) => {
              const Icon = ICON_MAP[sub.icon] || BookOpen;
              return (
                <Link
                  key={sub.id}
                  to={`/marketplace?subject=${encodeURIComponent(sub.name)}`}
                  className="group rounded-2xl border border-white/10 bg-[#121214] p-6 transition hover:-translate-y-1 hover:border-[#6D001A]"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#6D001A]/35 text-[#F2B8C6] transition group-hover:bg-[#6D001A] group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-white">{sub.name}</h3>
                  <p className="mt-1 text-xs text-zinc-400">
                    Explore open doubts &amp; experts
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* FUTURE AI ARCHITECTURE TRANSPARENCY */}
      <section className="border-t border-white/10 bg-[#0A0A0C] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#6D001A] bg-[#6D001A]/25 px-3 py-1 text-xs font-medium text-[#F2B8C6]">
                <BrainCircuit className="h-3.5 w-3.5 text-[#E85D75]" />
                Roadmap Architecture (Not Yet Connected to Live AI)
              </div>
              <h2 className="mt-3 text-2xl font-extrabold text-white">
                Prepared for Future AI Intelligence
              </h2>
            </div>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {AI_CAPABILITIES.map((cap) => (
              <div key={cap.id} className="rounded-2xl border border-white/10 bg-[#000000] p-5">
                <span className="rounded-full bg-zinc-900 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  Architecture Ready
                </span>
                <h3 className="mt-3 text-sm font-bold text-white">{cap.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{cap.description}</p>
                <div className="mt-3 font-mono text-[10px] text-zinc-500">{cap.endpointContract}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SAMPLE TESTIMONIALS: White (#FFFFFF) Section with Burgundy (#6D001A) Stars */}
      <section className="bg-[#FFFFFF] py-20 text-[#000000]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#6D001A] px-3 py-1 text-xs font-semibold text-white">
                <ShieldCheck className="h-3.5 w-3.5" /> Clearly Identified Sample Content
              </span>
              <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">
                Community Experiences (Sample Preview)
              </h2>
            </div>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {SAMPLE_TESTIMONIALS.map((t) => (
              <div
                key={t.id}
                className="flex flex-col justify-between rounded-3xl border border-zinc-200 bg-[#F7F5F6] p-7 shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex gap-1 text-[#6D001A]">
                      {Array.from({ length: t.rating }).map((_, idx) => (
                        <Star key={idx} className="h-4 w-4 fill-current" />
                      ))}
                    </div>
                    <span className="rounded-full border border-zinc-300 bg-white px-2.5 py-0.5 text-[10px] font-semibold text-zinc-600">
                      SAMPLE
                    </span>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-zinc-700">“{t.quote}”</p>
                </div>
                <div className="mt-6 border-t border-zinc-200 pt-4">
                  <div className="text-sm font-bold text-[#000000]">{t.name}</div>
                  <div className="text-xs text-zinc-600">
                    {t.role} · <span className="font-medium text-[#6D001A]">{t.subject}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ SECTION: Black (#000000) */}
      <section id="faq" className="border-t border-white/10 bg-[#000000] py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#E85D75]">
              FAQ
            </span>
            <h2 className="mt-2 text-3xl font-extrabold text-white">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="mt-10 space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className={`overflow-hidden rounded-2xl border transition ${
                    isOpen ? 'border-[#6D001A] bg-[#121214]' : 'border-white/10 bg-[#0E0E10]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left"
                  >
                    <span className="text-sm font-semibold text-white">{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#E85D75] transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-white/5 px-6 pb-5 pt-3 text-sm leading-relaxed text-zinc-300">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
