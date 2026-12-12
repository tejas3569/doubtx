import React from 'react';
import { QUESTION_STATUS_META } from '../../utils/formatters';

export function StatusBadge({ status }) {
  const meta = QUESTION_STATUS_META[status] || {
    label: status || 'Unknown',
    badgeClass: 'bg-zinc-800 text-zinc-300 border-zinc-700',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {meta.label}
    </span>
  );
}
