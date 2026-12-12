import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UploadCloud,
  FileText,
  Image as ImageIcon,
  Eye,
  ArrowLeft,
  CheckCircle2,
  BrainCircuit,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { PlatformRulesBanner } from '../components/common/PlatformRulesBanner';
import { PaymentBreakdownCard } from '../components/payments/PaymentBreakdownCard';
import { aiDetectSubject } from '../services/aiArchitecture';
import { formatFileSize, formatINR } from '../utils/formatters';

export function UploadDoubtPage() {
  const { subjects, actions } = useMarketplace();
  const navigate = useNavigate();

  const activeSubjects = subjects.filter((s) => s.active);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subject, setSubject] = useState(activeSubjects[0]?.name || 'Mathematics');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('Intermediate');
  const [expectedFormat, setExpectedFormat] = useState('Either');
  const [deadline, setDeadline] = useState(() => {
    const d = new Date(Date.now() + 3 * 86400000);
    return d.toISOString().split('T')[0];
  });
  const [offeredPrice, setOfferedPrice] = useState(500);
  const [files, setFiles] = useState([]);
  const [previewMode, setPreviewMode] = useState(false);
  const [aiNotice, setAiNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    const picked = Array.from(e.target.files || []);
    const valid = picked.filter(
      (f) => f.type.startsWith('image/') || f.type === 'application/pdf'
    );
    if (valid.length !== picked.length) {
      setError('Only image files and PDF documents are supported.');
    } else {
      setError('');
    }
    setFiles((prev) => [...prev, ...valid].slice(0, 4));
  };

  const removeFile = (idx) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAiCheck = async () => {
    const res = await aiDetectSubject(description || title);
    setAiNotice(res.message);
  };

  const validateBeforePreview = () => {
    if (title.trim().length < 8) return 'Please provide a descriptive question title (min 8 characters).';
    if (description.trim().length < 15) return 'Please describe your doubt clearly (min 15 characters).';
    if (!topic.trim()) return 'Please enter a topic name.';
    if (Number(offeredPrice) < 50) return 'Minimum offered price is ₹50.';
    return '';
  };

  const handleEnterPreview = (e) => {
    e.preventDefault();
    const err = validateBeforePreview();
    if (err) {
      setError(err);
      return;
    }
    setError('');
    setPreviewMode(true);
  };

  const handleConfirmPublish = async () => {
    setSubmitting(true);
    setError('');
    try {
      const created = await actions.createQuestion({
        title,
        description,
        subject,
        topic,
        difficulty,
        expectedFormat,
        deadline,
        offeredPrice: Number(offeredPrice),
        files,
      });
      navigate(`/questions/${created.id}`);
    } catch (err) {
      setError(err?.message || 'Failed to publish doubt.');
      setPreviewMode(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#000000] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#F2B8C6]">
              Learner Workspace
            </span>
            <h1 className="mt-1 text-3xl font-extrabold text-white">
              {previewMode ? 'Preview Your Doubt Before Publishing' : 'Upload a New Doubt'}
            </h1>
          </div>
          {previewMode && (
            <button
              type="button"
              onClick={() => setPreviewMode(false)}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-white hover:border-[#6D001A]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Edit
            </button>
          )}
        </div>

        {error && (
          <div className="mb-6 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
            {error}
          </div>
        )}

        <div className="mb-6">
          <PlatformRulesBanner compact />
        </div>

        {previewMode ? (
          <div className="space-y-6">
            <div className="rounded-3xl border border-[#6D001A] bg-[#121214] p-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full bg-[#6D001A]/30 px-3 py-1 text-xs font-semibold text-[#F2B8C6]">
                    {subject}
                  </span>
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-zinc-200">
                    {topic}
                  </span>
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-zinc-200">
                    {difficulty}
                  </span>
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-zinc-200">
                    Format: {expectedFormat}
                  </span>
                </div>
                <span className="text-xl font-extrabold text-[#F2B8C6]">
                  {formatINR(offeredPrice)}
                </span>
              </div>

            <h2 className="mt-4 break-words text-2xl font-extrabold text-white">{title}</h2>
              <p className="mt-3 break-words whitespace-pre-wrap text-sm leading-relaxed text-zinc-300">
                {description}
              </p>

              <div className="mt-5 text-xs text-zinc-400">
                Required completion date: <strong className="text-white">{deadline}</strong>
              </div>

              {files.length > 0 && (
                <div className="mt-5 border-t border-white/10 pt-4">
                  <div className="text-xs font-semibold text-zinc-400">Attachments ({files.length})</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {files.map((f, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#000000] px-3 py-1.5 text-xs text-zinc-200"
                      >
                        {f.type === 'application/pdf' ? (
                          <FileText className="h-3.5 w-3.5 text-[#F2B8C6]" />
                        ) : (
                          <ImageIcon className="h-3.5 w-3.5 text-[#F2B8C6]" />
                        )}
                        {f.name} ({formatFileSize(f.size)})
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <PaymentBreakdownCard offeredPrice={offeredPrice} />

            <div className="flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={() => setPreviewMode(false)}
                className="rounded-full border border-white/15 px-6 py-3 text-sm font-semibold text-zinc-200 hover:text-white"
              >
                Edit Details
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmPublish}
                className="inline-flex items-center gap-2 rounded-full bg-[#6D001A] px-8 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-[#8A0826] disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" />
                {submitting ? 'Publishing...' : 'Confirm & Publish to Marketplace'}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleEnterPreview} className="space-y-6 rounded-3xl border border-white/10 bg-[#121214] p-7">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Question Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Prove convergence rate of Gradient Descent on L-smooth convex functions"
                className="w-full rounded-xl border border-white/10 bg-[#000000] px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:border-[#6D001A] focus:outline-none"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  Detailed Question Description
                </label>
                <button
                  type="button"
                  onClick={handleAiCheck}
                  className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] text-zinc-300 hover:border-[#6D001A]"
                >
                  <BrainCircuit className="h-3 w-3 text-[#F2B8C6]" />
                  AI Subject Auto-Detect (Stub)
                </button>
              </div>
              <textarea
                rows={5}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain what you already tried, where you are stuck, and what level of rigor you need..."
                className="w-full rounded-xl border border-white/10 bg-[#000000] p-4 text-sm text-white placeholder:text-zinc-600 focus:border-[#6D001A] focus:outline-none"
              />
              {aiNotice && (
                <p className="mt-1.5 text-[11px] text-amber-300">{aiNotice}</p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  Subject
                </label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#000000] px-4 py-3 text-sm text-white focus:border-[#6D001A] focus:outline-none"
                >
                  {activeSubjects.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  Topic Name
                </label>
                <input
                  type="text"
                  required
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Convex Optimization"
                  className="w-full rounded-xl border border-white/10 bg-[#000000] px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:border-[#6D001A] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="min-w-0">
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  Difficulty
                </label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#000000] px-3 py-3 text-sm text-white focus:border-[#6D001A] focus:outline-none"
                >
                  {['Beginner', 'Intermediate', 'Advanced', 'Expert'].map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  Expected Format
                </label>
                <select
                  value={expectedFormat}
                  onChange={(e) => setExpectedFormat(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#000000] px-3 py-3 text-sm text-white focus:border-[#6D001A] focus:outline-none"
                >
                  {['Written', 'Video', 'Either'].map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  Required By
                </label>
                <input
                  type="date"
                  required
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#000000] px-3 py-3 text-sm text-white focus:border-[#6D001A] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  Offered Price (₹)
                </label>
                <input
                  type="number"
                  min={50}
                  max={100000}
                  required
                  value={offeredPrice}
                  onChange={(e) => setOfferedPrice(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#000000] px-3 py-3 text-sm font-bold text-[#F2B8C6] focus:border-[#6D001A] focus:outline-none"
                />
              </div>
            </div>

            {/* File Attachments */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Attach Images or PDFs (Up to 4 files)
              </label>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-white/20 bg-[#000000] p-6 text-center transition hover:border-[#6D001A]">
                <UploadCloud className="h-7 w-7 text-[#F2B8C6]" />
                <span className="mt-2 text-sm font-medium text-white">
                  Click to upload problem images or PDF handouts
                </span>
                <span className="mt-1 text-xs text-zinc-500">PNG, JPG, WebP, or PDF (max 15MB)</span>
                <input
                  type="file"
                  multiple
                  accept="image/*,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {files.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {files.map((f, idx) => (
                    <div
                      key={idx}
                      className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#000000] px-3 py-1.5 text-xs text-zinc-200"
                    >
                      <span>{f.name} ({formatFileSize(f.size)})</span>
                      <button
                        type="button"
                        onClick={() => removeFile(idx)}
                        className="text-zinc-500 hover:text-rose-400"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <PaymentBreakdownCard offeredPrice={offeredPrice} compact />

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-full bg-[#6D001A] px-7 py-3 text-sm font-bold text-white transition hover:bg-[#8A0826]"
              >
                <Eye className="h-4 w-4" />
                Preview Before Submission
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
