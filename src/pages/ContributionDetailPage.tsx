import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Code2,
  Copy,
  FileUp,
  Link2,
  Loader2,
  Shield,
  Trash2,
  UserPlus,
  UserX,
} from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import {
  AttestationStatusBadge,
  EvidenceCountBadge,
  VisibilityBadge,
} from '@/components/ui/StatusBadge'
import { EvidenceCard } from '@/components/ui/EvidenceCard'
import { ErrorBanner, PodConnectPrompt } from '@/components/ui/PodConnectPrompt'
import { JsonLdPreviewModal } from '@/components/ui/JsonLdPreviewModal'
import { useSolidAuth } from '@/hooks/useSolidAuth'
import {
  deleteContribution,
  getContribution,
  linkAttestationToContribution,
  setContributionVisibility,
} from '@/services/contributionService'
import { getProject } from '@/services/projectService'
import {
  addExternalEvidence,
  deleteEvidence,
  listEvidencesByUris,
  setEvidencePublicRead,
  uploadFileEvidence,
} from '@/services/evidenceService'
import {
  grantCollaboratorAttestationAccess,
  listAttestationsByUris,
  revokeCollaboratorAttestationAccess,
} from '@/services/attestationService'
import {
  describeSolidError,
  getResourceAccessSummary,
  setResourceAgentRead,
} from '@/lib/solid'
import { resolveProjectTeammates } from '@/services/projectFeedService'
import { contributionToJsonLd } from '@/lib/jsonld'
import { formatDate, formatDateRange } from '@/lib/utils'
import type {
  Attestation,
  Contribution,
  Evidence,
  Project,
  ResourceAccessSummary,
} from '@/types'

