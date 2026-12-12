import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Paperclip,
  Lock,
  Unlock,
  FileText,
  Video,
  CheckCircle2,
  Send,
  Star,
  Flag,
  Ban,
  Plus,
  Trash2,
  BrainCircuit,
  RotateCcw,
  Bold,
  Italic,
  Code,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { ClaimCountdownBadge } from '../components/common/ClaimCountdownBadge';
import { RetentionCountdownBadge } from '../components/common/RetentionCountdownBadge';
import { PaymentBreakdownCard } from '../components/payments/PaymentBreakdownCard';
import { aiCheckExplanationQuality } from '../services/aiArchitecture';
import { formatDate, formatDateTime, formatFileSize, formatINR } from '../utils/formatters';

export function QuestionDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { questions, answers, messages, reviews, refresh, actions } = useMarketplace();

  const question = questions.find((q) => q.id === id);
  const answer = answers.find((a) => a.questionId === id);
  const threadMessages = messages.filter((m) => m.questionId === id);
  const existingReview = reviews.find((r) => r.questionId === id);

  // Submission state
  const [method, setMethod] = useState('written');
  const [ansTitle, setAnsTitle] = useState(answer?.title || '');
  const [ansSummary, setAnsSummary] = useState(answer?.summary || '');
  const [steps, setSteps] = useState(answer?.steps?.length ? answer.steps : ['']);
  const [richContent, setRichContent] = useState(answer?.richContent || '');
  const [ansFiles, setAnsFiles] = useState([]);
  const [videoFile, setVideoFile] = useState(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState(answer?.videoUrl || '');
  const [aiCheckMsg, setAiCheckMsg] = useState('');

  // Learner revision / review / messaging / report state
  const [revisionNote, setRevisionNote] = useState('');
  const [showRevisionBox, setShowRevisionBox] = useState(false);
  const [msgText, setMsgText] = useState('');
  const [rating, setRating] = useState(5);
  const [clarityRating, setClarityRating] = useState(5);
  const [usefulnessRating, setUsefulnessRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reportReason, setReportReason] = useState('');
  const [showReportModal, setShowReportModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [busyAction, setBusyAction] = useState('');
  const [toast, setToast] = useState({ type: '', text: '' });

  if (!question) {
    return (
      <div className="mx-auto my-20 max-w-xl rounded-3xl border border-white/10 bg-[#121214] p-10 text-center text-white">
        <h2 className="text-xl font-bold">Question Not Found</h2>
        <p className="mt-2 text-sm text-zinc-400">This doubt may have been removed or the URL is invalid.</p>
        <Link to="/marketplace" className="mt-5 inline-block rounded-full bg-[#6D001A] px-6 py-2.5 text-xs font-bold text-white">
          Return to Marketplace
        </Link>
      </div>
    );
  }

  const isLearner = currentUser?.uid === question.learnerId;
  const isAssignedExplainer = currentUser?.uid === question.assignedExplainerId;
  const isExplainerCapable = currentUser && ['explainer', 'both'].includes(currentUser.role);
  const canClaim = question.status === 'open' && !isLearner && isExplainerCapable;
  const canRelease =
    (isAssignedExplainer || isLearner || currentUser?.isAdmin) &&
    ['claimed', 'in_progress'].includes(question.status);
  const canSubmitExplanation =
    isAssignedExplainer &&
    ['claimed', 'in_progress', 'revision_requested'].includes(question.status);

  const notifyToast = (type, text) => setToast({ type, text });

  const handleClaim = async () => {
    if (!currentUser) return navigate(`/auth?mode=login&next=/questions/${question.id}`);
    setBusyAction('claim');
    try {
      await actions.claimQuestion(question.id);
      notifyToast('success', 'Question claimed atomically! You can now submit your explanation.');
    } catch (err) {
      notifyToast('error', err.message);
    } finally {
      setBusyAction('');
    }
  };

  const handleRelease = async () => {
    setBusyAction('release');
    try {
      await actions.releaseClaim(question.id, 'Released for open marketplace reassignment');
      notifyToast('success', 'Claim released. The question is open in the marketplace again.');
    } catch (err) {
      notifyToast('error', err.message);
    } finally {
      setBusyAction('');
    }
  };

  const handleVideoPick = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setVideoFile(f);
    setVideoPreviewUrl(URL.createObjectURL(f));
  };

  const insertFormatting = (wrapper) => {
    setRichContent((prev) => `${prev}${prev ? '\n' : ''}${wrapper}`);
  };

  const handleAiQualityStub = async () => {
    const res = await aiCheckExplanationQuality(richContent || ansSummary);
    setAiCheckMsg(res.message);
  };

  const handleSubmitExplanation = async (e) => {
    e.preventDefault();
    if (!ansTitle.trim()) return notifyToast('error', 'Please enter an explanation title.');
    if (method === 'written' && !richContent.trim() && steps.every((s) => !s.trim())) {
      return notifyToast('error', 'Add step-by-step instructions or written explanation content.');
    }
    if (method === 'video' && !videoFile && !videoPreviewUrl) {
      return notifyToast('error', 'Please upload a recorded video file to preview and submit.');
    }

    setBusyAction('submit_answer');
    try {
      await actions.submitExplanation({
        questionId: question.id,
        method,
        title: ansTitle.trim(),
        summary: ansSummary.trim(),
        steps,
        richContent,
        files: ansFiles,
        videoFile,
        videoPreviewUrl,
      });
      notifyToast('success', 'Explanation submitted to the learner for review!');
    } catch (err) {
      notifyToast('error', err.message);
    } finally {
      setBusyAction('');
    }
  };

  const handleApproveAndPay = async () => {
    if (!answer) return;
    setBusyAction('approve');
    try {
      const tx = await actions.approveAndSimulatePayment(question.id, answer.id);
      notifyToast(
        'success',
        `Explanation approved! Simulated payout of ${formatINR(tx.explainerEarnings)} recorded.`
      );
    } catch (err) {
      notifyToast('error', err.message);
    } finally {
      setBusyAction('');
    }
  };

  const handleRequestRevision = async () => {
    if (!answer || !revisionNote.trim()) return;
    setBusyAction('revision');
    try {
      await actions.requestRevision(question.id, answer.id, revisionNote.trim());
      setShowRevisionBox(false);
      setRevisionNote('');
      notifyToast('success', 'Revision requested. Explainer has been notified.');
    } catch (err) {
      notifyToast('error', err.message);
    } finally {
      setBusyAction('');
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!msgText.trim() || !currentUser) return;
    const recipientId = isLearner ? question.assignedExplainerId : question.learnerId;
    if (!recipientId) return;
    await actions.sendMessage({ questionId: question.id, recipientId, text: msgText });
    setMsgText('');
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setBusyAction('review');
    try {
      await actions.submitReview({
        questionId: question.id,
        explainerId: question.assignedExplainerId,
        rating,
        clarityRating,
        usefulnessRating,
        comment: reviewComment,
      });
      notifyToast('success', 'Thank you! Your rating and feedback have been published.');
    } catch (err) {
      notifyToast('error', err.message);
    } finally {
      setBusyAction('');
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!reportReason.trim()) return;
    await actions.submitReport({
      targetType: 'question',
      targetId: question.id,
      reason: reportReason.trim(),
    });
    setShowReportModal(false);
    setReportReason('');
    notifyToast('success', 'Report submitted to the moderation team.');
  };

  const handleBlockOther = async () => {
    const otherId = isLearner ? question.assignedExplainerId : question.learnerId;
    if (!otherId) return;
    await actions.blockUser(otherId);
    notifyToast('success', 'User blocked. Their future questions will be hidden from your feed.');
  };

  return (
    <div className="min-h-screen bg-[#000000] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-400 hover:text-[#F2B8C6]"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Marketplace
          </Link>

          {currentUser && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowReportModal(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs text-zinc-400 hover:border-rose-500/40 hover:text-rose-300"
              >
                <Flag className="h-3.5 w-3.5" /> Report
              </button>
              {(isLearner && question.assignedExplainerId) || (!isLearner && question.learnerId !== currentUser.uid) ? (
                <button
                  type="button"
                  onClick={handleBlockOther}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs text-zinc-400 hover:border-rose-500/40 hover:text-rose-300"
                >
                  <Ban className="h-3.5 w-3.5" /> Block User
                </button>
              ) : null}
            </div>
          )}
        </div>

        {toast.text && (
          <div
            className={`rounded-2xl border p-4 text-sm ${
              toast.type === 'success'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
            }`}
          >
            {toast.text}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left 8 Columns: Question, Explanation Submission / Review, Reviews */}
          <div className="space-y-6 lg:col-span-8">
            {/* Question Header Card */}
            <div className="rounded-3xl border border-white/10 bg-[#121214] p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={question.status} />
                  <span className="rounded-full bg-white/10 px-3 py-0.5 text-xs text-zinc-200">
                    {question.subject}
                  </span>
                  <span className="rounded-full bg-white/5 px-3 py-0.5 text-xs text-zinc-400">
                    {question.topic}
                  </span>
                </div>
                <span className="text-2xl font-extrabold text-[#F2B8C6]">
                  {formatINR(question.offeredPrice)}
                </span>
              </div>

              <h1 className="mt-4 break-words text-2xl font-extrabold text-white sm:text-3xl">
                {question.title}
              </h1>

              <p className="mt-4 break-words whitespace-pre-wrap text-sm leading-relaxed text-zinc-300">
                {question.description}
              </p>

              <div className="mt-6 grid gap-3 rounded-2xl border border-white/5 bg-[#000000] p-4 text-xs sm:grid-cols-4">
                <div>
                  <span className="text-zinc-500">Posted By</span>
                  <div className="mt-0.5 font-semibold text-white">{question.learnerName}</div>
                </div>
                <div>
                  <span className="text-zinc-500">Difficulty</span>
                  <div className="mt-0.5 font-semibold text-white">{question.difficulty}</div>
                </div>
                <div>
                  <span className="text-zinc-500">Expected Format</span>
                  <div className="mt-0.5 font-semibold text-white">{question.expectedFormat}</div>
                </div>
                <div>
                  <span className="text-zinc-500">Deadline</span>
                  <div className="mt-0.5 font-semibold text-white">{formatDate(question.deadline)}</div>
                </div>
              </div>

              {question.attachments?.length > 0 && (
                <div className="mt-5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Learner Attachments
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {question.attachments.map((att, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#000000] px-3 py-2 text-xs text-zinc-200"
                      >
                        <Paperclip className="h-3.5 w-3.5 text-[#F2B8C6]" />
                        <span>{att.name}</span>
                        {att.sizeLabel && <span className="text-zinc-500">({att.sizeLabel})</span>}
                        {att.url && (
                          <a
                            href={att.url}
                            target="_blank"
                            rel="noreferrer"
                            className="ml-1 font-semibold text-[#F2B8C6] underline"
                          >
                            Open
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Claim / Release Action Bar */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                  {question.assignedExplainerName ? (
                    <span>
                      Assigned Explainer:{' '}
                      <strong className="text-[#F2B8C6]">{question.assignedExplainerName}</strong>
                    </span>
                  ) : (
                    <span>Open for atomic 1-to-1 claim</span>
                  )}
                  <ClaimCountdownBadge
                    claimedAt={question.claimedAt}
                    status={question.status}
                    onExpired={refresh}
                  />
                  <RetentionCountdownBadge
                    answeredAt={question.answeredAt || question.completedAt}
                    status={question.status}
                    onExpired={refresh}
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  {canClaim && (
                    <button
                      type="button"
                      disabled={busyAction === 'claim'}
                      onClick={handleClaim}
                      className="inline-flex items-center gap-2 rounded-full bg-[#6D001A] px-6 py-2.5 text-xs font-bold text-white transition hover:bg-[#8A0826]"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      {busyAction === 'claim' ? 'Claiming...' : 'Claim Question'}
                    </button>
                  )}

                  {!currentUser && question.status === 'open' && (
                    <button
                      type="button"
                      onClick={() => navigate(`/auth?mode=login&next=/questions/${question.id}`)}
                      className="inline-flex items-center gap-2 rounded-full bg-[#6D001A] px-6 py-2.5 text-xs font-bold text-white"
                    >
                      Sign In to Claim
                    </button>
                  )}

                  {currentUser && !isLearner && !isExplainerCapable && question.status === 'open' && (
                    <Link
                      to="/profile"
                      className="inline-flex items-center gap-2 rounded-full border border-[#6D001A] bg-[#6D001A]/25 px-4 py-2 text-xs font-semibold text-[#F2B8C6] hover:bg-[#6D001A] hover:text-white"
                    >
                      Switch Role to Explainer / Both to Claim
                    </Link>
                  )}

                  {isLearner && question.status === 'open' && (
                    <span className="rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-[11px] text-zinc-400">
                      Your doubt — another explainer account can claim &amp; explain it
                    </span>
                  )}

                  {isAssignedExplainer && question.status === 'claimed' && (
                    <button
                      type="button"
                      onClick={() => actions.startProgress(question.id)}
                      className="rounded-full border border-sky-500/40 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-200"
                    >
                      Mark In Progress
                    </button>
                  )}

                  {canRelease && (
                    <button
                      type="button"
                      disabled={busyAction === 'release'}
                      onClick={handleRelease}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-xs font-medium text-zinc-300 hover:border-amber-500/50 hover:text-amber-300"
                    >
                      <Unlock className="h-3.5 w-3.5" />
                      Release Claim
                    </button>
                  )}

                  {(isLearner || currentUser?.isAdmin) && question.status !== 'completed' && (
                    <button
                      type="button"
                      onClick={() => setShowDeleteModal(true)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/35 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 hover:border-rose-400 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete Question
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Submitted Answer View */}
            {answer && (
              <div className="rounded-3xl border border-[#6D001A] bg-[#121214] p-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#6D001A]/30 px-3 py-1 text-xs font-bold uppercase text-[#F2B8C6]">
                      {answer.method} Explanation
                    </span>
                    <span className="text-xs text-zinc-400">by {answer.explainerName}</span>
                  </div>
                  <span className="text-xs text-zinc-400">
                    Status: <strong className="capitalize text-white">{answer.status.replace('_', ' ')}</strong>
                  </span>
                </div>

                <h2 className="mt-4 break-words text-xl font-extrabold text-white">{answer.title}</h2>
                {answer.summary && (
                  <p className="mt-1.5 break-words text-sm text-zinc-300">{answer.summary}</p>
                )}

                {answer.revisionNote && (
                  <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
                    <strong>Learner Revision Request:</strong> {answer.revisionNote}
                  </div>
                )}

                {answer.method === 'video' && answer.videoUrl && (
                  <div className="mt-5 overflow-hidden rounded-2xl border border-white/10 bg-black">
                    <video src={answer.videoUrl} controls className="max-h-96 w-full" />
                  </div>
                )}

                {answer.steps?.length > 0 && (
                  <div className="mt-5 space-y-2.5">
                    <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                      Step-by-Step Solution
                    </div>
                    {answer.steps.map((st, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-white/10 bg-[#000000] p-3.5 text-sm text-zinc-200"
                      >
                        {st}
                      </div>
                    ))}
                  </div>
                )}

                {answer.richContent && (
                  <div className="mt-5 rounded-2xl border border-white/10 bg-[#000000] p-5">
                    <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                      Detailed Walkthrough
                    </div>
                    <pre className="break-words whitespace-pre-wrap font-sans text-sm leading-relaxed text-zinc-200">
                      {answer.richContent}
                    </pre>
                  </div>
                )}

                {answer.attachments?.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {answer.attachments.map((att, idx) => (
                      <a
                        key={idx}
                        href={att.url || '#'}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#000000] px-3 py-2 text-xs text-[#F2B8C6] hover:border-[#6D001A]"
                      >
                        <Paperclip className="h-3.5 w-3.5" />
                        {att.name} ({att.sizeLabel})
                      </a>
                    ))}
                  </div>
                )}

                {/* Learner Approval & Revision Controls */}
                {isLearner && question.status === 'submitted' && (
                  <div className="mt-6 border-t border-white/10 pt-5">
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        disabled={busyAction === 'approve'}
                        onClick={handleApproveAndPay}
                        className="inline-flex items-center gap-2 rounded-full bg-[#6D001A] px-6 py-2.5 text-xs font-bold text-white transition hover:bg-[#8A0826]"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {busyAction === 'approve'
                          ? 'Settling Simulated Payment...'
                          : 'Approve Explanation & Release Simulated Payout'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowRevisionBox((v) => !v)}
                        className="inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-2.5 text-xs font-semibold text-white hover:border-amber-400"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Request Revision
                      </button>
                    </div>

                    {showRevisionBox && (
                      <div className="mt-4 space-y-3 rounded-2xl border border-white/10 bg-[#000000] p-4">
                        <textarea
                          rows={3}
                          value={revisionNote}
                          onChange={(e) => setRevisionNote(e.target.value)}
                          placeholder="Specify which step needs more clarity or an extra example..."
                          className="w-full rounded-xl border border-white/10 bg-[#121214] p-3 text-xs text-white focus:border-[#6D001A] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleRequestRevision}
                          className="rounded-full bg-amber-400 px-5 py-2 text-xs font-bold text-white"
                        >
                          Send Revision Request
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Explainer Submission Form */}
            {canSubmitExplanation && (
              <form
                onSubmit={handleSubmitExplanation}
                className="rounded-3xl border border-white/10 bg-[#121214] p-7"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                  <h2 className="text-xl font-extrabold text-white">
                    {question.status === 'revision_requested'
                      ? 'Submit Revised Explanation'
                      : 'Submit Explanation'}
                  </h2>
                  <div className="flex gap-2 rounded-xl bg-[#000000] p-1">
                    <button
                      type="button"
                      onClick={() => setMethod('written')}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        method === 'written'
                          ? 'bg-[#6D001A] text-white'
                          : 'text-zinc-400'
                      }`}
                    >
                      <FileText className="h-3.5 w-3.5" /> Written
                    </button>
                    <button
                      type="button"
                      onClick={() => setMethod('video')}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        method === 'video'
                          ? 'bg-[#6D001A] text-white'
                          : 'text-zinc-400'
                      }`}
                    >
                      <Video className="h-3.5 w-3.5" /> Video
                    </button>
                  </div>
                </div>

                <div className="mt-5 space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-zinc-300">
                      Explanation Title
                    </label>
                    <input
                      type="text"
                      required
                      value={ansTitle}
                      onChange={(e) => setAnsTitle(e.target.value)}
                      placeholder="Clear title summarizing your solution..."
                      className="w-full rounded-xl border border-white/10 bg-[#000000] px-4 py-2.5 text-sm text-white focus:border-[#6D001A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-zinc-300">
                      Short Overview / Key Takeaway
                    </label>
                    <input
                      type="text"
                      value={ansSummary}
                      onChange={(e) => setAnsSummary(e.target.value)}
                      placeholder="One-line summary of the method used..."
                      className="w-full rounded-xl border border-white/10 bg-[#000000] px-4 py-2.5 text-sm text-white focus:border-[#6D001A] focus:outline-none"
                    />
                  </div>

                  {method === 'written' ? (
                    <>
                      {/* Step-by-step builder */}
                      <div>
                        <div className="mb-2 flex items-center justify-between">
                          <label className="text-xs font-semibold text-zinc-300">
                            Step-by-Step Solution Blocks
                          </label>
                          <button
                            type="button"
                            onClick={() => setSteps((p) => [...p, ''])}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#F2B8C6]"
                          >
                            <Plus className="h-3.5 w-3.5" /> Add Step
                          </button>
                        </div>
                        <div className="space-y-2">
                          {steps.map((st, idx) => (
                            <div key={idx} className="flex gap-2">
                              <input
                                type="text"
                                value={st}
                                onChange={(e) =>
                                  setSteps((prev) =>
                                    prev.map((item, i) => (i === idx ? e.target.value : item))
                                  )
                                }
                                placeholder={`Step ${idx + 1}...`}
                                className="flex-1 rounded-xl border border-white/10 bg-[#000000] px-3.5 py-2 text-xs text-white focus:border-[#6D001A] focus:outline-none"
                              />
                              {steps.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSteps((prev) => prev.filter((_, i) => i !== idx))
                                  }
                                  className="rounded-xl border border-white/10 px-2.5 text-zinc-500 hover:text-rose-400"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Rich text editor */}
                      <div>
                        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                          <label className="text-xs font-semibold text-zinc-300">
                            Rich Explanation Editor
                          </label>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => insertFormatting('**Key Insight:** ')}
                              className="rounded-lg border border-white/10 p-1.5 text-zinc-300 hover:border-[#6D001A]"
                              title="Insert bold section"
                            >
                              <Bold className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => insertFormatting('_Note:_ ')}
                              className="rounded-lg border border-white/10 p-1.5 text-zinc-300 hover:border-[#6D001A]"
                              title="Insert note"
                            >
                              <Italic className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => insertFormatting('```\n// code or formula\n```')}
                              className="rounded-lg border border-white/10 p-1.5 text-zinc-300 hover:border-[#6D001A]"
                              title="Insert code/formula block"
                            >
                              <Code className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={handleAiQualityStub}
                              className="ml-1 inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-[11px] text-zinc-300 hover:border-[#6D001A]"
                            >
                              <BrainCircuit className="h-3 w-3 text-[#F2B8C6]" /> AI Quality Check
                            </button>
                          </div>
                        </div>
                        <textarea
                          rows={6}
                          value={richContent}
                          onChange={(e) => setRichContent(e.target.value)}
                          placeholder="Write your full explanation, derivations, or annotated code..."
                          className="w-full rounded-xl border border-white/10 bg-[#000000] p-4 text-sm text-white focus:border-[#6D001A] focus:outline-none"
                        />
                        {aiCheckMsg && (
                          <p className="mt-1.5 text-[11px] text-amber-300">{aiCheckMsg}</p>
                        )}
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-300">
                          Attach Solution Images or PDF
                        </label>
                        <input
                          type="file"
                          multiple
                          accept="image/*,application/pdf"
                          onChange={(e) => setAnsFiles(Array.from(e.target.files || []))}
                          className="block w-full text-xs text-zinc-400 file:mr-3 file:rounded-full file:border-0 file:bg-[#6D001A]/35 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white"
                        />
                      </div>
                    </>
                  ) : (
                    <div className="space-y-4">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-300">
                          Upload Recorded Video Explanation (MP4 / WebM)
                        </label>
                        <input
                          type="file"
                          accept="video/*"
                          onChange={handleVideoPick}
                          className="block w-full text-xs text-zinc-400 file:mr-3 file:rounded-full file:border-0 file:bg-[#6D001A]/35 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white"
                        />
                        {videoFile && (
                          <p className="mt-1 text-xs text-zinc-400">
                            Selected: {videoFile.name} ({formatFileSize(videoFile.size)})
                          </p>
                        )}
                      </div>

                      {videoPreviewUrl && (
                        <div className="overflow-hidden rounded-2xl border border-white/10 bg-black">
                          <div className="border-b border-white/10 px-4 py-2 text-xs text-zinc-400">
                            Video Preview &amp; Playback
                          </div>
                          <video src={videoPreviewUrl} controls className="max-h-80 w-full" />
                        </div>
                      )}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={busyAction === 'submit_answer'}
                    className="inline-flex items-center gap-2 rounded-full bg-[#6D001A] px-7 py-3 text-sm font-bold text-white transition hover:bg-[#8A0826]"
                  >
                    <Send className="h-4 w-4" />
                    {busyAction === 'submit_answer' ? 'Submitting...' : 'Submit Explanation'}
                  </button>
                </div>
              </form>
            )}

            {/* Rating & Review Form (Completed Questions) */}
            {question.status === 'completed' && (
              <div className="rounded-3xl border border-white/10 bg-[#121214] p-7">
                <h2 className="text-lg font-bold text-white">Ratings &amp; Feedback</h2>

                {existingReview ? (
                  <div className="mt-4 rounded-2xl border border-[#6D001A] bg-[#000000] p-5">
                    <div className="flex items-center justify-between">
                      <div className="flex gap-1 text-[#F2B8C6]">
                        {Array.from({ length: existingReview.rating }).map((_, i) => (
                          <Star key={i} className="h-4 w-4 fill-current" />
                        ))}
                      </div>
                      <span className="text-xs text-zinc-400">
                        Clarity {existingReview.clarityRating}/5 · Usefulness {existingReview.usefulnessRating}/5
                      </span>
                    </div>
                    <p className="mt-3 text-sm text-zinc-200">{existingReview.comment}</p>
                    <div className="mt-2 text-xs text-zinc-500">— {existingReview.learnerName}</div>
                  </div>
                ) : isLearner ? (
                  <form onSubmit={handleSubmitReview} className="mt-4 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-3">
                      {[
                        { label: 'Overall Rating', val: rating, set: setRating },
                        { label: 'Explanation Clarity', val: clarityRating, set: setClarityRating },
                        { label: 'Usefulness', val: usefulnessRating, set: setUsefulnessRating },
                      ].map((item) => (
                        <div key={item.label} className="rounded-xl border border-white/10 bg-[#000000] p-3">
                          <div className="text-xs text-zinc-400">{item.label}</div>
                          <div className="mt-2 flex gap-1">
                            {[1, 2, 3, 4, 5].map((num) => (
                              <button
                                key={num}
                                type="button"
                                onClick={() => item.set(num)}
                                className="p-0.5"
                              >
                                <Star
                                  className={`h-5 w-5 ${
                                    num <= item.val
                                      ? 'fill-[#E85D75] text-[#E85D75]'
                                      : 'text-zinc-600'
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>

                    <textarea
                      rows={3}
                      required
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Share how clear and helpful this explanation was..."
                      className="w-full rounded-xl border border-white/10 bg-[#000000] p-3 text-sm text-white focus:border-[#6D001A] focus:outline-none"
                    />

                    <button
                      type="submit"
                      disabled={busyAction === 'review'}
                      className="rounded-full bg-[#6D001A] px-6 py-2.5 text-xs font-bold text-white"
                    >
                      Submit Rating &amp; Review
                    </button>
                  </form>
                ) : (
                  <p className="mt-2 text-xs text-zinc-400">
                    Waiting for learner rating and review.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Right 4 Columns: Payment Breakdown + 1:1 Messaging */}
          <div className="space-y-6 lg:col-span-4">
            <PaymentBreakdownCard
              offeredPrice={question.offeredPrice}
              paymentStatus={question.paymentStatus}
            />

            {/* Direct Messaging */}
            <div className="rounded-3xl border border-white/10 bg-[#121214] p-6">
              <h3 className="text-base font-bold text-white">Question Discussion</h3>
              <p className="mt-1 text-xs text-zinc-400">
                Direct 1:1 thread between learner and assigned explainer.
              </p>

              <div className="mt-4 max-h-80 space-y-2.5 overflow-y-auto pr-1">
                {threadMessages.length === 0 ? (
                  <p className="py-8 text-center text-xs text-zinc-500">
                    No messages yet.
                  </p>
                ) : (
                  threadMessages.map((m) => {
                    const mine = m.senderId === currentUser?.uid;
                    return (
                      <div
                        key={m.id}
                        className={`rounded-2xl p-3 text-xs ${
                          mine
                            ? 'ml-6 bg-[#6D001A]/30 text-white border border-[#6D001A]'
                            : 'mr-6 bg-[#000000] text-zinc-300 border border-white/10'
                        }`}
                      >
                        <div className="font-semibold text-[#F2B8C6]">{m.senderName}</div>
                        <p className="mt-1 leading-relaxed">{m.text}</p>
                        <div className="mt-1 text-[10px] text-zinc-500">
                          {formatDateTime(m.createdAt)}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {currentUser && (isLearner || isAssignedExplainer) && question.assignedExplainerId ? (
                <form onSubmit={handleSendMessage} className="mt-4 flex gap-2">
                  <input
                    type="text"
                    value={msgText}
                    onChange={(e) => setMsgText(e.target.value)}
                    placeholder="Send a message..."
                    className="flex-1 rounded-xl border border-white/10 bg-[#000000] px-3 py-2 text-xs text-white focus:border-[#6D001A] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#6D001A] px-3.5 py-2 text-xs font-bold text-white"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </form>
              ) : (
                <p className="mt-4 text-[11px] text-zinc-500">
                  Messaging unlocks once an explainer claims this question.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Report Modal */}
        {showReportModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
            <form
              onSubmit={handleReportSubmit}
              className="w-full max-w-md rounded-3xl border border-white/15 bg-[#121214] p-6"
            >
              <h3 className="text-lg font-bold text-white">Report Content or Dispute</h3>
              <p className="mt-1 text-xs text-zinc-400">
                Describe the issue for the DoubtX moderation team.
              </p>
              <textarea
                rows={4}
                required
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Reason for reporting..."
                className="mt-4 w-full rounded-xl border border-white/10 bg-[#000000] p-3 text-sm text-white focus:border-[#6D001A] focus:outline-none"
              />
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  className="rounded-full border border-white/15 px-4 py-2 text-xs text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-rose-500 px-5 py-2 text-xs font-bold text-white"
                >
                  Submit Report
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Delete Question Confirmation Modal */}
        {showDeleteModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
            <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#121214] p-6 shadow-2xl">
              <h3 className="text-lg font-bold text-white">Delete This Question?</h3>
              <p className="mt-2 break-words text-xs leading-relaxed text-zinc-400">
                This will remove <strong className="text-white">“{question.title}”</strong> and safely clean up its attachments without affecting the rest of your database or storage.
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="rounded-full border border-white/15 px-4 py-2 text-xs font-medium text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busyAction === 'delete'}
                  onClick={async () => {
                    setBusyAction('delete');
                    try {
                      await actions.deleteQuestion(question.id);
                      navigate(isLearner ? '/learner' : '/marketplace');
                    } catch (err) {
                      setShowDeleteModal(false);
                      notifyToast('error', err?.message || 'Unable to delete question.');
                    } finally {
                      setBusyAction('');
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-5 py-2 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-60"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {busyAction === 'delete' ? 'Deleting...' : 'Confirm Delete'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
