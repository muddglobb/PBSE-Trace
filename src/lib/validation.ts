import { z } from 'zod'

export const VISIBILITY_VALUES = ['private', 'collaborator', 'shared', 'public'] as const

export const PROJECT_CATEGORIES = [
  'course',
  'organization',
  'committee',
  'research',
  'competition',
  'internship',
  'volunteer',
  'personal',
  'other',
] as const

export const CONTRIBUTION_CATEGORIES = [
  'research',
  'development',
  'design',
  'coordination',
  'writing',
  'operations',
  'analysis',
  'communication',
  'logistics',
  'other',
] as const

export const ATTESTATION_RESPONSES = [
  'confirmed',
  'partially-confirmed',
  'disputed',
] as const

export const MAX_EVIDENCE_FILE_SIZE_BYTES = 10 * 1024 * 1024 // 10 MB

export const ALLOWED_EVIDENCE_MIME_PREFIXES = [
  'application/pdf',
  'image/',
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/vnd.openxmlformats-officedocument.',
  'application/msword',
  'application/vnd.ms-excel',
  'application/vnd.ms-powerpoint',
  'application/zip',
]

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/

export const projectInputSchema = z
  .object({
    title: z.string().trim().min(2, 'Nama proyek minimal 2 karakter').max(140, 'Nama proyek maksimal 140 karakter'),
    category: z.string().trim().min(1, 'Pilih kategori proyek'),
    description: z.string().trim().min(5, 'Deskripsi singkat minimal 5 karakter').max(2000),
    startedAt: z.string().regex(isoDateRegex, 'Tanggal mulai harus berformat YYYY-MM-DD'),
    endedAt: z
      .string()
      .optional()
      .transform((v) => (v && v.trim() !== '' ? v.trim() : undefined))
      .refine((v) => !v || isoDateRegex.test(v), 'Tanggal selesai harus berformat YYYY-MM-DD'),
    role: z.string().trim().min(2, 'Peran minimal 2 karakter').max(120),
    organizationName: z
      .string()
      .optional()
      .transform((v) => (v && v.trim() !== '' ? v.trim() : undefined)),
    visibility: z.enum(VISIBILITY_VALUES).default('private'),
  })
  .refine((data) => !data.endedAt || data.endedAt >= data.startedAt, {
    message: 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai',
    path: ['endedAt'],
  })

export type ProjectInput = z.infer<typeof projectInputSchema>

export const contributionInputSchema = z
  .object({
    projectUri: z.string().url('Pilih proyek yang valid'),
    title: z.string().trim().min(3, 'Judul kontribusi minimal 3 karakter').max(160),
    description: z.string().trim().min(10, 'Jelaskan apa yang kamu kerjakan (minimal 10 karakter)').max(4000),
    category: z.enum(CONTRIBUTION_CATEGORIES),
    startedAt: z.string().regex(isoDateRegex, 'Tanggal mulai harus berformat YYYY-MM-DD'),
    endedAt: z
      .string()
      .optional()
      .transform((v) => (v && v.trim() !== '' ? v.trim() : undefined))
      .refine((v) => !v || isoDateRegex.test(v), 'Tanggal selesai harus berformat YYYY-MM-DD'),
    outputSummary: z
      .string()
      .optional()
      .transform((v) => (v && v.trim() !== '' ? v.trim() : undefined)),
    status: z.enum(['Draft', 'Recorded', 'Archived']).default('Recorded'),
    visibility: z.enum(VISIBILITY_VALUES).default('private'),
  })
  .refine((data) => !data.endedAt || data.endedAt >= data.startedAt, {
    message: 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai',
    path: ['endedAt'],
  })

export type ContributionInput = z.infer<typeof contributionInputSchema>

export const externalEvidenceInputSchema = z.object({
  name: z.string().trim().min(2, 'Judul bukti minimal 2 karakter').max(140),
  externalUrl: z
    .string()
    .trim()
    .url('Masukkan URL yang valid (diawali https:// atau http://)')
    .refine((u) => u.startsWith('https://') || u.startsWith('http://'), 'URL harus menggunakan protokol http atau https'),
  description: z.string().trim().min(3, 'Deskripsi bukti minimal 3 karakter').max(1000),
  visibility: z.enum(VISIBILITY_VALUES).default('private'),
})

export type ExternalEvidenceInput = z.infer<typeof externalEvidenceInputSchema>

export const fileEvidenceMetaSchema = z.object({
  description: z.string().trim().min(3, 'Deskripsi bukti minimal 3 karakter').max(1000),
  visibility: z.enum(VISIBILITY_VALUES).default('private'),
})

export const attestationInputSchema = z.object({
  contributionUri: z.string().url('URI kontribusi tidak valid'),
  response: z.enum(ATTESTATION_RESPONSES),
  scopeDescription: z
    .string()
    .trim()
    .min(5, 'Jelaskan cakupan kerja yang kamu ketahui/konfirmasi (minimal 5 karakter)')
    .max(1000),
  comment: z
    .string()
    .optional()
    .transform((v) => (v && v.trim() !== '' ? v.trim() : undefined)),
})

export type AttestationInput = z.infer<typeof attestationInputSchema>

export const portfolioInputSchema = z.object({
  title: z.string().trim().min(3, 'Judul portofolio minimal 3 karakter').max(140),
  description: z.string().trim().min(5, 'Deskripsi singkat minimal 5 karakter').max(1500),
  contributionUris: z.array(z.string().url()).min(1, 'Pilih minimal satu kontribusi'),
})

export type PortfolioInput = z.infer<typeof portfolioInputSchema>

export const TASK_STATUS_VALUES = ['pending', 'in-progress', 'completed'] as const

export const taskInputSchema = z.object({
  title: z.string().trim().min(3, 'Judul tugas minimal 3 karakter').max(160),
  description: z.string().trim().min(5, 'Deskripsi tugas minimal 5 karakter').max(2000),
  assigneeWebId: z
    .string()
    .trim()
    .url('Pilih anggota penerima tugas yang memiliki WebID valid')
    .refine((u) => u.startsWith('https://') || u.startsWith('http://'), 'WebID harus menggunakan http/https'),
  dueAt: z
    .string()
    .optional()
    .transform((v) => (v && v.trim() !== '' ? v.trim() : undefined))
    .refine((v) => !v || isoDateRegex.test(v), 'Tenggat waktu harus berformat YYYY-MM-DD'),
})

export type TaskInput = z.infer<typeof taskInputSchema>

export const webIdSchema = z
  .string()
  .trim()
  .url('WebID harus berupa URL yang valid (contoh: https://nama.solidcommunity.net/profile/card#me)')
  .refine((u) => u.startsWith('https://') || u.startsWith('http://'), 'WebID harus menggunakan http/https')

export function validateEvidenceFile(file: File): string | null {
  if (file.size > MAX_EVIDENCE_FILE_SIZE_BYTES) {
    return 'Ukuran file melebihi batas maksimum 10 MB.'
  }
  const type = file.type || 'application/octet-stream'
  const allowed = ALLOWED_EVIDENCE_MIME_PREFIXES.some((prefix) => type.startsWith(prefix))
  if (!allowed) {
    return `Tipe file "${type}" tidak didukung. Gunakan PDF, gambar, dokumen Office, CSV, Markdown, teks, atau ZIP.`
  }
  return null
}
