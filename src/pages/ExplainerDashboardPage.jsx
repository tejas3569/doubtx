import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  IndianRupee,
  Star,
  Clock,
  CheckCircle2,
  Lock,
  ArrowRight,
  Award,
  Sparkles,
  BrainCircuit,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { ClaimCountdownBadge } from '../components/common/ClaimCountdownBadge';
import { RetentionCountdownBadge } from '../components/common/RetentionCountdownBadge';
import { PlatformRulesBanner } from '../components/common/PlatformRulesBanner';
import { aiRecommendExplainers } from '../services/aiArchitecture';
import { formatDate, formatINR } from '../utils/formatters';

export function ExplainerDashboardPage() {
  const { currentUser } = useAuth();
  const { questions, answers, transactions, reviews, loading, error, refresh, actions } = useMarketplace();
  const [aiNote, setAiNote] = useState('');
  const [claimingId, setClaimingId] = useState('');
  const [errMsg, setErrMsg] = useState('');
  const navigate = useNavigate();

  const ownOpenQuestionsCount = questions.filter(
    (q) => q.status === 'open' && q.learnerId === currentUser.uid
  ).length;
  const availableQuestions = questions.filter(
    (q) => q.status === 'open' && q.learnerId !== currentUser.uid
  );
  const myClaimed = questions.filter((q) => q.assignedExplainerId === currentUser.uid);
  const inProgress = myClaimed.filter((q) =>
    ['claimed', 'in_progress', 'revision_requested'].includes(q.status)
  );
  const mySubmittedAnswers = answers.filter((a) => a.explainerId === currentUser.uid);
  const completedWork = myClaimed.filter((q) => q.status === 'completed');
  const myTransactions = transactions.filter((t) => t.explainerId === currentUser.uid);
  const myReviews = reviews.filter((r) => r.explainerId === currentUser.uid);

  const totalNetEarnings = myTransactions.reduce(
    (sum, t) => sum + Number(t.explainerEarnings || 0),
    0
  );

  const handleClaim = async (questionId) => {
    setClaimingId(questionId);
    setErrMsg('');
    try {
      await actions.claimQuestion(questionId);
      navigate(`/questions/${questionId}`);
    } catch (err) {
      setErrMsg(err?.message || 'Unable to claim.');
    } finally {
      setClaimingId('');
    }
  };

  const handleAiMatchStub = async () => {
    const res = await aiRecommendExplainers('explainer-feed');
    setAiNote(res.message);
  };

  return (
    <div className="min-h-screen bg-[#000000] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-8">
        {/* Header */}
        <div className="flex flex-col justify-between gap-5 rounded-3xl border border-white/10 bg-gradient-to-br from-[#141417] to-[#000000] p-7 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#6D001A]/30 px-3 py-1 text-xs font-semibold text-[#F2B8C6]">
              <Sparkles className="h-3.5 w-3.5" /> Explainer Workspace
            </span>
            <h1 className="mt-3 text-2xl font-extrabold text-white sm:text-3xl">
              {currentUser.displayName}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="text-xs text-zinc-400">Subject Expertise:</span>
              {(currentUser.expertise || []).length === 0 ? (
                <Link to="/profile" className="text-xs text-[#F2B8C6] underline">
                  Add expertise subjects
                </Link>
              ) : (
                currentUser.expertise.map((sub) => (
                  <span
                    key={sub}
                    className="rounded-full border border-[#6D001A] bg-[#6D001A]/20 px-2.5 py-0.5 text-[11px] font-medium text-[#F2B8C6]"
                  >
                    {sub}
                  </span>
                ))
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/profile"
              className="rounded-full border border-white/15 px-5 py-2.5 text-sm font-medium text-white hover:border-[#6D001A]"
            >
              Manage Expertise
            </Link>
            <Link
              to="/marketplace"
              className="inline-flex items-center gap-2 rounded-full bg-[#6D001A] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#8A0826]"
            >
              Browse Marketplace <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {errMsg && (
          <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
            {errMsg}
          </div>
        )}

        <PlatformRulesBanner compact />

        {/* Earnings & Performance KPIs */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#6D001A] bg-[#121214] p-5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Simulated Earnings</span>
              <IndianRupee className="h-4 w-4 text-[#F2B8C6]" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-[#F2B8C6]">
              {formatINR(Math.max(totalNetEarnings, Number(currentUser.totalEarnings || 0)))}
            </div>
            <div className="mt-1 text-[11px] text-zinc-500">85% net share (15% platform fee)</div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#121214] p-5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Questions In Progress</span>
              <Clock className="h-4 w-4 text-sky-400" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-white">{inProgress.length}</div>
            <div className="mt-1 text-[11px] text-zinc-500">Active claimed doubts</div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#121214] p-5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Completed Work</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-white">{completedWork.length}</div>
            <div className="mt-1 text-[11px] text-zinc-500">Approved by learners</div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#121214] p-5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Reputation Rating</span>
              <Star className="h-4 w-4 text-[#F2B8C6]" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-white">
              {currentUser.ratingAvg ? `${currentUser.ratingAvg} ★` : 'New'}
            </div>
            <div className="mt-1 text-[11px] text-zinc-500">
              {myReviews.length || currentUser.reviewCount || 0} learner reviews
            </div>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left 8 Cols */}
          <div className="space-y-8 lg:col-span-8">
            {/* My Claimed & In Progress */}
            <div className="rounded-3xl border border-white/10 bg-[#121214] p-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <h2 className="text-lg font-bold text-white">
                  My Claimed Questions ({myClaimed.length})
                </h2>
              </div>
              {myClaimed.length === 0 ? (
                <p className="py-8 text-center text-xs text-zinc-500">
                  You have not claimed any questions yet. Claim one from Available Questions below.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {myClaimed.map((q) => (
                    <div
                      key={q.id}
                      className="rounded-2xl border border-white/10 bg-[#000000] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={q.status} />
                          <ClaimCountdownBadge
                            claimedAt={q.claimedAt}
                            status={q.status}
                            onExpired={refresh}
                          />
                          <RetentionCountdownBadge
                            answeredAt={q.answeredAt || q.completedAt}
                            status={q.status}
                            onExpired={refresh}
                          />
                          <span className="text-xs text-zinc-400">{q.subject}</span>
                        </div>
                        <span className="text-sm font-bold text-[#F2B8C6]">
                          {formatINR(q.offeredPrice)}
                        </span>
                      </div>
                      <h3 className="mt-2 text-base font-bold text-white">{q.title}</h3>
                      <div className="mt-3 flex items-center justify-between text-xs text-zinc-400">
                        <span>Learner: {q.learnerName} · Due {formatDate(q.deadline)}</span>
                        <Link
                          to={`/questions/${q.id}`}
                          className="font-semibold text-[#F2B8C6] hover:text-[#F2B8C6]"
                        >
                          Open Workspace →
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Available Open Questions */}
            <div className="rounded-3xl border border-white/10 bg-[#121214] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
                <h2 className="text-lg font-bold text-white">
                  Available Questions ({availableQuestions.length})
                </h2>
                <button
                  type="button"
                  onClick={refresh}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1 text-[11px] text-zinc-300 hover:border-[#6D001A]"
                >
                  <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} /> Refresh
                </button>
                <button
                  type="button"
                  onClick={handleAiMatchStub}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1 text-[11px] text-zinc-300 hover:border-[#6D001A]"
                >
                  <BrainCircuit className="h-3.5 w-3.5 text-[#F2B8C6]" /> Smart Match (Architecture Stub)
                </button>
              </div>
              {error && (
                <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                  {error}
                </div>
              )}
              {aiNote && <p className="mt-3 text-xs text-amber-300">{aiNote}</p>}

              <div className="mt-4 space-y-3">
                {availableQuestions.length === 0 ? (
                  <div className="py-8 text-center text-xs text-zinc-400">
                    <p>No claimable questions from other learners right now.</p>
                    {ownOpenQuestionsCount > 0 && (
                      <p className="mt-2 text-[#F2B8C6]">
                        You have {ownOpenQuestionsCount} open doubt{ownOpenQuestionsCount > 1 ? 's' : ''} in{' '}
                        <Link to="/marketplace" className="underline">Marketplace</Link> — self-claiming your own question is blocked, so test claiming from a second explainer account.
                      </p>
                    )}
                  </div>
                ) : (
                  availableQuestions.map((q) => (
                    <div
                      key={q.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#000000] p-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="rounded-md bg-white/10 px-2 py-0.5 text-zinc-200">
                            {q.subject}
                          </span>
                          <span className="text-zinc-400">{q.difficulty}</span>
                          <span className="text-zinc-400">· {q.expectedFormat}</span>
                        </div>
                        <Link
                          to={`/questions/${q.id}`}
                          className="mt-1.5 block text-sm font-bold text-white hover:text-[#F2B8C6]"
                        >
                          {q.title}
                        </Link>
                        <div className="mt-1 text-xs text-zinc-400">Due {formatDate(q.deadline)}</div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-base font-extrabold text-[#F2B8C6]">
                          {formatINR(q.offeredPrice)}
                        </span>
                        <button
                          type="button"
                          disabled={claimingId === q.id}
                          onClick={() => handleClaim(q.id)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#6D001A] px-4 py-2 text-xs font-bold text-white hover:bg-[#8A0826]"
                        >
                          <Lock className="h-3.5 w-3.5" />
                          {claimingId === q.id ? 'Claiming...' : 'Claim'}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Submitted Explanations */}
            <div className="rounded-3xl border border-white/10 bg-[#121214] p-6">
              <h2 className="text-lg font-bold text-white">Submitted Explanations</h2>
              <div className="mt-4 space-y-3">
                {mySubmittedAnswers.length === 0 ? (
                  <p className="py-6 text-center text-xs text-zinc-500">
                    No explanations submitted yet.
                  </p>
                ) : (
                  mySubmittedAnswers.map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#000000] p-4"
                    >
                      <div>
                        <div className="text-sm font-bold text-white">{a.title}</div>
                        <div className="mt-0.5 text-xs text-zinc-400">
                          {a.method.toUpperCase()} · Status: {a.status}
                        </div>
                      </div>
                      <Link
                        to={`/questions/${a.questionId}`}
                        className="text-xs font-semibold text-[#F2B8C6] hover:underline"
                      >
                        Open
                      </Link>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Right 4 Cols: Earnings Ledger & Ratings */}
          <div className="space-y-6 lg:col-span-4">
            <div className="rounded-3xl border border-white/10 bg-[#121214] p-6">
              <h2 className="text-base font-bold text-white">Earnings Overview (Simulated)</h2>
              <div className="mt-4 space-y-3">
                {myTransactions.length === 0 ? (
                  <p className="text-xs text-zinc-500">No completed payouts yet.</p>
                ) : (
                  myTransactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="rounded-2xl border border-white/10 bg-[#000000] p-3.5 text-xs"
                    >
                      <div className="font-semibold text-white line-clamp-1">{tx.questionTitle}</div>
                      <div className="mt-2 flex items-center justify-between text-zinc-400">
                        <span>Gross: {formatINR(tx.grossAmount)}</span>
                        <span>Fee: {formatINR(tx.platformCommission)}</span>
                        <span className="font-bold text-[#F2B8C6]">Net: {formatINR(tx.explainerEarnings)}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-[#121214] p-6">
              <h2 className="flex items-center gap-2 text-base font-bold text-white">
                <Award className="h-4 w-4 text-[#F2B8C6]" />
                Ratings &amp; Reviews
              </h2>
              <div className="mt-4 space-y-3">
                {myReviews.length === 0 ? (
                  <p className="text-xs text-zinc-500">No learner reviews yet.</p>
                ) : (
                  myReviews.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-2xl border border-white/10 bg-[#000000] p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-white">{r.learnerName}</span>
                        <span className="text-[#F2B8C6]">{'★'.repeat(r.rating)}</span>
                      </div>
                      <p className="mt-1.5 text-zinc-300">{r.comment}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
