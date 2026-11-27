import { CheckCircle2, AlertTriangle, ShieldAlert, CircleDot } from 'lucide-react';
import type { EwsLevel } from '../types/bersatu';

interface EwsBadgeProps {
  ews: EwsLevel;
  size?: 'sm' | 'md';
}

const EWS_MAP: Record<
  EwsLevel,
  { label: string; bg: string; text: string; border: string; Icon: typeof CheckCircle2 }
> = {
  Hijau: {
    label: 'AMAN',
    bg: 'bg-[#DDF3E2]',
    text: 'text-[#188830]',
    border: 'border-[#188830]/25',
    Icon: CheckCircle2,
  },
  Kuning: {
    label: 'WASPADA',
    bg: 'bg-[#FFEFC2]',
    text: 'text-[#8A5700]',
    border: 'border-[#B67B00]/25',
    Icon: AlertTriangle,
  },
  Merah: {
    label: 'DARURAT',
    bg: 'bg-[#FDE3E1]',
    text: 'text-[#C62828]',
    border: 'border-[#C62828]/25',
    Icon: ShieldAlert,
  },
  '': {
    label: 'BELUM DINILAI',
    bg: 'bg-[#EFEBE1]',
    text: 'text-[#525D73]',
    border: 'border-[#DFD8C8]',
    Icon: CircleDot,
  },
};

export function EwsBadge({ ews, size = 'md' }: EwsBadgeProps) {
  const cfg = EWS_MAP[ews] || EWS_MAP[''];
  const Icon = cfg.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-bold tracking-wider uppercase whitespace-nowrap rounded-lg border ${cfg.bg} ${cfg.text} ${cfg.border} ${
        size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-[11.5px]'
      }`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      {cfg.label}
    </span>
  );
}
