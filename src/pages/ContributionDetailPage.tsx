import { categoryLabel } from '@/lib/categoryLabels'
import { translateMessage, type UiMessage } from '@/lib/uiMessages'
import { useLanguage } from '@/contexts/LanguageContext'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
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
  const { t, locale, language } = useLanguage()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const uri = searchParams.get('uri') || ''
  const addEvidence = searchParams.get('add') === 'evidence'
  const { session, podUrl, isLoggedIn, podReady } = useSolidAuth()

  const [contribution, setContribution] = useState<Contribution | null>(null)
  const [project, setProject] = useState<Project | null>(null)
  const [evidences, setEvidences] = useState<Evidence[]>([])
  const [attestations, setAttestations] = useState<Attestation[]>([])
  const [accessSummary, setAccessSummary] = useState<ResourceAccessSummary | null>(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionMessage, setActionMessage] = useState<UiMessage | null>(null)
  const [showJsonLd, setShowJsonLd] = useState(false)

  // Evidence form state
  const [evidenceMode, setEvidenceMode] = useState<'none' | 'link' | 'file'>(addEvidence ? 'link' : 'none')
  const evidenceHeading = useRef<HTMLHeadingElement | null>(null)
  const handledEvidenceJump = useRef<string | null>(null)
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

  useEffect(() => {
    if (!addEvidence || loading || !contribution || handledEvidenceJump.current === uri) return
    handledEvidenceJump.current = uri
    setEvidenceMode('link')
    evidenceHeading.current?.focus()
  }, [addEvidence, contribution, loading, uri])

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
    if (!window.confirm(t(`Hapus bukti "${ev.name}" dari Solid Pod?`, `Delete evidence "${ev.name}" from Solid Pod?`))) return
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
          ? [`Bukti "${updated.name}" sekarang dapat dibaca publik.`, `Evidence "${updated.name}" can now be read publicly.`]
          : [`Akses publik untuk bukti "${updated.name}" dicabut.`, `Public access to "${updated.name}" was revoked.`]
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
      setActionMessage([`Akses baca untuk ${agentWebId} telah dicabut di Solid Pod.`, `Read access for ${agentWebId} was revoked.`])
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
        t(`Hapus permanen kontribusi "${contribution.title}" dari Solid Pod? Tautan bukti dan konfirmasi pada catatan ini akan dilepas.`, `Permanently delete "${contribution.title}" from Solid Pod? Its links to evidence and reviews will be removed.`)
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
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/contributions"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
        >
          <ArrowLeft className="w-4 h-4" />{t("Kembali ke kontribusi", "Back to contributions")}
        </Link>
        {contribution && (
          <button
            type="button"
            onClick={() => setShowJsonLd(true)}
            className="btn-secondary text-xs py-2 px-3 inline-flex items-center gap-1.5"
          >
            <Code2 className="w-3.5 h-3.5" />{t("Lihat Schema.org JSON-LD", "View Schema.org JSON-LD")}
          </button>
        )}
      </div>

      {!isLoggedIn || !podReady ? (
        <PodConnectPrompt />
      ) : loading ? (
        <div className="card p-12 text-center text-sm text-muted flex items-center justify-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-primary" />{t("Memuat kontribusi dari Solid Pod…", "Loading contributions from Solid Pod…")}
        </div>
      ) : !contribution ? (
        <ErrorBanner message={error || 'Kontribusi tidak ditemukan.'} />
      ) : (
        <div className="space-y-5">
          {error && <ErrorBanner message={error} onRetry={() => void loadAll()} />}
          {actionMessage && (
            <div className="rounded-xl bg-success-surface border border-teal/30 px-4 py-3 text-sm text-success-ink">
              {translateMessage(actionMessage, language)}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 min-w-0 space-y-6">
              <article className="record-sheet space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <EvidenceCountBadge count={evidences.length} />
                  <AttestationStatusBadge
                    response={primaryAttestation ? primaryAttestation.response : 'none'}
                    count={attestations.length}
                  />
                  <VisibilityBadge visibility={contribution.visibility} />
                </div>

                <div>
                  <h1 className="trace-title">
                    {contribution.title}
                  </h1>
                  {project && (
                    <Link
                      to={`/projects/detail?uri=${encodeURIComponent(project.uri)}`}
                      className="text-sm font-medium text-primary hover:underline"
                    >{t("Proyek: ", "Project: ")}{project.title}
                    </Link>
                  )}
                </div>

                <div>
                  <h2 className="text-xs font-semibold text-muted mb-1">{t("Pekerjaan yang dilakukan", "Work completed")}
                  </h2>
                  <p className="text-sm text-ink-soft leading-relaxed whitespace-pre-line">
                    {contribution.description}
                  </p>
                </div>

                {contribution.outputSummary && (
                  <div className="rounded-xl bg-surface-subtle p-4">
                    <h2 className="text-xs font-semibold text-muted mb-1">{t("Hasil", "Outcome")}
                    </h2>
                    <p className="text-sm text-ink">{contribution.outputSummary}</p>
                  </div>
                )}
              </article>
              <section className="card p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 ref={evidenceHeading} tabIndex={-1} className="font-bold text-lg text-ink">{t("Bukti pendukung (", "Supporting evidence (")}{evidences.length})
                    </h2>
                    <p className="text-xs text-muted">{t('Tambahkan tautan atau unggah berkas yang menunjukkan hasil pekerjaan Anda.', 'Add a link or upload a file that shows the work you completed.')}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEvidenceMode(evidenceMode === 'link' ? 'none' : 'link')}
                      aria-pressed={evidenceMode === 'link'}
                      className="btn-secondary text-xs py-2 px-3 inline-flex items-center gap-1.5"
                    >
                      <Link2 className="w-3.5 h-3.5" />{t("Tambah tautan", "Add link")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEvidenceMode(evidenceMode === 'file' ? 'none' : 'file')}
                      aria-pressed={evidenceMode === 'file'}
                      className="btn-secondary text-xs py-2 px-3 inline-flex items-center gap-1.5"
                    >
                      <FileUp className="w-3.5 h-3.5" />{t("Unggah berkas", "Upload file")}
                    </button>
                  </div>
                </div>

                {evidenceMode === 'link' && (
                  <form
                    onSubmit={handleAddLinkEvidence}
                    className="rounded-xl border border-primary/30 bg-surface-subtle/50 p-4 space-y-3"
                  >
                    <h3 className="font-semibold text-sm text-ink">{t("Tambahkan tautan bukti", "Attach an evidence link")}
                    </h3>
                    <label className="block text-sm font-medium" htmlFor="evidence-title">{t('Judul bukti', 'Evidence title')}</label>
                    <input
                      id="evidence-title"
                      type="text"
                      required
                      value={evName}
                      onChange={(e) => setEvName(e.target.value)}
                      placeholder={t("Judul bukti, misalnya Pull Request #42", "Evidence title, e.g. Registration form pull request")}
                      className="w-full text-sm border border-border rounded-lg px-3 py-2 bg-surface"
                    />
                    <label className="block text-sm font-medium" htmlFor="evidence-url">{t('Tautan bukti', 'Evidence link')}</label>
                    <input
                      id="evidence-url"
                      type="url"
                      required
                      value={evUrl}
                      onChange={(e) => setEvUrl(e.target.value)}
                      placeholder="https://github.com/..."
                      className="w-full text-sm border border-border rounded-lg px-3 py-2 bg-surface"
                    />
                    <label className="block text-sm font-medium" htmlFor="evidence-link-description">{t('Keterangan bukti', 'Evidence description')}</label>
                    <input
                      id="evidence-link-description"
                      type="text"
                      required
                      value={evDesc}
                      onChange={(e) => setEvDesc(e.target.value)}
                      placeholder={t("Jelaskan isi tautan dan kaitannya dengan kontribusi.", "Describe what this link shows.")}
                      className="w-full text-sm border border-border rounded-lg px-3 py-2 bg-surface"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEvidenceMode('none')}
                        className="btn-secondary text-xs py-1.5 px-3"
                      >{t("Batal", "Cancel")}
                      </button>
                      <button
                        type="submit"
                        disabled={savingEv}
                        className="btn-primary text-xs py-1.5 px-3 inline-flex items-center gap-1.5"
                      >
                        {savingEv && <Loader2 className="w-3.5 h-3.5 animate-spin" />}{t("Simpan tautan", "Save link")}
                      </button>
                    </div>
                  </form>
                )}

                {evidenceMode === 'file' && (
                  <form
                    onSubmit={handleUploadFileEvidence}
                    className="rounded-xl border border-primary/30 bg-surface-subtle/50 p-4 space-y-3"
                  >
                    <h3 className="font-semibold text-sm text-ink">{t("Unggah berkas bukti (maks. 10 MB)", "Upload an evidence file (up to 10 MB)")}
                    </h3>
                    <label className="block text-sm font-medium" htmlFor="evidence-file">{t('Pilih berkas', 'Choose a file')}</label>
                    <input
                      id="evidence-file"
                      type="file"
                      required
                      onChange={(e) => setEvFile(e.target.files?.[0] ?? null)}
                      className="w-full text-xs text-ink-soft file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-accent file:text-primary file:font-semibold"
                    />
                    <label className="block text-sm font-medium" htmlFor="evidence-file-description">{t('Keterangan berkas', 'File description')}</label>
                    <input
                      id="evidence-file-description"
                      type="text"
                      required
                      value={evDesc}
                      onChange={(e) => setEvDesc(e.target.value)}
                      placeholder={t("Jelaskan isi berkas. Hapus informasi sensitif sebelum mengunggah.", "Describe the file. Remove sensitive information before uploading.")}
                      className="w-full text-sm border border-border rounded-lg px-3 py-2 bg-surface"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEvidenceMode('none')}
                        className="btn-secondary text-xs py-1.5 px-3"
                      >{t("Batal", "Cancel")}
                      </button>
                      <button
                        type="submit"
                        disabled={savingEv || !evFile}
                        className="btn-primary text-xs py-1.5 px-3 inline-flex items-center gap-1.5"
                      >
                        {savingEv && <Loader2 className="w-3.5 h-3.5 animate-spin" />}{t("Unggah berkas", "Upload file")}
                      </button>
                    </div>
                  </form>
                )}

                {evidences.length === 0 ? (
                  <p className="text-sm text-muted py-4 text-center">{t("Belum ada bukti yang dilampirkan.", "No evidence attached.")}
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
                  <h2 className="font-bold text-lg text-ink">{t("Konfirmasi rekan (", "Peer reviews (")}{attestations.length})
                  </h2>
                  <p className="text-xs text-muted mt-0.5">{t("Konfirmasi disimpan di ", "Reviews are saved in the ")}<strong>{t("Solid Pod rekan", "reviewer’s Solid Pod")}</strong>{t(" sebagai", " as")}{' '}
                    <code className="text-ink">schema:Review</code>{t(". Rekan yang memberi konfirmasi mengendalikan isinya.", ". The reviewer controls the review.")}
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
                              {formatDate(att.createdAt, locale)}
                            </span>
                          </div>
                          <p className="text-xs text-ink-soft">{t("Oleh: ", "By: ")}<strong className="text-ink">{att.attesterName || att.attesterWebId}</strong>
                            <span className="block font-mono text-[11px] text-muted break-all">
                              {att.attesterWebId}
                            </span>
                          </p>
                          <p className="text-sm text-ink">
                            <span className="font-semibold">{t("Cakupan: ", "Scope: ")}</span>
                            {att.scopeDescription}
                          </p>
                          {att.comment && (
                            <p className="text-sm text-ink-soft italic">&ldquo;{att.comment}&rdquo;</p>
                          )}
                          {editedAfter && (
                            <p className="inline-flex items-center gap-1.5 text-xs text-warning-ink bg-warning-surface px-2.5 py-1 rounded-lg">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />{t("Kontribusi diperbarui setelah konfirmasi ini diberikan.", "This contribution changed after the review was submitted.")}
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
                  <h3 className="font-semibold text-sm text-ink flex items-center gap-2">
                    <UserPlus className="w-4 h-4 text-primary" />{t("1. Minta konfirmasi rekan", "1. Request a peer review")}
                  </h3>
                  <p className="text-xs text-muted">{t("Masukkan Solid WebID peninjau untuk memberi izin ", "Enter the reviewer’s Solid WebID to grant ")}<strong>{t("baca", "read access")}</strong>{t(" atas kontribusi ini, proyeknya, dan bukti yang terlampir.", " to this contribution, its project, and its attached evidence.")}
                  </p>
                  {project && project.members.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-muted">{t("Pilih rekan proyek", "Choose a teammate:")}</span>
                      {project.members.map((m) => (
                        <button
                          key={m.webId}
                          type="button"
                          onClick={() => setCollabWebId(m.webId)}
                          className="text-[11px] font-semibold bg-accent/70 text-primary hover:bg-accent px-2.5 py-1 rounded"
                        >
                          {m.role} ({m.webId.replace(/^https?:\/\//, '').slice(0, 24)}…)
                        </button>
                      ))}
                    </div>
                  )}
                  <label className="block text-sm font-medium" htmlFor="reviewer-webid">{t('WebID rekan', 'Teammate’s WebID')}</label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="reviewer-webid"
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
                      {granting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}{t("Beri akses dan buat tautan", "Grant access and create link")}
                    </button>
                  </div>

                  {generatedReviewLink && (
                    <div className="rounded-lg bg-accent/60 p-3 space-y-2">
                      <p className="text-xs font-semibold text-primary">{t("Kirim tautan ini kepada peninjau.", "Send this link to the reviewer.")}
                      </p>
                      <div className="flex items-center gap-2">
                        <code className="text-[11px] bg-surface px-2.5 py-1.5 rounded border border-border flex-1 break-all">
                          {generatedReviewLink}
                        </code>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(generatedReviewLink)
                              setCopiedLink(true)
                              setTimeout(() => setCopiedLink(false), 2000)
                            } catch {
                              setError('Papan klip tidak tersedia. Salin tautan yang ditampilkan secara manual.')
                            }
                          }}
                          className="btn-secondary text-xs py-1.5 px-2.5 inline-flex items-center gap-1 shrink-0"
                        >
                          {copiedLink ? <Check className="w-3.5 h-3.5 text-teal" /> : <Copy className="w-3.5 h-3.5" />}
                          {copiedLink ? t("Tersalin", "Copied") : t("Salin", "Copy")}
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
                  <h3 className="font-semibold text-sm text-ink">{t('2. Tautkan tanggapan rekan', '2. Link your teammate’s response')}
                  </h3>
                  <p className="text-xs text-muted">{t("Tempel URI konfirmasi yang diberikan rekan setelah meninjau kontribusi Anda.", "Paste the review URI your teammate shares after submitting their review.")}
                  </p>
                  <label className="block text-sm font-medium" htmlFor="review-response">{t('Tautan tanggapan', 'Response link')}</label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="review-response"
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
                      {linkingAtt && <Loader2 className="w-3.5 h-3.5 animate-spin" />}{t("Tautkan konfirmasi", "Link review")}
                    </button>
                  </div>
                </form>
              </section>
            </div>

            {/* Right Metadata & Solid ACL Panel */}
            <aside className="space-y-4">
              <div className="card p-5 space-y-4">
                <h2 className="font-bold text-base text-ink flex items-center gap-2">
                  <Shield className="w-4 h-4 text-primary" />{t("Detail catatan dan akses", "Record details and access")}
                </h2>

                <dl className="space-y-2.5 text-xs">
                  <div>
                    <dt className="text-muted">{t("Periode kerja", "Work period")}</dt>
                    <dd className="font-semibold text-ink mt-0.5">
                      {formatDateRange(contribution.startedAt, contribution.endedAt, locale)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">{t("Kategori", "Category")}</dt>
                    <dd className="font-semibold text-ink mt-0.5 capitalize">{categoryLabel(contribution.category, language)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">{t("Terakhir diperbarui", "Last updated")}</dt>
                    <dd className="font-semibold text-ink mt-0.5">{formatDate(contribution.updatedAt, locale)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">{t("URI sumber daya Solid", "Solid resource URI")}</dt>
                    <dd className="font-mono text-[11px] text-ink-soft break-all mt-0.5">
                      {contribution.uri}
                    </dd>
                  </div>
                </dl>

                <div className="pt-3 border-t border-border space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-ink">{t("Akses publik", "Public access")}</span>
                    <span className="text-xs text-muted">
                      {accessSummary?.isPublicRead ? t('Terbuka', 'Enabled') : accessSummary?.isComplete ? t('Tertutup', 'Disabled') : t('Belum dapat diperiksa', 'Could not verify')}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={updatingAcl}
                    onClick={() => void handleTogglePublic()}
                    className="btn-secondary w-full text-xs py-2"
                  >
                    {updatingAcl
                      ? t("Memperbarui akses…", "Updating access…")
                      : contribution.visibility === 'public'
                        ? t("Jadikan privat", "Make private")
                        : t("Buka akses publik", "Allow public access")}
                  </button>
                </div>

                {/* Active Collaborator ACL list */}
                {accessSummary && accessSummary.agentReadWebIds.length > 0 && (
                  <div className="pt-3 border-t border-border space-y-2">
                    <p className="text-xs font-semibold text-ink">{t("Rekan dengan akses baca (", "Collaborators with read access (")}{accessSummary.agentReadWebIds.length})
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
                            title={t("Cabut akses kolaborator", "Revoke collaborator access")}
                            className="text-danger-ink hover:underline inline-flex items-center gap-1 shrink-0 font-semibold"
                          >
                            <UserX className="w-3.5 h-3.5" />{t("Cabut akses", "Revoke access")}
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
                    className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-danger-ink border border-coral/30 bg-danger-surface hover:bg-danger-action hover:text-white py-2 px-3 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />{t("Hapus kontribusi", "Delete contribution")}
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
