import React, { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { formatCountdown, getRetentionRemainingMs } from '../../utils/formatters';

export function RetentionCountdownBadge({ answeredAt, status, onExpired }) {
  const isAnswered = ['submitted', 'revision_requested', 'completed'].includes(status) && Boolean(answeredAt);
  const [remainingMs, setRemainingMs] = useState(() =>
    isAnswered ? getRetentionRemainingMs(answeredAt) : null
  );

  useEffect(() => {
    if (!isAnswered) return undefined;
    const update = () => {
      const ms = getRetentionRemainingMs(answeredAt);
      setRemainingMs(ms);
      if (ms === 0 && onExpired) {
        onExpired();
      }
    };
    update();
    const id = setInterval(update, 30000);
    return () => clearInterval(id);
  }, [answeredAt, isAnswered, onExpired]);

  if (!isAnswered || remainingMs === null) return null;

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-zinc-300"
      title="Answered questions and their attachments automatically delete from the database 30 hours after an answer is submitted."
    >
      <Clock className="h-3 w-3 shrink-0 text-[#F2B8C6]" />
      {remainingMs <= 0
        ? 'Retention ended — cleaning up'
        : `Auto-deletes in ${formatCountdown(remainingMs)}`}
    </span>
  );
}