export default function ContributionDetailPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const uri = searchParams.get('uri') || ''
  const { session, podUrl, isLoggedIn, podReady } = useSolidAuth()

  const [contribution, setContribution] = useState<Contribution | null>(null)
  const [project, setProject] = useState<Project | null>(null)
  const [evidences, setEvidences] = useState<Evidence[]>([])
  const [attestations, setAttestations] = useState<Attestation[]>([])
  const [accessSummary, setAccessSummary] = useState<ResourceAccessSummary | null>(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionMessage, setActionMessage] = useState<string | null>(null)
  const [showJsonLd, setShowJsonLd] = useState(false)

  // Evidence form state
  const [evidenceMode, setEvidenceMode] = useState<'none' | 'link' | 'file'>('none')
  const [evName, setEvName] = useState('')
  const [evUrl, setEvUrl] = useState('')
  const [evDesc, setEvDesc] = useState('')
  const [evFile, setEvFile] = useState<File | null>(null)
  const [savingEv, setSavingEv] = useState(false)

  // Attestation request & link state
  const [collabWebId, setCollabWebId] = useState('')
  const [granting, setGranting] = useState(false)
  const [generatedReviewLink, setGeneratedReviewLink] = useState<string | null>(null)
  const [copiedLink, setCopiedLink] = useState(false)
  const [attestationUriInput, setAttestationUriInput] = useState('')
  const [linkingAtt, setLinkingAtt] = useState(false)
  const [updatingAcl, setUpdatingAcl] = useState(false)

  const loadAll = useCallback(async () => {
    if (!uri || !isLoggedIn || !podReady) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const c = await getContribution(uri, session.fetch)
      if (!c) {
        setError('Kontribusi tidak ditemukan di Solid Pod.')
        setContribution(null)
        return
      }
      setContribution(c)

      const [proj, evs, atts, acl] = await Promise.all([
        c.projectUri ? getProject(c.projectUri, session.fetch).catch(() => null) : Promise.resolve(null),
        listEvidencesByUris(c.evidenceUris, session.fetch),
        listAttestationsByUris(c.attestationUris, session.fetch),
        getResourceAccessSummary(session, c.uri).catch(() => null),
      ])

      setProject(proj)
      setEvidences(evs)
      setAttestations(atts)
      setAccessSummary(acl)
    } catch (err) {
      setError(describeSolidError(err, 'Gagal memuat detail kontribusi dari Solid Pod.'))
    } finally {
      setLoading(false)
    }
  }, [uri, session, isLoggedIn, podReady])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  const shareEvidenceWithProjectTeammates = useCallback(
    async (ev: Evidence) => {
      if (!project || !session.info.webId) return
      const teammates = await resolveProjectTeammates(
        project,
        session.info.webId,
        session.fetch
      ).catch(() => [])
      for (const mate of teammates) {
        await setResourceAgentRead(session, ev.uri, mate.webId, true).catch(() => {})
        if (ev.kind === 'file' && ev.resourceUri) {
          await setResourceAgentRead(session, ev.resourceUri, mate.webId, true).catch(() => {})
        }
      }
    },
    [project, session]
  )

  const handleAddLinkEvidence = async (e: FormEvent) => {
    e.preventDefault()
    if (!contribution || !podUrl) return
    setSavingEv(true)
    setError(null)
    try {
      const res = await addExternalEvidence(session, podUrl, contribution, {
        name: evName,
        externalUrl: evUrl,
        description: evDesc,
        visibility: contribution.visibility === 'public' ? 'public' : contribution.visibility,
      })
      await shareEvidenceWithProjectTeammates(res.evidence)
      setContribution(res.contribution)
      setEvidences((prev) => [...prev, res.evidence])
      setEvName('')
      setEvUrl('')
      setEvDesc('')
      setEvidenceMode('none')
      setActionMessage('Bukti tautan berhasil disimpan sebagai schema:DigitalDocument di Pod.')
    } catch (err) {
      setError(describeSolidError(err, 'Gagal menyimpan bukti tautan.'))
    } finally {
      setSavingEv(false)
    }
  }

  const handleUploadFileEvidence = async (e: FormEvent) => {
    e.preventDefault()
    if (!contribution || !podUrl || !evFile) return
    setSavingEv(true)
    setError(null)
    try {
      const res = await uploadFileEvidence(
        session,
        podUrl,
        contribution,
        evFile,
        evDesc,
        contribution.visibility === 'public' ? 'public' : contribution.visibility
      )
      await shareEvidenceWithProjectTeammates(res.evidence)
      setContribution(res.contribution)
      setEvidences((prev) => [...prev, res.evidence])
      setEvFile(null)
      setEvDesc('')
      setEvidenceMode('none')
      setActionMessage('File bukti berhasil diunggah ke Solid Pod sebagai schema:MediaObject.')
    } catch (err) {
      setError(describeSolidError(err, 'Gagal mengunggah file bukti ke Pod.'))
    } finally {
      setSavingEv(false)
    }
  }

  const handleDeleteEvidence = async (ev: Evidence) => {
    if (!contribution) return
    if (!window.confirm(`Hapus bukti "${ev.name}" dari Solid Pod?`)) return
    try {
      const updated = await deleteEvidence(session, contribution, ev)
      setContribution(updated)
      setEvidences((prev) => prev.filter((item) => item.uri !== ev.uri))
      setActionMessage('Bukti berhasil dihapus dari Pod.')
    } catch (err) {
      setError(describeSolidError(err, 'Gagal menghapus bukti.'))
    }
  }

  const handleToggleEvidencePublic = async (ev: Evidence) => {
    try {
      const updated = await setEvidencePublicRead(session, ev, ev.visibility !== 'public')
      setEvidences((prev) => prev.map((item) => (item.uri === updated.uri ? updated : item)))
      setActionMessage(
        updated.visibility === 'public'
          ? `Bukti "${updated.name}" sekarang dapat dibaca publik.`
          : `Bukti "${updated.name}" dikembalikan ke privat.`
      )
    } catch (err) {
      setError(describeSolidError(err, 'Gagal mengubah izin akses bukti di Pod.'))
    }
  }

  const handleGrantCollaborator = async (e: FormEvent) => {
    e.preventDefault()
    if (!contribution) return
    setGranting(true)
    setError(null)
    try {
      const { reviewLink } = await grantCollaboratorAttestationAccess(
        session,
        collabWebId,
        contribution,
        evidences
      )
      setGeneratedReviewLink(reviewLink)
      setCollabWebId('')
      const acl = await getResourceAccessSummary(session, contribution.uri).catch(() => null)
      setAccessSummary(acl)
      setActionMessage(
        'Izin baca khusus kolaborator berhasil diberikan di Solid Pod. Kirim tautan review ke rekanmu.'
      )
    } catch (err) {
      setError(describeSolidError(err, 'Gagal memberi izin akses ke WebID kolaborator.'))
    } finally {
      setGranting(false)
    }
  }

  const handleRevokeCollaborator = async (agentWebId: string) => {
    if (!contribution) return
    try {
      await revokeCollaboratorAttestationAccess(session, agentWebId, contribution, evidences)
      const acl = await getResourceAccessSummary(session, contribution.uri).catch(() => null)
      setAccessSummary(acl)
      setActionMessage(`Akses baca untuk ${agentWebId} telah dicabut di Solid Pod.`)
    } catch (err) {
      setError(describeSolidError(err, 'Gagal mencabut akses kolaborator.'))
    }
  }

  const handleLinkAttestation = async (e: FormEvent) => {
    e.preventDefault()
    if (!contribution || !attestationUriInput.trim()) return
    setLinkingAtt(true)
    setError(null)
    try {
      const updated = await linkAttestationToContribution(
        session,
        contribution,
        attestationUriInput.trim()
      )
      setContribution(updated)
      setAttestationUriInput('')
      const atts = await listAttestationsByUris(updated.attestationUris, session.fetch)
      setAttestations(atts)
      setActionMessage('URI konfirmasi (schema:Review) berhasil ditautkan ke kontribusi ini.')
    } catch (err) {
      setError(describeSolidError(err, 'Gagal menautkan URI attestasi.'))
    } finally {
      setLinkingAtt(false)
    }
  }

  const handleTogglePublic = async () => {
    if (!contribution) return
    setUpdatingAcl(true)
    setError(null)
    try {
      const nextVis = contribution.visibility === 'public' ? 'private' : 'public'
      const updated = await setContributionVisibility(session, contribution, nextVis)
      setContribution(updated)
      const acl = await getResourceAccessSummary(session, updated.uri).catch(() => null)
      setAccessSummary(acl)
      setActionMessage(
        nextVis === 'public'
          ? 'Kontribusi sekarang berstatus Publik (ACL public: read aktif di Solid Pod).'
          : 'Kontribusi dikembalikan ke Privat (ACL public: read dicabut di Solid Pod).'
      )
    } catch (err) {
      setError(describeSolidError(err, 'Gagal mengubah ACL visibilitas di Pod.'))
    } finally {
      setUpdatingAcl(false)
    }
  }

  const handleDeleteContribution = async () => {
    if (!contribution) return
    if (
      !window.confirm(
        `Hapus permanen kontribusi "${contribution.title}" dari Solid Pod? Referensi bukti dan attestasi pada kontribusi ini akan dilepas.`
      )
    ) {
      return
    }
    try {
      await deleteContribution(session, contribution)
      navigate('/contributions')
    } catch (err) {
      setError(describeSolidError(err, 'Gagal menghapus kontribusi dari Pod.'))
    }
  }

  const primaryAttestation = attestations[0]

  return (
    <AppShell>
      <div className="mb-5 flex items-center justify-between gap-3">
        <Link
          to="/contributions"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Kontribusi
        </Link>
        {contribution && (
          <button
            type="button"
            onClick={() => setShowJsonLd(true)}
            className="btn-secondary text-xs py-2 px-3 inline-flex items-center gap-1.5"
          >
            <Code2 className="w-3.5 h-3.5" />
            Lihat Schema.org JSON-LD
          </button>
        )}
      </div>

      {!isLoggedIn || !podReady ? (
        <PodConnectPrompt />
      ) : loading ? (
        <div className="card p-12 text-center text-sm text-muted flex items-center justify-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-primary" />
          Memuat kontribusi dari Solid Pod…
        </div>
      ) : !contribution ? (
        <ErrorBanner message={error || 'Kontribusi tidak ditemukan.'} />
      ) : (
        <div className="space-y-5">
          {error && <ErrorBanner message={error} onRetry={() => void loadAll()} />}
          {actionMessage && (
            <div className="rounded-xl bg-[#DDF5EF] border border-teal/30 px-4 py-3 text-sm text-[#145E55]">
              {actionMessage}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Column */}
            <div className="lg:col-span-2 space-y-6">
              {/* Contribution Summary Card */}
              <article className="card p-6 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <EvidenceCountBadge count={evidences.length} />
                  <AttestationStatusBadge
                    response={primaryAttestation ? primaryAttestation.response : 'none'}
                    count={attestations.length}
                  />
                  <VisibilityBadge visibility={contribution.visibility} />
                </div>

                <div>
                  <h1 className="font-manrope font-bold text-2xl text-ink mb-1">
                    {contribution.title}
                  </h1>
                  {project && (
                    <Link
                      to={`/projects/detail?uri=${encodeURIComponent(project.uri)}`}
                      className="text-sm font-medium text-primary hover:underline"
                    >
                      Proyek: {project.title}
                    </Link>
                  )}
                </div>

                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-muted mb-1">
                    Pekerjaan yang Dilakukan
                  </h2>
                  <p className="text-sm text-ink-soft leading-relaxed whitespace-pre-line">
                    {contribution.description}
                  </p>
                </div>

                {contribution.outputSummary && (
                  <div className="rounded-xl bg-surface-subtle p-4">
                    <h2 className="text-xs font-semibold uppercase tracking-wide text-muted mb-1">
                      Output / Hasil
                    </h2>
                    <p className="text-sm text-ink">{contribution.outputSummary}</p>
                  </div>
                )}
              </article>

              {/* Evidence Section */}
              <section className="card p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-manrope font-bold text-lg text-ink">
                      Bukti Pendukung ({evidences.length})
                    </h2>
                    <p className="text-xs text-muted">
                      Link disimpan sebagai <code className="text-ink">schema:DigitalDocument</code>, file sebagai{' '}
                      <code className="text-ink">schema:MediaObject</code> di Pod.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEvidenceMode(evidenceMode === 'link' ? 'none' : 'link')}
                      className="btn-secondary text-xs py-2 px-3 inline-flex items-center gap-1.5"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      Tambah Link
                    </button>
                    <button
                      type="button"
                      onClick={() => setEvidenceMode(evidenceMode === 'file' ? 'none' : 'file')}
                      className="btn-primary text-xs py-2 px-3 inline-flex items-center gap-1.5"
                    >
                      <FileUp className="w-3.5 h-3.5" />
                      Unggah File
                    </button>
                  </div>
                </div>

                {evidenceMode === 'link' && (
                  <form
                    onSubmit={handleAddLinkEvidence}
                    className="rounded-xl border border-primary/30 bg-surface-subtle/50 p-4 space-y-3"
                  >
                    <h3 className="font-manrope font-semibold text-sm text-ink">
                      Tautkan Bukti Eksternal (GitHub, Figma, Google Drive, dll.)
                    </h3>
                    <input
                      type="text"
                      required
                      value={evName}
                      onChange={(e) => setEvName(e.target.value)}
                      placeholder="Judul bukti (contoh: Pull Request #42 — Sistem Registrasi)"
                      className="w-full text-sm border border-border rounded-lg px-3 py-2 bg-surface"
                    />
                    <input
                      type="url"
                      required
                      value={evUrl}
                      onChange={(e) => setEvUrl(e.target.value)}
                      placeholder="https://github.com/..."
                      className="w-full text-sm border border-border rounded-lg px-3 py-2 bg-surface"
                    />
                    <input
                      type="text"
                      required
                      value={evDesc}
                      onChange={(e) => setEvDesc(e.target.value)}
                      placeholder="Penjelasan singkat apa yang dibuktikan tautan ini"
                      className="w-full text-sm border border-border rounded-lg px-3 py-2 bg-surface"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEvidenceMode('none')}
                        className="btn-secondary text-xs py-1.5 px-3"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={savingEv}
                        className="btn-primary text-xs py-1.5 px-3 inline-flex items-center gap-1.5"
                      >
                        {savingEv && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        Simpan Tautan
                      </button>
                    </div>
                  </form>
                )}

                {evidenceMode === 'file' && (
                  <form
                    onSubmit={handleUploadFileEvidence}
                    className="rounded-xl border border-primary/30 bg-surface-subtle/50 p-4 space-y-3"
                  >
                    <h3 className="font-manrope font-semibold text-sm text-ink">
                      Unggah File Bukti ke Solid Pod (maks. 10 MB)
                    </h3>
                    <input
                      type="file"
                      required
                      onChange={(e) => setEvFile(e.target.files?.[0] ?? null)}
                      className="w-full text-xs text-ink-soft file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-lavender file:text-primary file:font-semibold"
                    />
                    <input
                      type="text"
                      required
                      value={evDesc}
                      onChange={(e) => setEvDesc(e.target.value)}
                      placeholder="Deskripsi singkat isi file (hindari mengunggah data sensitif tanpa sensor)"
                      className="w-full text-sm border border-border rounded-lg px-3 py-2 bg-surface"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEvidenceMode('none')}
                        className="btn-secondary text-xs py-1.5 px-3"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={savingEv || !evFile}
                        className="btn-primary text-xs py-1.5 px-3 inline-flex items-center gap-1.5"
                      >
                        {savingEv && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        Unggah ke Pod
                      </button>
                    </div>
                  </form>
                )}

                {evidences.length === 0 ? (
                  <p className="text-sm text-muted py-4 text-center">
                    Belum ada bukti yang dilampirkan.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {evidences.map((ev) => (
                      <EvidenceCard
                        key={ev.uri}
                        evidence={ev}
                        customFetch={session.fetch}
                        onDelete={handleDeleteEvidence}
                        onTogglePublic={handleToggleEvidencePublic}
                      />
                    ))}
                  </div>
                )}
              </section>

              {/* Peer Attestations Section (Option B: Attester-Owned schema:Review) */}
              <section className="card p-6 space-y-5">
                <div>
                  <h2 className="font-manrope font-bold text-lg text-ink">
                    Konfirmasi Rekan / Peer Attestation ({attestations.length})
                  </h2>
                  <p className="text-xs text-muted mt-0.5">
                    Konfirmasi disimpan di <strong>Solid Pod kolaborator</strong> sebagai{' '}
                    <code className="text-ink">schema:Review</code> sehingga tidak bisa diubah diam-diam oleh pemilik catatan.
                  </p>
                </div>

                {/* Received Attestations */}
                {attestations.length > 0 && (
                  <div className="space-y-3">
                    {attestations.map((att) => {
                      const editedAfter =
                        new Date(contribution.updatedAt).getTime() >
                        new Date(att.createdAt).getTime() + 60_000
                      return (
                        <div
                          key={att.uri}
                          className="rounded-xl border border-border bg-surface-subtle/50 p-4 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <AttestationStatusBadge response={att.response} />
                            <span className="text-xs text-muted">
                              {formatDate(att.createdAt)}
                            </span>
                          </div>
                          <p className="text-xs text-ink-soft">
                            Oleh: <strong className="text-ink">{att.attesterName || att.attesterWebId}</strong>
                            <span className="block font-mono text-[11px] text-muted break-all">
                              {att.attesterWebId}
                            </span>
                          </p>
                          <p className="text-sm text-ink">
                            <span className="font-semibold">Cakupan: </span>
                            {att.scopeDescription}
                          </p>
                          {att.comment && (
                            <p className="text-sm text-ink-soft italic">&ldquo;{att.comment}&rdquo;</p>
                          )}
                          {editedAfter && (
                            <p className="inline-flex items-center gap-1.5 text-xs text-[#70451E] bg-[#FCEAD9] px-2.5 py-1 rounded-lg">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              Kontribusi diperbarui setelah konfirmasi ini diberikan.
                            </p>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}

                {/* Step 1: Grant Collaborator Read Access */}
                <form
                  onSubmit={handleGrantCollaborator}
                  className="rounded-xl border border-border p-4 space-y-3"
                >
                  <h3 className="font-manrope font-semibold text-sm text-ink flex items-center gap-2">
                    <UserPlus className="w-4 h-4 text-primary" />
                    1. Minta Konfirmasi dari Rekan (Beri Akses Baca Terbatas)
                  </h3>
                  <p className="text-xs text-muted">
                    Masukkan Solid WebID rekan tim/dosen. TRACE akan memberi izin <strong>read-only</strong> hanya pada kontribusi ini, konteks proyeknya, dan bukti yang ada.
                  </p>
                  {project && project.members.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-muted">Pilih rekan proyek:</span>
                      {project.members.map((m) => (
                        <button
                          key={m.webId}
                          type="button"
                          onClick={() => setCollabWebId(m.webId)}
                          className="text-[11px] font-semibold bg-lavender/70 text-primary hover:bg-lavender px-2.5 py-1 rounded-full"
                        >
                          {m.role} ({m.webId.replace(/^https?:\/\//, '').slice(0, 24)}…)
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="url"
                      required
                      value={collabWebId}
                      onChange={(e) => setCollabWebId(e.target.value)}
                      placeholder="https://rekan.solidcommunity.net/profile/card#me"
                      className="flex-1 text-sm border border-border rounded-lg px-3 py-2 bg-surface font-mono text-xs"
                    />
                    <button
                      type="submit"
                      disabled={granting}
                      className="btn-primary text-xs py-2 px-4 shrink-0 inline-flex items-center justify-center gap-1.5"
                    >
                      {granting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      Beri Akses & Buat Link
                    </button>
                  </div>

                  {generatedReviewLink && (
                    <div className="rounded-lg bg-lavender/60 p-3 space-y-2">
                      <p className="text-xs font-semibold text-primary">
                        Kirim tautan ini ke kolaborator agar mereka dapat meninjau & menulis konfirmasi:
                      </p>
                      <div className="flex items-center gap-2">
                        <code className="text-[11px] bg-surface px-2.5 py-1.5 rounded border border-border flex-1 break-all">
                          {generatedReviewLink}
                        </code>
                        <button
                          type="button"
                          onClick={async () => {
                            await navigator.clipboard.writeText(generatedReviewLink)
                            setCopiedLink(true)
                            setTimeout(() => setCopiedLink(false), 2000)
                          }}
                          className="btn-secondary text-xs py-1.5 px-2.5 inline-flex items-center gap-1 shrink-0"
                        >
                          {copiedLink ? <Check className="w-3.5 h-3.5 text-teal" /> : <Copy className="w-3.5 h-3.5" />}
                          {copiedLink ? 'Tersalin' : 'Salin'}
                        </button>
                      </div>
                    </div>
                  )}
                </form>

                {/* Step 2: Link Received Attestation URI */}
                <form
                  onSubmit={handleLinkAttestation}
                  className="rounded-xl border border-border p-4 space-y-3"
                >
                  <h3 className="font-manrope font-semibold text-sm text-ink">
                    2. Tautkan URI Konfirmasi dari Rekan (<code className="text-xs">schema:review</code>)
                  </h3>
                  <p className="text-xs text-muted">
                    Setelah kolaborator selesai mengirim konfirmasi di Pod-nya, tempel URI attestasi yang mereka berikan di sini.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="url"
                      required
                      value={attestationUriInput}
                      onChange={(e) => setAttestationUriInput(e.target.value)}
                      placeholder="https://rekan.solidcommunity.net/trace/attestations/....ttl#it"
                      className="flex-1 text-sm border border-border rounded-lg px-3 py-2 bg-surface font-mono text-xs"
                    />
                    <button
                      type="submit"
                      disabled={linkingAtt}
                      className="btn-secondary text-xs py-2 px-4 shrink-0 inline-flex items-center justify-center gap-1.5"
                    >
                      {linkingAtt && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      Tautkan Konfirmasi
                    </button>
                  </div>
                </form>
              </section>
            </div>

            {/* Right Metadata & Solid ACL Panel */}
            <aside className="space-y-4">
              <div className="card p-5 space-y-4">
                <h2 className="font-manrope font-bold text-base text-ink flex items-center gap-2">
                  <Shield className="w-4 h-4 text-primary" />
                  Metadata & Kontrol Akses Pod
                </h2>

                <dl className="space-y-2.5 text-xs">
                  <div>
                    <dt className="text-muted">Periode Kerja</dt>
                    <dd className="font-semibold text-ink mt-0.5">
                      {formatDateRange(contribution.startedAt, contribution.endedAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">Kategori</dt>
                    <dd className="font-semibold text-ink mt-0.5 capitalize">{contribution.category}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Terakhir diperbarui</dt>
                    <dd className="font-semibold text-ink mt-0.5">{formatDate(contribution.updatedAt)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Solid Resource URI</dt>
                    <dd className="font-mono text-[11px] text-ink-soft break-all mt-0.5">
                      {contribution.uri}
                    </dd>
                  </div>
                </dl>

                <div className="pt-3 border-t border-border space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-ink">Akses Publik (ACL)</span>
                    <span className="text-xs text-muted">
                      {accessSummary?.isPublicRead ? 'Aktif (Read)' : 'Nonaktif'}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={updatingAcl}
                    onClick={() => void handleTogglePublic()}
                    className="btn-secondary w-full text-xs py-2"
                  >
                    {updatingAcl
                      ? 'Memperbarui ACL Pod…'
                      : contribution.visibility === 'public'
                        ? 'Jadikan Privat (Cabut Public Read)'
                        : 'Buka Akses Publik (Public Read)'}
                  </button>
                </div>

                {/* Active Collaborator ACL list */}
                {accessSummary && accessSummary.agentReadWebIds.length > 0 && (
                  <div className="pt-3 border-t border-border space-y-2">
                    <p className="text-xs font-semibold text-ink">
                      Kolaborator dengan Akses Baca ({accessSummary.agentReadWebIds.length})
                    </p>
                    <ul className="space-y-2">
                      {accessSummary.agentReadWebIds.map((agent) => (
                        <li
                          key={agent}
                          className="text-[11px] bg-surface-subtle rounded-lg p-2 flex items-center justify-between gap-2"
                        >
                          <span className="font-mono break-all text-ink-soft">{agent}</span>
                          <button
                            type="button"
                            onClick={() => void handleRevokeCollaborator(agent)}
                            title="Cabut akses kolaborator"
                            className="text-coral hover:underline inline-flex items-center gap-1 shrink-0 font-semibold"
                          >
                            <UserX className="w-3.5 h-3.5" />
                            Cabut
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="pt-3 border-t border-border">
                  <button
                    type="button"
                    onClick={() => void handleDeleteContribution()}
                    className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-coral border border-coral/30 bg-[#FDECEA] hover:bg-coral hover:text-white py-2 px-3 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus Kontribusi dari Pod
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </div>
      )}

      {contribution && (
        <JsonLdPreviewModal
          isOpen={showJsonLd}
          onClose={() => setShowJsonLd(false)}
          title={contribution.title}
          resourceUri={contribution.uri}
          jsonLd={contributionToJsonLd(contribution, {
            project: project ?? undefined,
            evidences,
            attestations,
          })}
        />
      )}
    </AppShell>
  )
}
