import {
  AlertCircle,
  CheckCircle2,
  Circle,
  Clock,
  Eye,
  Globe,
  Lock,
  MessageSquareWarning,
  Paperclip,
  Users,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { AttestationResponse, Visibility } from '@/types'

/**
 * Honest 3-dimension status badges (TRACE Design System §3.3 & §9.7):
 * Always pairs an icon with explicit text — never claims "100% verified".
 */
export function AttestationStatusBadge({
  response,
  count,
  className,
}: {
  response?: AttestationResponse | 'none'
  count?: number
  className?: string
}) {
  if (!response || response === 'none') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-[#F0EFF5] text-[#505267]',
          className
        )}
      >
        <Circle className="w-3.5 h-3.5" />
        Self-reported
      </span>
    )
  }

  if (response === 'confirmed') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-[#DDF5EF] text-[#145E55]',
          className
        )}
      >
        <CheckCircle2 className="w-3.5 h-3.5" />
        Dikonfirmasi rekan{count && count > 1 ? ` (${count})` : ''}
      </span>
    )
  }

  if (response === 'partially-confirmed') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-[#FCEAD9] text-[#70451E]',
          className
        )}
      >
        <AlertCircle className="w-3.5 h-3.5" />
        Dikonfirmasi sebagian
      </span>
    )
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-[#EEE8F2] text-[#573B5D]',
        className
      )}
    >
      <MessageSquareWarning className="w-3.5 h-3.5" />
      Perlu klarifikasi
    </span>
  )
}

export function EvidenceCountBadge({
  count,
  className,
}: {
  count: number
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full',
        count > 0 ? 'bg-[#E1EDFF] text-[#214D71]' : 'bg-[#F0EFF5] text-[#505267]',
        className
      )}
    >
      <Paperclip className="w-3.5 h-3.5" />
      {count > 0 ? `${count} bukti terlampir` : 'Belum ada bukti'}
    </span>
  )
}

export function VisibilityBadge({
  visibility,
  className,
}: {
  visibility: Visibility
  className?: string
}) {
  const config: Record<
    Visibility,
    { label: string; icon: typeof Lock; style: string }
  > = {
    private: {
      label: 'Privat (hanya kamu)',
      icon: Lock,
      style: 'bg-[#F0EFF5] text-[#505267]',
    },
    collaborator: {
      label: 'Kolaborator terpilih',
      icon: Users,
      style: 'bg-[#FFF1C7] text-[#694A08]',
    },
    shared: {
      label: 'Dibagikan via tautan',
      icon: Eye,
      style: 'bg-[#E1EDFF] text-[#214D71]',
    },
    public: {
      label: 'Publik (ACL read)',
      icon: Globe,
      style: 'bg-[#DDF5EF] text-[#145E55]',
    },
  }

  const item = config[visibility]
  const Icon = item.icon

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full',
        item.style,
        className
      )}
    >
      <Icon className="w-3.5 h-3.5" />
      {item.label}
    </span>
  )
}

export function PendingBadge({ label = 'Menunggu konfirmasi' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-[#FFF1C7] text-[#694A08]">
      <Clock className="w-3.5 h-3.5" />
      {label}
    </span>
  )
}
