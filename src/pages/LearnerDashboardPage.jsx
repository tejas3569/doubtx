import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusCircle,
  Clock,
  CheckCircle2,
  FileText,
  Bell,
  Users,
  IndianRupee,
  ArrowRight,
  MailCheck,
  Sparkles,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { ClaimCountdownBadge } from '../components/common/ClaimCountdownBadge';
import { RetentionCountdownBadge } from '../components/common/RetentionCountdownBadge';
import { PlatformRulesBanner } from '../components/common/PlatformRulesBanner';
import { formatDate, formatDateTime, formatINR } from '../utils/formatters';

export function LearnerDashboardPage() {
  const { currentUser, triggerEmailVerification } = useAuth();
  const { questions, answers, transactions, notifications, users, loading, error, refresh, actions } = useMarketplace();
  const [tab, setTab] = useState('all');
  const [verifyMsg, setVerifyMsg] = useState('');
  const [confirmDeleteQuestion, setConfirmDeleteQuestion] = useState(null);
  const [deletingId, setDeletingId] = useState('');
  const [actionNotice, setActionNotice] = useState('');

  const myQuestions = questions.filter((q) => q.learnerId === currentUser.uid);
  const inProgress = myQuestions.filter((q) =>
    ['claimed', 'in_progress', 'submitted', 'revision_requested'].includes(q.status)
  );
  const completed = myQuestions.filter((q) => q.status === 'completed');
  const submittedAnswers = answers.filter((a) => a.learnerId === currentUser.uid);
  const myTransactions = transactions.filter((t) => t.learnerId === currentUser.uid);
  const myNotifs = notifications.filter((n) => n.userId === currentUser.uid);
  const availableExplainers = users.filter(
    (u) => ['explainer', 'both'].includes(u.role) && u.status === 'active'
  );

  const filteredQuestions =
    tab === 'in_progress'
      ? inProgress
      : tab === 'completed'
      ? completed
      : tab === 'open'
      ? myQuestions.filter((q) => q.status === 'open')
      : myQuestions;

  const handleVerify = async () => {
    const msg = await triggerEmailVerification();
    setVerifyMsg(msg);
  };

  return (
    <div className="min-h-screen bg-[#000000] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-8">
        {/* Welcome Header */}
        <div className="flex flex-col justify-between gap-5 rounded-3xl border border-white/10 bg-gradient-to-br from-[#141417] to-[#000000] p-7 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#6D001A]/30 px-3 py-1 text-xs font-semibold text-[#F2B8C6]">
              <Sparkles className="h-3.5 w-3.5" /> Learner Dashboard
            </span>
            <h1 className="mt-3 text-2xl font-extrabold text-white sm:text-3xl">
              Welcome back, {currentUser.displayName}
            </h1>
            <p className="mt-1 text-sm text-zinc-400">
              {currentUser.email} · Role: <span className="uppercase text-zinc-200">{currentUser.role}</span>
              {!currentUser.emailVerified && (
                <button
                  type="button"
                  onClick={handleVerify}
                  className="ml-3 inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-300 hover:bg-amber-500/20"
                >
                  <MailCheck className="h-3 w-3" /> Verify Email
                </button>
              )}
            </p>
            {verifyMsg && <p className="mt-2 text-xs text-emerald-300">{verifyMsg}</p>}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={refresh}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-zinc-200 transition hover:border-[#6D001A]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <Link
              to="/profile"
              className="rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-medium text-white transition hover:border-[#6D001A]"
            >
              Edit Profile
            </Link>
            <Link
              to="/upload-doubt"
              className="inline-flex items-center gap-2 rounded-full bg-[#6D001A] px-6 py-2.5 text-sm font-bold text-white shadow-[0_6px_20px_rgba(109,0,26,0.45)] transition hover:bg-[#8A0826]"
            >
              <PlusCircle className="h-4 w-4" />
              Upload New Doubt
            </Link>
          </div>
        </div>

        {error && (
          <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
            {error}
          </div>
        )}

        {actionNotice && (
          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-200">
            {actionNotice}
          </div>
        )}

        <PlatformRulesBanner compact />

        {/* Summary KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Uploaded Questions', value: myQuestions.length, icon: FileText },
            { label: 'Questions In Progress', value: inProgress.length, icon: Clock },
            { label: 'Completed Doubts', value: completed.length, icon: CheckCircle2 },
            {
              label: 'Simulated Spend',
              value: formatINR(myTransactions.reduce((s, t) => s + Number(t.grossAmount || 0), 0)),
              icon: IndianRupee,
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="rounded-2xl border border-white/10 bg-[#121214] p-5"
              >
                <div className="flex items-center justify-between text-zinc-400">
                  <span className="text-xs font-medium">{stat.label}</span>
                  <Icon className="h-4 w-4 text-[#F2B8C6]" />
                </div>
                <div className="mt-2 text-2xl font-extrabold text-white">{stat.value}</div>
              </div>
            );
          })}
        </div>

        {/* Main 2-column grid */}
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left 8 cols: My Uploaded Questions + Submitted Explanations */}
          <div className="space-y-8 lg:col-span-8">
            <div className="rounded-3xl border border-white/10 bg-[#121214] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                <h2 className="text-lg font-bold text-white">My Uploaded Questions</h2>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'all', label: `All (${myQuestions.length})` },
                    { id: 'open', label: 'Open' },
                    { id: 'in_progress', label: `In Progress (${inProgress.length})` },
                    { id: 'completed', label: `Completed (${completed.length})` },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTab(t.id)}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                        tab === t.id
                          ? 'bg-[#6D001A] text-white'
                          : 'bg-white/5 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredQuestions.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-sm text-zinc-400">No doubts in this view yet.</p>
                  <Link
                    to="/upload-doubt"
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#6D001A] px-5 py-2 text-xs font-bold text-white"
                  >
                    Post Your First Doubt <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {filteredQuestions.map((q) => (
                    <div
                      key={q.id}
                      className="rounded-2xl border border-white/10 bg-[#000000] p-4 transition hover:border-[#6D001A]"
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
                      <h3 className="mt-2.5 text-base font-bold text-white">{q.title}</h3>
                      <p className="mt-1 line-clamp-2 text-xs text-zinc-400">{q.description}</p>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/5 pt-3 text-xs text-zinc-400">
                        <div>
                          {q.assignedExplainerName ? (
                            <span>
                              Assigned Explainer:{' '}
                              <strong className="text-white">{q.assignedExplainerName}</strong>
                            </span>
                          ) : (
                            <span>Waiting for an explainer to claim</span>
                          )}
                          <span className="mx-2">·</span>
                          <span>Due {formatDate(q.deadline)}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          {q.status !== 'completed' && (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteQuestion(q)}
                              className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-[11px] font-semibold text-rose-300 transition hover:border-rose-400 hover:bg-rose-500/20"
                            >
                              <Trash2 className="h-3 w-3" /> Delete
                            </button>
                          )}
                          <Link
                            to={`/questions/${q.id}`}
                            className="inline-flex items-center gap-1 font-semibold text-[#F2B8C6] hover:text-white"
                          >
                            Open Thread &amp; Review <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Submitted Explanations */}
            <div className="rounded-3xl border border-white/10 bg-[#121214] p-6">
              <h2 className="text-lg font-bold text-white">Submitted Explanations</h2>
              <div className="mt-4 space-y-3">
                {submittedAnswers.length === 0 ? (
                  <p className="py-6 text-center text-xs text-zinc-500">
                    Explanations delivered by explainers will appear here for your review.
                  </p>
                ) : (
                  submittedAnswers.map((ans) => (
                    <div
                      key={ans.id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-[#000000] p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-full bg-[#6D001A]/30 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[#F2B8C6]">
                            {ans.method}
                          </span>
                          <span className="text-xs text-zinc-400">by {ans.explainerName}</span>
                        </div>
                        <div className="mt-1.5 text-sm font-bold text-white">{ans.title}</div>
                        <div className="mt-0.5 text-xs text-zinc-400">
                          Status: <span className="capitalize text-zinc-200">{ans.status.replace('_', ' ')}</span>
                        </div>
                      </div>
                      <Link
                        to={`/questions/${ans.questionId}`}
                        className="shrink-0 rounded-full border border-[#6D001A] bg-[#6D001A]/20 px-4 py-2 text-xs font-semibold text-[#F2B8C6] hover:bg-[#6D001A]/35"
                      >
                        View Explanation
                      </Link>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Payment History */}
            <div className="min-w-0 rounded-3xl border border-white/10 bg-[#121214] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-white">Payment History (Simulated Mode)</h2>
                <span className="shrink-0 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
                  Development Simulation
                </span>
              </div>
              <div className="mt-4">
                {myTransactions.length === 0 ? (
                  <p className="py-6 text-center text-xs text-zinc-500">
                    No settled transactions yet. Approve an explanation to simulate INR escrow release.
                  </p>
                ) : (
                  <>
                    <div className="space-y-3 sm:hidden">
                      {myTransactions.map((tx) => (
                        <div key={tx.id} className="rounded-2xl border border-white/10 bg-[#000000] p-4 text-xs">
                          <div className="break-words font-semibold text-white">{tx.questionTitle}</div>
                          <div className="mt-2 flex items-center justify-between">
                            <span className="font-bold text-[#F2B8C6]">{formatINR(tx.grossAmount)}</span>
                            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-300">
                              {tx.status}
                            </span>
                          </div>
                          <div className="mt-1.5 flex items-center justify-between text-[11px] text-zinc-400">
                            <span>Fee: {formatINR(tx.platformCommission)}</span>
                            <span>{formatDate(tx.createdAt)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="hidden overflow-x-auto sm:block">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-white/10 text-zinc-400">
                          <tr>
                            <th className="py-2.5 pr-4">Question</th>
                            <th className="py-2.5 pr-4">Offer (INR)</th>
                            <th className="py-2.5 pr-4">Platform Fee</th>
                            <th className="py-2.5 pr-4">Status</th>
                            <th className="py-2.5">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5 text-zinc-200">
                          {myTransactions.map((tx) => (
                            <tr key={tx.id}>
                              <td className="py-3 pr-4 font-medium">{tx.questionTitle}</td>
                              <td className="py-3 pr-4 font-bold text-[#F2B8C6]">{formatINR(tx.grossAmount)}</td>
                              <td className="py-3 pr-4 text-zinc-400">{formatINR(tx.platformCommission)}</td>
                              <td className="py-3 pr-4">
                                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-300">
                                  {tx.status}
                                </span>
                              </td>
                              <td className="py-3 text-zinc-400">{formatDate(tx.createdAt)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right 4 cols: Available Explainers Status & Notifications */}
          <div className="space-y-6 lg:col-span-4">
            {/* Available Explainers */}
            <div className="rounded-3xl border border-white/10 bg-[#121214] p-6">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-bold text-white">
                  <Users className="h-4 w-4 text-[#F2B8C6]" />
                  Available Explainers
                </h2>
                <span className="text-xs text-emerald-400">{availableExplainers.length} active</span>
              </div>
              <div className="mt-4 space-y-3">
                {availableExplainers.map((exp) => (
                  <div
                    key={exp.uid}
                    className="rounded-2xl border border-white/5 bg-[#000000] p-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-white">{exp.displayName}</span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        Available
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-zinc-400">
                      Rating: ★ {exp.ratingAvg || 'New'} ({exp.reviewCount || 0} reviews)
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {(exp.expertise || []).slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-white/5 px-2 py-0.5 text-[10px] text-zinc-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Notifications */}
            <div className="rounded-3xl border border-white/10 bg-[#121214] p-6">
              <h2 className="flex items-center gap-2 text-base font-bold text-white">
                <Bell className="h-4 w-4 text-[#F2B8C6]" />
                Recent Notifications
              </h2>
              <div className="mt-4 space-y-2.5">
                {myNotifs.length === 0 ? (
                  <p className="text-xs text-zinc-500">All caught up.</p>
                ) : (
                  myNotifs.slice(0, 6).map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => actions.markNotificationRead(n.id)}
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        n.read
                          ? 'border-white/5 bg-[#000000] text-zinc-400'
                          : 'border-[#6D001A] bg-[#6D001A]/20 text-white'
                      }`}
                    >
                      <div className="text-xs font-semibold">{n.title}</div>
                      <div className="mt-0.5 text-[11px] text-zinc-400">{n.message}</div>
                      <div className="mt-1 text-[10px] text-zinc-500">{formatDateTime(n.createdAt)}</div>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Delete Question Confirmation Modal */}
        {confirmDeleteQuestion && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
            <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#121214] p-6 shadow-2xl">
              <h3 className="text-lg font-bold text-white">Delete Shared Question?</h3>
              <p className="mt-2 break-words text-xs leading-relaxed text-zinc-400">
                Are you sure you want to delete{' '}
                <strong className="text-white">“{confirmDeleteQuestion.title}”</strong>? This removes only this question and its attachments cleanly without affecting other questions or database records.
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteQuestion(null)}
                  className="rounded-full border border-white/15 px-4 py-2 text-xs font-medium text-zinc-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deletingId === confirmDeleteQuestion.id}
                  onClick={async () => {
                    const target = confirmDeleteQuestion;
                    setDeletingId(target.id);
                    try {
                      await actions.deleteQuestion(target.id);
                      setConfirmDeleteQuestion(null);
                      setActionNotice(`Deleted "${target.title}" cleanly.`);
                    } catch (err) {
                      setConfirmDeleteQuestion(null);
                      setActionNotice(err?.message || 'Unable to delete question.');
                    } finally {
                      setDeletingId('');
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-5 py-2 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-60"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {deletingId === confirmDeleteQuestion.id ? 'Deleting...' : 'Confirm Delete'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
