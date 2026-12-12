import React, { useMemo, useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  Filter,
  Paperclip,
  Clock,
  Lock,
  ArrowRight,
  Video,
  FileText,
  Sparkles,
  RotateCcw,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { PlatformRulesBanner } from '../components/common/PlatformRulesBanner';
import { formatDate, formatINR } from '../utils/formatters';

export function MarketplacePage() {
  const [searchParams] = useSearchParams();
  const { currentUser } = useAuth();
  const { questions, subjects, loading, error, refresh, actions } = useMarketplace();
  const navigate = useNavigate();

  const [searchText, setSearchText] = useState(searchParams.get('q') || '');
  const [subjectFilter, setSubjectFilter] = useState(searchParams.get('subject') || 'All');
  const [priceRange, setPriceRange] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('all');
  const [formatFilter, setFormatFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('open');
  const [claimingId, setClaimingId] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    const q = searchParams.get('q');
    const sub = searchParams.get('subject');
    if (q !== null) setSearchText(q);
    if (sub !== null) setSubjectFilter(sub);
  }, [searchParams]);

  const blockedSet = new Set(currentUser?.blockedUsers || []);

  const filteredQuestions = useMemo(() => {
    const now = Date.now();
    return questions.filter((q) => {
      if (blockedSet.has(q.learnerId)) return false;

      if (statusFilter === 'open' && q.status !== 'open') return false;
      if (statusFilter === 'answered' && !['submitted', 'completed'].includes(q.status)) {
        return false;
      }
      if (subjectFilter !== 'All' && q.subject !== subjectFilter) return false;
      if (difficultyFilter !== 'All' && q.difficulty !== difficultyFilter) return false;
      if (formatFilter !== 'All' && q.expectedFormat !== formatFilter) return false;

      const price = Number(q.offeredPrice || 0);
      if (priceRange === 'under_400' && price >= 400) return false;
      if (priceRange === '400_750' && (price < 400 || price > 750)) return false;
      if (priceRange === '750_plus' && price <= 750) return false;

      if (dateFilter !== 'all') {
        const createdMs = new Date(q.createdAt).getTime();
        if (!Number.isNaN(createdMs)) {
          const ageHours = (now - createdMs) / 3600000;
          if (dateFilter === '24h' && ageHours > 24) return false;
          if (dateFilter === '7d' && ageHours > 24 * 7) return false;
        }
      }

      if (searchText.trim()) {
        const term = searchText.trim().toLowerCase();
        const hay = `${q.title} ${q.description} ${q.subject} ${q.topic}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }

      return true;
    });
  }, [
    questions,
    statusFilter,
    subjectFilter,
    difficultyFilter,
    formatFilter,
    priceRange,
    dateFilter,
    searchText,
    blockedSet,
  ]);

  const handleClaim = async (questionId) => {
    if (!currentUser) {
      navigate(`/auth?mode=login&next=/marketplace`);
      return;
    }
    setClaimingId(questionId);
    setFeedback({ type: '', text: '' });
    try {
      await actions.claimQuestion(questionId);
      setFeedback({
        type: 'success',
        text: 'Question claimed atomically! Opening your explanation workspace...',
      });
      setTimeout(() => navigate(`/questions/${questionId}`), 400);
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to claim question.' });
    } finally {
      setClaimingId('');
    }
  };

  const resetFilters = () => {
    setSearchText('');
    setSubjectFilter('All');
    setPriceRange('all');
    setDifficultyFilter('All');
    setDateFilter('all');
    setFormatFilter('All');
    setStatusFilter('open');
  };

  return (
    <div className="min-h-screen bg-[#000000] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-8">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#F2B8C6]">
              <Sparkles className="h-3.5 w-3.5" /> Question Marketplace
            </span>
            <h1 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">
              Claim Open Doubts &amp; Earn
            </h1>
            <p className="mt-1 text-sm text-zinc-400">
              Atomic 1-to-1 allocation ensures only one explainer works on a claimed question at a time.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={refresh}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#121214] px-4 py-2.5 text-xs font-semibold text-zinc-200 transition hover:border-[#6D001A] hover:text-white"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <Link
              to="/upload-doubt"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#6D001A] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#8A0826]"
            >
              Ask a Doubt <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {error && (
          <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
            {error}
          </div>
        )}

        <PlatformRulesBanner compact />

        {feedback.text && (
          <div
            className={`rounded-2xl border p-4 text-sm ${
              feedback.type === 'success'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Filters Panel */}
        <div className="rounded-3xl border border-white/10 bg-[#121214] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Filter className="h-4 w-4 text-[#F2B8C6]" />
              Filter Marketplace ({filteredQuestions.length} results)
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-[#F2B8C6]"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Filters
            </button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search title, topic, keywords..."
                className="w-full rounded-xl border border-white/10 bg-[#000000] py-2.5 pl-9 pr-3 text-xs text-white placeholder:text-zinc-500 focus:border-[#6D001A] focus:outline-none"
              />
            </div>

            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              aria-label="Filter by subject"
              className="rounded-xl border border-white/10 bg-[#000000] px-3 py-2.5 text-xs text-white focus:border-[#6D001A] focus:outline-none"
            >
              <option value="All">All Subjects</option>
              {subjects.filter((s) => s.active).map((s) => (
                <option key={s.id} value={s.name}>{s.name}</option>
              ))}
            </select>

            <select
              value={priceRange}
              onChange={(e) => setPriceRange(e.target.value)}
              aria-label="Filter by price range"
              className="rounded-xl border border-white/10 bg-[#000000] px-3 py-2.5 text-xs text-white focus:border-[#6D001A] focus:outline-none"
            >
              <option value="all">All Prices (₹)</option>
              <option value="under_400">Under ₹400</option>
              <option value="400_750">₹400 – ₹750</option>
              <option value="750_plus">₹750+</option>
            </select>

            <select
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              aria-label="Filter by difficulty"
              className="rounded-xl border border-white/10 bg-[#000000] px-3 py-2.5 text-xs text-white focus:border-[#6D001A] focus:outline-none"
            >
              <option value="All">All Difficulties</option>
              {['Beginner', 'Intermediate', 'Advanced', 'Expert'].map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={formatFilter}
                onChange={(e) => setFormatFilter(e.target.value)}
                aria-label="Filter by explanation type"
                className="rounded-xl border border-white/10 bg-[#000000] px-2.5 py-2.5 text-xs text-white focus:border-[#6D001A] focus:outline-none"
              >
                <option value="All">Any Type</option>
                <option value="Written">Written</option>
                <option value="Video">Video</option>
                <option value="Either">Either</option>
              </select>

              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                aria-label="Filter by date posted"
                className="rounded-xl border border-white/10 bg-[#000000] px-2.5 py-2.5 text-xs text-white focus:border-[#6D001A] focus:outline-none"
              >
                <option value="all">Any Date</option>
                <option value="24h">Last 24h</option>
                <option value="7d">Last 7d</option>
              </select>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setStatusFilter('open')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                statusFilter === 'open'
                  ? 'bg-[#6D001A] text-white'
                  : 'bg-white/5 text-zinc-400 hover:text-white'
              }`}
            >
              Open Questions Only
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('answered')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                statusFilter === 'answered'
                  ? 'bg-[#6D001A] text-white'
                  : 'bg-white/5 text-zinc-400 hover:text-white'
              }`}
            >
              Answered &amp; Reviewed
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                statusFilter === 'all'
                  ? 'bg-[#6D001A] text-white'
                  : 'bg-white/5 text-zinc-400 hover:text-white'
              }`}
            >
              All Posted Questions
            </button>
          </div>
        </div>

        {/* Questions Grid */}
        {filteredQuestions.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-[#121214] p-14 text-center">
            <p className="text-base font-semibold text-white">No doubts match your filters</p>
            <p className="mt-1 text-sm text-zinc-400">
              Try widening your price range, subject, or date filter.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-full bg-[#6D001A] px-5 py-2 text-xs font-bold text-white"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredQuestions.map((q) => {
              const isOwner = currentUser?.uid === q.learnerId;
              const isExplainerCapable =
                !currentUser || ['explainer', 'both'].includes(currentUser.role);
              const canClaim = q.status === 'open' && !isOwner && isExplainerCapable;

              return (
                <div
                  key={q.id}
                  className="flex min-w-0 flex-col justify-between rounded-3xl border border-white/10 bg-[#121214] p-6 transition hover:-translate-y-0.5 hover:border-[#6D001A]"
                >
                  <div className="min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <span className="truncate rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-zinc-200">
                        {q.subject}
                      </span>
                      <span className="shrink-0 text-lg font-extrabold text-[#F2B8C6]">
                        {formatINR(q.offeredPrice)}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <StatusBadge status={q.status} />
                      <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-zinc-300">
                        {q.difficulty}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-zinc-300">
                        {q.expectedFormat === 'Video' ? (
                          <Video className="h-2.5 w-2.5 text-[#F2B8C6]" />
                        ) : (
                          <FileText className="h-2.5 w-2.5 text-[#F2B8C6]" />
                        )}
                        {q.expectedFormat}
                      </span>
                    </div>

                    <Link
                      to={`/questions/${q.id}`}
                      className="mt-3 block break-words text-base font-bold leading-snug text-white hover:text-[#F2B8C6]"
                    >
                      {q.title}
                    </Link>

                    <p className="mt-2 line-clamp-3 break-words text-xs leading-relaxed text-zinc-400">
                      {q.description}
                    </p>
                  </div>

                  <div className="mt-5 border-t border-white/10 pt-4">
                    <div className="flex items-center justify-between text-[11px] text-zinc-400">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-zinc-500" />
                        Due {formatDate(q.deadline)}
                      </span>
                      {q.attachments?.length > 0 ? (
                        <span className="inline-flex items-center gap-1 text-[#F2B8C6]">
                          <Paperclip className="h-3.5 w-3.5" />
                          {q.attachments.length} attachment{q.attachments.length > 1 ? 's' : ''}
                        </span>
                      ) : (
                        <span>Text doubt</span>
                      )}
                    </div>

                    <div className="mt-4 flex gap-2">
                      <Link
                        to={`/questions/${q.id}`}
                        className="flex-1 rounded-xl border border-white/15 py-2.5 text-center text-xs font-semibold text-white transition hover:border-white/35"
                      >
                        View Details
                      </Link>
                      {q.status === 'open' ? (
                        <button
                          type="button"
                          disabled={!canClaim || claimingId === q.id}
                          onClick={() => handleClaim(q.id)}
                          title={
                            isOwner
                              ? 'Cannot claim your own doubt'
                              : !isExplainerCapable
                              ? 'Switch role to Explainer or Both in Profile'
                              : 'Claim atomically'
                          }
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#6D001A] py-2.5 text-xs font-bold text-white transition hover:bg-[#8A0826] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <Lock className="h-3.5 w-3.5" />
                          {claimingId === q.id
                            ? 'Claiming...'
                            : isOwner
                            ? 'Your Doubt'
                            : 'Claim Question'}
                        </button>
                      ) : (
                        <span className="flex-1 rounded-xl bg-white/5 py-2.5 text-center text-xs font-medium capitalize text-zinc-400">
                          {q.status === 'completed'
                            ? q.reviewed
                              ? 'Answered & Reviewed'
                              : 'Completed'
                            : q.status === 'submitted'
                            ? 'Answered'
                            : q.status.replace('_', ' ')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
