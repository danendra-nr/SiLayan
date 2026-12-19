import { CheckCircle2, Clock, FileCheck2, XCircle } from 'lucide-react';
import type { RequestStatus } from '@/lib/types';

const STATUS_CONFIG: Record<
  RequestStatus,
  { label: string; classes: string; icon: React.ComponentType<{ className?: string }> }
> = {
  PENDING: {
    label: 'Menunggu Verifikasi',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: Clock,
  },
  PROCESSING: {
    label: 'Diproses / Menunggu TTD Kades',
    classes: 'bg-sky-50 text-sky-800 border-sky-200',
    icon: FileCheck2,
  },
  REJECTED: {
    label: 'Ditolak',
    classes: 'bg-rose-50 text-rose-800 border-rose-200',
    icon: XCircle,
  },
  COMPLETED: {
    label: 'Selesai',
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    icon: CheckCircle2,
  },
};

export function StatusBadge({ status }: { status: RequestStatus }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.PENDING;
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${cfg.classes}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {cfg.label}
    </span>
  );
}
