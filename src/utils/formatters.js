export const PLATFORM_COMMISSION_RATE = 0.15;

export function formatINR(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function calculateCommissionSplit(grossAmount) {
  const gross = Math.max(0, Number(grossAmount || 0));
  const commission = Math.round(gross * PLATFORM_COMMISSION_RATE);
  const net = gross - commission;
  return { gross, commission, net, ratePercent: Math.round(PLATFORM_COMMISSION_RATE * 100) };
}

export function formatDate(isoOrTimestamp) {
  if (!isoOrTimestamp) return '—';
  const date = isoOrTimestamp?.toDate
    ? isoOrTimestamp.toDate()
    : new Date(isoOrTimestamp);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(isoOrTimestamp) {
  if (!isoOrTimestamp) return '—';
  const date = isoOrTimestamp?.toDate
    ? isoOrTimestamp.toDate()
    : new Date(isoOrTimestamp);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatFileSize(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const QUESTION_STATUS_META = {
  open: { label: 'Open in Marketplace', badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  claimed: { label: 'Claimed', badgeClass: 'bg-[#6D001A]/45 text-[#F2B8C6] border-[#6D001A]' },
  in_progress: { label: 'In Progress', badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30' },
  submitted: { label: 'Explanation Submitted', badgeClass: 'bg-white/15 text-white border-white/30' },
  revision_requested: { label: 'Revision Requested', badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  completed: { label: 'Completed', badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40' },
  flagged: { label: 'Moderated / Held', badgeClass: 'bg-rose-500/20 text-rose-200 border-rose-500/40' },
};
