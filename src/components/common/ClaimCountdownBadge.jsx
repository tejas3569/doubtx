import React, { useEffect, useState } from 'react';
import { Timer } from 'lucide-react';
import { formatCountdown, getClaimRemainingMs } from '../../utils/formatters';

export function ClaimCountdownBadge({ claimedAt, status, onExpired }) {
  const isWaitingForAnswer = ['claimed', 'in_progress'].includes(status) && Boolean(claimedAt);
  const [remainingMs, setRemainingMs] = useState(() =>
    isWaitingForAnswer ? getClaimRemainingMs(claimedAt) : null
  );

  useEffect(() => {
    if (!isWaitingForAnswer) return undefined;
    const update = () => {
      const ms = getClaimRemainingMs(claimedAt);
      setRemainingMs(ms);
      if (ms === 0 && onExpired) {
        onExpired();
      }
    };
    update();
    const intervalMs = remainingMs !== null && remainingMs < 120000 ? 1000 : 15000;
    const id = setInterval(update, intervalMs);
    return () => clearInterval(id);
  }, [claimedAt, isWaitingForAnswer, onExpired, remainingMs !== null && remainingMs < 120000]);

  if (!isWaitingForAnswer || remainingMs === null) return null;

  const urgent = remainingMs < 30 * 60 * 1000;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
        urgent
          ? 'border-amber-500/45 bg-amber-500/15 text-amber-200'
          : 'border-white/15 bg-white/5 text-zinc-300'
      }`}
      title="If no explanation is submitted within 3 hours of claiming, the question automatically resets to open."
    >
      <Timer className="h-3 w-3 shrink-0 text-[#E85D75]" />
      {remainingMs <= 0
        ? 'Expired — resetting'
        : `Answer due in ${formatCountdown(remainingMs)}`}
    </span>
  );
}
