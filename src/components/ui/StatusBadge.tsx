import { useLanguage } from '@/contexts/LanguageContext'
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  Clock,
  Eye,
  Globe,
  Lock,
  MessageSquare,
  MessageSquareWarning,
  Paperclip,
  Users,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { AttestationResponse, Visibility } from '@/types'

const statusClass = 'inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-semibold'

const reviewStatuses = {
  none: {
    icon: Circle,
    label: ['Dilaporkan sendiri', 'Self-reported'],
    color: 'bg-surface-subtle text-muted',
  },
  confirmed: {
    icon: CheckCircle2,
    label: ['Dikonfirmasi rekan', 'Confirmed by a teammate'],
    color: 'bg-success-surface text-success-ink',
  },
  'partially-confirmed': {
    icon: AlertCircle,
    label: ['Dikonfirmasi sebagian', 'Partially confirmed'],
    color: 'bg-warning-surface text-warning-ink',
  },
  disputed: {
    icon: MessageSquareWarning,
    label: ['Perlu klarifikasi', 'Needs clarification'],
    color: 'bg-warning-surface text-warning-ink',
  },
} as const

export function AttestationStatusBadge({
  response = 'none',
  count,
  className,
}: {
  response?: AttestationResponse | 'none'
  count?: number
  className?: string
}) {
  const { t } = useLanguage()
  const { icon: Icon, label, color } = reviewStatuses[response]
  return (
    <span className={cn(statusClass, color, className)}>
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      {t(label[0], label[1])}{response === 'confirmed' && count && count > 1 ? ` (${count})` : ''}
    </span>
  )
}

export function LinkedReviewBadge({ count }: { count: number }) {
  const { t } = useLanguage()
  if (!count) return <AttestationStatusBadge response="none" />

  return (
    <span className="linked-review">
      <MessageSquare size={14} aria-hidden="true" />
      {t(`${count} konfirmasi tertaut`, count === 1 ? '1 peer review linked' : `${count} peer reviews linked`)}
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
  const { t } = useLanguage()
  return (
    <span
      className={cn(
        statusClass,
        count > 0 ? 'bg-info-surface text-info-ink' : 'bg-surface-subtle text-muted',
        className
      )}
    >
      <Paperclip className="size-3.5 shrink-0" aria-hidden="true" />
      {count > 0 ? t(`${count} bukti terlampir`, count === 1 ? "1 evidence item" : `${count} evidence items`) : t("Belum ada bukti", "No evidence")}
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
  const { t } = useLanguage()
  const config: Record<
    Visibility,
    { label: string; icon: typeof Lock; style: string }
  > = {
    private: {
      label: t('Privat · hanya Anda', 'Private · only you'),
      icon: Lock,
      style: 'bg-surface-subtle text-muted',
    },
    collaborator: {
      label: t('Rekan terpilih', 'Selected collaborators'),
      icon: Users,
      style: 'bg-warning-surface text-warning-ink',
    },
    shared: {
      label: t('Dibagikan lewat tautan', 'Shared by link'),
      icon: Eye,
      style: 'bg-info-surface text-info-ink',
    },
    public: {
      label: t('Akses baca publik', 'Public read access'),
      icon: Globe,
      style: 'bg-success-surface text-success-ink',
    },
  }

  const item = config[visibility]
  const Icon = item.icon

  return (
    <span
      className={cn(
        statusClass,
        item.style,
        className
      )}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      {item.label}
    </span>
  )
}

export function PendingBadge({ label }: { label?: string }) {
  const { t } = useLanguage()
  return (
    <span className={cn(statusClass, 'bg-warning-surface text-warning-ink')}>
      <Clock className="size-3.5 shrink-0" aria-hidden="true" />
      {label ?? t('Menunggu konfirmasi', 'Awaiting review')}
    </span>
  )
}
