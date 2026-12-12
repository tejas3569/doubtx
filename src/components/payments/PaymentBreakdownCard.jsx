import React from 'react';
import { ShieldAlert, IndianRupee, CheckCircle2, Clock } from 'lucide-react';
import { calculateCommissionSplit, formatINR } from '../../utils/formatters';

export function PaymentBreakdownCard({ offeredPrice, paymentStatus = 'simulated_escrow_held', compact = false }) {
  const { gross, commission, net, ratePercent } = calculateCommissionSplit(offeredPrice);

  const statusMeta = {
    simulated_escrow_held: {
      label: 'Simulated Hold (Pending Approval)',
      color: 'text-amber-200 bg-amber-500/15 border-amber-500/35',
      icon: Clock,
    },
    simulated_released: {
      label: 'Simulated Settlement Released',
      color: 'text-emerald-200 bg-emerald-500/15 border-emerald-500/35',
      icon: CheckCircle2,
    },
  }[paymentStatus] || {
    label: 'Simulated Mode',
    color: 'text-zinc-200 bg-zinc-800 border-zinc-700',
    icon: IndianRupee,
  };

  const StatusIcon = statusMeta.icon;

  return (
    <div className="rounded-2xl border border-white/15 bg-[#121214] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          INR Payment &amp; Commission Breakdown
        </span>
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusMeta.color}`}>
          <StatusIcon className="h-3 w-3" />
          {statusMeta.label}
        </span>
      </div>

      <div className={`mt-4 grid gap-3 ${compact ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-3'}`}>
        <div className="rounded-xl border border-white/10 bg-[#000000] p-3">
          <div className="text-[11px] text-zinc-400">Learner Offer</div>
          <div className="mt-1 text-lg font-extrabold text-white">{formatINR(gross)}</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#000000] p-3">
          <div className="text-[11px] text-zinc-400">Platform Fee ({ratePercent}%)</div>
          <div className="mt-1 text-lg font-bold text-zinc-300">{formatINR(commission)}</div>
        </div>
        <div className="rounded-xl border border-[#6D001A] bg-[#6D001A]/30 p-3">
          <div className="text-[11px] text-[#F2B8C6]">Explainer Net</div>
          <div className="mt-1 text-lg font-extrabold text-white">{formatINR(net)}</div>
        </div>
      </div>

      <div className="mt-3 flex items-start gap-2 rounded-xl border border-white/10 bg-[#000000] p-3 text-[11px] leading-relaxed text-zinc-300">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#E85D75]" />
        <span>
          <strong className="text-white">Simulated Payment Mode (Development):</strong> No real money is charged or transferred. Real payments remain disabled until a compliant gateway and server-side signature verification are configured.
        </span>
      </div>
    </div>
  );
}
