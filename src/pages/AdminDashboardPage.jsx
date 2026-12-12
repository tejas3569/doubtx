import React, { useState } from 'react';
import {
  Users,
  FileQuestion,
  CheckCircle2,
  Activity,
  ShieldCheck,
  AlertTriangle,
  Plus,
  Trash2,
  IndianRupee,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { formatDate, formatINR } from '../utils/formatters';

export function AdminDashboardPage() {
  const { users, questions, transactions, reports, subjects, actions } = useMarketplace();
  const [activeTab, setActiveTab] = useState('users');
  const [newSubjectName, setNewSubjectName] = useState('');
  const [notice, setNotice] = useState('');

  const activeQuestions = questions.filter((q) =>
    ['open', 'claimed', 'in_progress', 'submitted', 'revision_requested'].includes(q.status)
  );
  const completedQuestions = questions.filter((q) => q.status === 'completed');
  const totalCommission = transactions.reduce(
    (sum, tx) => sum + Number(tx.platformCommission || 0),
    0
  );

  const runAdminAction = async (payload, msg) => {
    await actions.adminAction(payload);
    setNotice(msg);
  };

  const handleAddSubject = async (e) => {
    e.preventDefault();
    if (!newSubjectName.trim()) return;
    await runAdminAction(
      { action: 'addSubject', payload: { name: newSubjectName.trim() } },
      `Subject "${newSubjectName.trim()}" added.`
    );
    setNewSubjectName('');
  };

  return (
    <div className="min-h-screen bg-[#000000] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#6D001A] bg-[#121214] p-7 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#6D001A]/30 px-3 py-1 text-xs font-semibold text-[#F2B8C6]">
              <ShieldCheck className="h-3.5 w-3.5" /> Administrator Operations
            </span>
            <h1 className="mt-2 text-3xl font-extrabold text-white">DoubtX Admin Console</h1>
            <p className="mt-1 text-xs text-zinc-400">
              Admin privileges are enforced server-side in PostgreSQL RLS &amp; RPCs (never via public signup).
            </p>
          </div>
        </div>

        {notice && (
          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-200">
            {notice}
          </div>
        )}

        {/* Metrics */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: 'Registered Users', val: users.length, icon: Users },
            { label: 'Total Questions', val: questions.length, icon: FileQuestion },
            { label: 'Active Questions', val: activeQuestions.length, icon: Activity },
            { label: 'Completed Questions', val: completedQuestions.length, icon: CheckCircle2 },
            { label: 'Simulated Fee Revenue', val: formatINR(totalCommission), icon: IndianRupee },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <div key={m.label} className="rounded-2xl border border-white/10 bg-[#121214] p-5">
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span>{m.label}</span>
                  <Icon className="h-4 w-4 text-[#F2B8C6]" />
                </div>
                <div className="mt-2 text-2xl font-extrabold text-white">{m.val}</div>
              </div>
            );
          })}
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'users', label: `User Management (${users.length})` },
            { id: 'moderation', label: `Content Moderation (${questions.length})` },
            { id: 'transactions', label: `Transactions (${transactions.length})` },
            { id: 'reports', label: `Reports & Disputes (${reports.length})` },
            { id: 'subjects', label: `Subject Management (${subjects.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                activeTab === t.id
                  ? 'bg-[#6D001A] text-white'
                  : 'border border-white/10 bg-[#121214] text-zinc-300 hover:border-white/25'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab Panels */}
        <div className="min-w-0 rounded-3xl border border-white/10 bg-[#121214] p-4 sm:p-6">
          {activeTab === 'users' && (
            <>
              {/* Mobile User Cards */}
              <div className="space-y-3 sm:hidden">
                {users.map((u) => (
                  <div
                    key={u.uid}
                    className="rounded-2xl border border-white/10 bg-[#000000] p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-white">{u.displayName}</div>
                        <div className="truncate text-xs text-zinc-400">{u.email}</div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          u.status === 'suspended'
                            ? 'bg-rose-500/15 text-rose-300'
                            : 'bg-emerald-500/15 text-emerald-300'
                        }`}
                      >
                        {u.status || 'active'}
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/5 pt-3 text-xs">
                      <span className="uppercase text-zinc-400">{u.isAdmin ? 'Admin' : u.role}</span>
                      {!u.isAdmin && (
                        <button
                          type="button"
                          onClick={() =>
                            runAdminAction(
                              {
                                action: 'setUserStatus',
                                targetId: u.uid,
                                payload: {
                                  status: u.status === 'suspended' ? 'active' : 'suspended',
                                },
                              },
                              `Updated status for ${u.displayName}.`
                            )
                          }
                          className="rounded-full border border-white/15 px-3 py-1 text-[11px] text-white hover:border-[#6D001A]"
                        >
                          {u.status === 'suspended' ? 'Reactivate' : 'Suspend'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop User Table */}
              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 text-zinc-400">
                    <tr>
                      <th className="py-3 pr-4">Name</th>
                      <th className="py-3 pr-4">Email</th>
                      <th className="py-3 pr-4">Role</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-zinc-200">
                    {users.map((u) => (
                      <tr key={u.uid}>
                        <td className="py-3 pr-4 font-semibold">{u.displayName}</td>
                        <td className="py-3 pr-4 text-zinc-400">{u.email}</td>
                        <td className="py-3 pr-4 uppercase">{u.isAdmin ? 'Admin' : u.role}</td>
                        <td className="py-3 pr-4">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                              u.status === 'suspended'
                                ? 'bg-rose-500/15 text-rose-300'
                                : 'bg-emerald-500/15 text-emerald-300'
                            }`}
                          >
                            {u.status || 'active'}
                          </span>
                        </td>
                        <td className="py-3">
                          {!u.isAdmin && (
                            <button
                              type="button"
                              onClick={() =>
                                runAdminAction(
                                  {
                                    action: 'setUserStatus',
                                    targetId: u.uid,
                                    payload: {
                                      status: u.status === 'suspended' ? 'active' : 'suspended',
                                    },
                                  },
                                  `Updated status for ${u.displayName}.`
                                )
                              }
                              className="rounded-full border border-white/15 px-3 py-1 text-[11px] hover:border-[#6D001A]"
                            >
                              {u.status === 'suspended' ? 'Reactivate' : 'Suspend'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {activeTab === 'moderation' && (
            <div className="space-y-3">
              {questions.map((q) => (
                <div
                  key={q.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-[#000000] p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={q.status} />
                      <span className="text-xs text-zinc-400">{q.subject}</span>
                      <span className="text-xs font-bold text-[#F2B8C6]">{formatINR(q.offeredPrice)}</span>
                    </div>
                    <div className="mt-1.5 text-sm font-bold text-white">{q.title}</div>
                    <div className="text-xs text-zinc-500">By {q.learnerName}</div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        runAdminAction(
                          {
                            action: 'moderateQuestion',
                            targetId: q.id,
                            payload: { status: q.status === 'flagged' ? 'open' : 'flagged' },
                          },
                          `Updated moderation state for "${q.title}".`
                        )
                      }
                      className="rounded-full border border-white/15 px-4 py-1.5 text-xs font-medium text-zinc-200 hover:border-amber-400"
                    >
                      {q.status === 'flagged' ? 'Restore to Open' : 'Flag / Hold'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'transactions' && (
            <>
              <div className="space-y-3 sm:hidden">
                {transactions.length === 0 ? (
                  <p className="py-6 text-center text-xs text-zinc-500">No transactions yet.</p>
                ) : (
                  transactions.map((tx) => (
                    <div key={tx.id} className="rounded-2xl border border-white/10 bg-[#000000] p-4 text-xs">
                      <div className="break-words font-semibold text-white">{tx.questionTitle}</div>
                      <div className="mt-2 flex flex-wrap justify-between gap-2 text-zinc-400">
                        <span>Gross: {formatINR(tx.grossAmount)}</span>
                        <span className="text-[#F2B8C6]">Fee: {formatINR(tx.platformCommission)}</span>
                        <span>Net: {formatINR(tx.explainerEarnings)}</span>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-500">
                        <span className="uppercase text-amber-300">{tx.mode}</span>
                        <span>{formatDate(tx.createdAt)}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 text-zinc-400">
                    <tr>
                      <th className="py-3 pr-4">Question</th>
                      <th className="py-3 pr-4">Gross (₹)</th>
                      <th className="py-3 pr-4">Platform Fee (15%)</th>
                      <th className="py-3 pr-4">Explainer Net</th>
                      <th className="py-3 pr-4">Mode</th>
                      <th className="py-3">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-zinc-200">
                    {transactions.map((tx) => (
                      <tr key={tx.id}>
                        <td className="py-3 pr-4 font-medium">{tx.questionTitle}</td>
                        <td className="py-3 pr-4">{formatINR(tx.grossAmount)}</td>
                        <td className="py-3 pr-4 text-[#F2B8C6]">{formatINR(tx.platformCommission)}</td>
                        <td className="py-3 pr-4">{formatINR(tx.explainerEarnings)}</td>
                        <td className="py-3 pr-4 uppercase text-amber-300">{tx.mode}</td>
                        <td className="py-3 text-zinc-400">{formatDate(tx.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {activeTab === 'reports' && (
            <div className="space-y-3">
              {reports.length === 0 ? (
                <p className="py-6 text-center text-xs text-zinc-500">No reports filed.</p>
              ) : (
                reports.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-[#000000] p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs">
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                        <span className="font-semibold text-white">Target: {r.targetType} ({r.targetId})</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] ${
                            r.status === 'resolved'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-amber-500/15 text-amber-300'
                          }`}
                        >
                          {r.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-zinc-300">{r.reason}</p>
                      <div className="mt-1 text-[11px] text-zinc-500">Reported by {r.reporterName}</div>
                    </div>
                    {r.status !== 'resolved' && (
                      <button
                        type="button"
                        onClick={() =>
                          runAdminAction(
                            {
                              action: 'resolveReport',
                              targetId: r.id,
                              payload: { note: 'Reviewed & resolved by admin' },
                            },
                            'Report marked resolved.'
                          )
                        }
                        className="rounded-full bg-[#6D001A] px-4 py-1.5 text-xs font-bold text-white"
                      >
                        Mark Resolved
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'subjects' && (
            <div className="space-y-5">
              <form onSubmit={handleAddSubject} className="flex gap-2">
                <input
                  type="text"
                  value={newSubjectName}
                  onChange={(e) => setNewSubjectName(e.target.value)}
                  placeholder="Add new subject category (e.g. Law & Constitutional Studies)..."
                  className="flex-1 rounded-xl border border-white/10 bg-[#000000] px-4 py-2.5 text-xs text-white focus:border-[#6D001A] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#6D001A] px-4 py-2.5 text-xs font-bold text-white"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Subject
                </button>
              </form>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {subjects.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#000000] p-4"
                  >
                    <div>
                      <div className="text-sm font-bold text-white">{s.name}</div>
                      <div className="text-[11px] text-zinc-400">
                        {s.active ? 'Visible in Marketplace' : 'Hidden'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          runAdminAction(
                            {
                              action: 'toggleSubject',
                              targetId: s.id,
                              payload: { active: !s.active },
                            },
                            `Toggled "${s.name}".`
                          )
                        }
                        className="rounded-full border border-white/15 px-3 py-1 text-[11px] text-zinc-300"
                      >
                        {s.active ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runAdminAction(
                            { action: 'deleteSubject', targetId: s.id },
                            `Removed "${s.name}".`
                          )
                        }
                        className="p-1.5 text-zinc-500 hover:text-rose-400"
                        aria-label={`Delete ${s.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
