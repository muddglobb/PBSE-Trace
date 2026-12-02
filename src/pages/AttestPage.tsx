import { useLanguage } from '@/contexts/LanguageContext'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Loader2,
  BadgeCheck,
  Search,
} from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { AttestationStatusBadge } from '@/components/ui/StatusBadge'
import { EvidenceCard } from '@/components/ui/EvidenceCard'
import { ErrorBanner, PodConnectPrompt } from '@/components/ui/PodConnectPrompt'
import { JsonLdPreviewModal } from '@/components/ui/JsonLdPreviewModal'
import { useSolidAuth } from '@/hooks/useSolidAuth'
import { getContribution } from '@/services/contributionService'
import { getProject } from '@/services/projectService'
import { listEvidencesByUris } from '@/services/evidenceService'
import {
  createAttestation,
  listMyWrittenAttestations,
} from '@/services/attestationService'
import { attestationToJsonLd } from '@/lib/jsonld'
import { describeSolidError, fetchWebIdProfile } from '@/lib/solid'
import { formatDate, formatDateRange, unwrapResourceUri } from '@/lib/utils'
import type {
  Attestation,
  AttestationResponse,
  Contribution,
  Evidence,
  Project,
} from '@/types'

export default function AttestPage() {
  const { t, locale } = useLanguage()
  const [searchParams, setSearchParams] = useSearchParams()
  const { session, podUrl, isLoggedIn, podReady } = useSolidAuth()

  const initialUri = unwrapResourceUri(searchParams.get('uri') || '')
  const [uriInput, setUriInput] = useState(initialUri)
  const [targetContribution, setTargetContribution] = useState<Contribution | null>(null)
  const [targetProject, setTargetProject] = useState<Project | null>(null)
  const [targetEvidences, setTargetEvidences] = useState<Evidence[]>([])
  const [requesterName, setRequesterName] = useState<string>('')

  const [loadingTarget, setLoadingTarget] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [response, setResponse] = useState<AttestationResponse>('confirmed')
  const [scopeDescription, setScopeDescription] = useState('')
  const [comment, setComment] = useState('')
  // D3: Private by default — reviewer must explicitly opt in for public portfolio readability
  const [allowPublicRead, setAllowPublicRead] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const [createdAttestation, setCreatedAttestation] = useState<Attestation | null>(null)
  const [copiedUri, setCopiedUri] = useState(false)
  const [myAttestations, setMyAttestations] = useState<Attestation[]>([])
  const [inspectAtt, setInspectAtt] = useState<Attestation | null>(null)

  const loadTarget = useCallback(
    async (targetUrl: string) => {
      const resolvedUrl = unwrapResourceUri(targetUrl)
      if (!resolvedUrl || !isLoggedIn || !podReady) return
      setLoadingTarget(true)
      setError(null)
      setCreatedAttestation(null)
      try {
        const c = await getContribution(resolvedUrl, session.fetch)
        if (!c) {
          setTargetContribution(null)
          setError('Kontribusi tidak ditemukan pada URI tersebut.')
          return
        }
        setTargetContribution(c)

        const [proj, evs, profile] = await Promise.all([
          c.projectUri ? getProject(c.projectUri, session.fetch).catch(() => null) : Promise.resolve(null),
          listEvidencesByUris(c.evidenceUris, session.fetch).catch(() => []),
          c.contributorWebId
            ? fetchWebIdProfile(c.contributorWebId, session.fetch).catch(() => null)
            : Promise.resolve(null),
        ])

        setTargetProject(proj)
        setTargetEvidences(evs)
        setRequesterName(profile?.name || c.contributorWebId)
      } catch (err) {
        setTargetContribution(null)
        setError(
          describeSolidError(
            err,
            'Tidak dapat membaca kontribusi. Pastikan pemilik sudah memberi akses baca ke WebID kamu.'
          )
        )
      } finally {
        setLoadingTarget(false)
      }
    },
    [session, isLoggedIn, podReady]
  )

  useEffect(() => {
    if (initialUri && isLoggedIn && podReady) {
      void loadTarget(initialUri)
    }
  }, [initialUri, isLoggedIn, podReady, loadTarget])

  useEffect(() => {
    if (!isLoggedIn || !podUrl || !podReady) return
    listMyWrittenAttestations(session, podUrl)
      .then(setMyAttestations)
      .catch(() => {})
  }, [session, podUrl, isLoggedIn, podReady])

  const handleFetchSubmit = (e: FormEvent) => {
    e.preventDefault()
    const resolved = unwrapResourceUri(uriInput)
    if (!resolved) return
    setUriInput(resolved)
    setSearchParams({ uri: resolved }, { replace: true })
    void loadTarget(resolved)
  }

  const handleSubmitAttestation = async (e: FormEvent) => {
    e.preventDefault()
    if (!targetContribution || !podUrl) return
    setSubmitting(true)
    setError(null)
    try {
      const created = await createAttestation(
        session,
        podUrl,
        {
          contributionUri: targetContribution.thingUri,
          response,
          scopeDescription,
          comment: comment || undefined,
        },
        targetContribution.contributorWebId,
        allowPublicRead
      )
      setCreatedAttestation(created)
      setMyAttestations((prev) => [
        created,
        ...prev.filter((item) => item.uri !== created.uri),
      ])
      setScopeDescription('')
      setComment('')
    } catch (err) {
      setError(describeSolidError(err, 'Gagal menyimpan konfirmasi ke Solid Pod kamu.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppShell>
      <div className="trace-page-heading">
        <h1 className="trace-title">{t("Konfirmasi rekan", "Peer review")}
        </h1>
        <p className="text-muted text-sm mt-1">{t("Tinjau kontribusi rekan dan simpan tanggapan Anda sebagai", "Review your teammate’s contribution and save your response as a")}{' '}
          <code className="text-ink">schema:Review</code>{t(" di Solid Pod Anda.", " in your own Solid Pod.")}
        </p>
      </div>

      {!isLoggedIn || !podReady ? (
        <PodConnectPrompt
          title={t("Hubungkan Solid Pod untuk memberi konfirmasi", "Connect your Solid Pod to review this contribution")}
          description={t("WebID digunakan untuk membaca kontribusi yang dibagikan dan menyimpan ulasan atas nama Anda.", "Your WebID identifies you when you read the shared contribution and save your review.")}
        />
      ) : (
        <div className="space-y-6">
          {/* Lookup Contribution URI */}
          <form onSubmit={handleFetchSubmit} className="card p-5 space-y-3">
            <label htmlFor="attest-uri" className="block text-xs font-semibold text-ink">{t("Tautan atau URI kontribusi", "Contribution link or URI")}
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="attest-uri"
                type="url"
                value={uriInput}
                onChange={(e) => setUriInput(e.target.value)}
                placeholder={t('Tempel tautan kontribusi', 'Paste contribution link')}
                className="flex-1 text-xs font-mono border border-border rounded-xl px-3.5 py-2.5 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
              <button
                type="submit"
                disabled={loadingTarget}
                className="btn-primary text-xs py-2.5 px-4 inline-flex items-center justify-center gap-1.5 shrink-0"
              >
                {loadingTarget ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}{t("Muat kontribusi", "Load contribution")}
              </button>
            </div>
          </form>

          {error && <ErrorBanner message={error} />}

          {/* Created Attestation Success Panel */}
          {createdAttestation && (
            <div className="card p-6 border-teal/40 bg-success-surface/40 space-y-3">
              <div className="flex items-center gap-2 text-success-ink">
                <CheckCircle2 className="w-5 h-5" />
                <h2 className="font-bold text-base">{t("Konfirmasi tersimpan di Solid Pod Anda.", "Review saved to your Solid Pod.")}
                </h2>
              </div>
              <p className="text-sm text-ink-soft">{t('Kirim URI berikut kepada pemilik kontribusi agar mereka dapat menautkan konfirmasi Anda.', 'Send this URI to the contributor so they can link your review.')}
              </p>
              <div className="flex items-center gap-2">
                <code className="text-xs font-mono bg-surface border border-border rounded-lg px-3 py-2 flex-1 break-all">
                  {createdAttestation.thingUri}
                </code>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(createdAttestation.thingUri)
                      setCopiedUri(true)
                      setTimeout(() => setCopiedUri(false), 2000)
                    } catch {
                      setError('Papan klip tidak tersedia. Salin tautan yang ditampilkan secara manual.')
                    }
                  }}
                  className="btn-primary text-xs py-2 px-3 inline-flex items-center gap-1.5 shrink-0"
                >
                  {copiedUri ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedUri ? t("Tersalin", "Copied") : t("Salin URI", "Copy URI")}
                </button>
              </div>
            </div>
          )}

          {/* Loaded Contribution Review View */}
          {targetContribution && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* What is being reviewed */}
              <div className="card p-6 space-y-4">
                <div className="text-xs font-semibold text-primary">{t("Kontribusi yang ditinjau", "Contribution under review")}
                </div>
                <div>
                  <h2 className="font-bold text-xl text-ink">
                    {targetContribution.title}
                  </h2>
                  <p className="text-xs text-muted mt-1">{t("Pemilik: ", "Owner: ")}<strong className="text-ink">{requesterName}</strong>
                  </p>
                  {targetProject && (
                    <p className="text-xs text-primary font-medium mt-0.5">{t("Proyek: ", "Project: ")}{targetProject.title} ({targetProject.role})
                    </p>
                  )}
                  <p className="text-xs text-muted mt-0.5">{t("Periode: ", "Period: ")}{formatDateRange(targetContribution.startedAt, targetContribution.endedAt, locale)}
                  </p>
                </div>

                <div className="pt-3 border-t border-border">
                  <p className="text-xs font-semibold text-muted mb-1">{t("Deskripsi pekerjaan", "Description of work")}</p>
                  <p className="text-sm text-ink-soft leading-relaxed whitespace-pre-line">
                    {targetContribution.description}
                  </p>
                </div>

                {targetContribution.outputSummary && (
                  <div className="rounded-lg bg-surface-subtle p-3">
                    <p className="text-xs font-semibold text-muted mb-0.5">{t("Hasil", "Outcome")}</p>
                    <p className="text-sm text-ink">{targetContribution.outputSummary}</p>
                  </div>
                )}

                {targetEvidences.length > 0 && (
                  <div className="space-y-2 pt-2">
                    <p className="text-xs font-semibold text-muted">{t("Bukti yang dibagikan (", "Shared evidence (")}{targetEvidences.length})
                    </p>
                    {targetEvidences.map((ev) => (
                      <EvidenceCard
                        key={ev.uri}
                        evidence={ev}
                        customFetch={session.fetch}
                        readOnly
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Reviewer Response Form */}
              <form onSubmit={handleSubmitAttestation} className="card p-6 space-y-4 h-fit">
                <div>
                  <h2 className="font-bold text-lg text-ink">{t("Tanggapan Anda", "Your review")}
                  </h2>
                  <p className="text-xs text-muted mt-1">{t("Pilih tanggapan berdasarkan pekerjaan yang Anda amati. Konfirmasi ini mencatat sudut pandang Anda sebagai rekan.", "Choose a response based on the work you observed. Your review records your perspective as a teammate.")}
                  </p>
                </div>

                <fieldset className="space-y-2">
                  <legend className="text-xs font-semibold text-ink mb-1">{t("Tanggapan (wajib)", "Review decision (required)")}
                  </legend>
                  {(
                    [
                      {
                        value: 'confirmed',
                        title: t("Konfirmasi kontribusi ini", "Confirm this contribution"),
                        desc: t("Saya mengamati pekerjaan ini dan dapat mengonfirmasi deskripsinya.", "I observed the work and can confirm the description."),
                      },
                      {
                        value: 'partially-confirmed',
                        title: t("Konfirmasi sebagian", "Confirm in part"),
                        desc: t("Saya dapat mengonfirmasi sebagian pekerjaan yang dijelaskan.", "I can confirm some of the work described."),
                      },
                      {
                        value: 'disputed',
                        title: t("Perlu klarifikasi", "Request clarification"),
                        desc: t("Deskripsi perlu diperjelas atau berbeda dari pengamatan saya.", "The description needs clarification or differs from what I observed."),
                      },
                    ] as const
                  ).map((opt) => (
                    <label
                      key={opt.value}
                      className={`block rounded-xl border p-3 cursor-pointer transition-colors ${
                        response === opt.value
                          ? 'border-primary bg-accent/40'
                          : 'border-border hover:bg-surface-subtle'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <input
                          type="radio"
                          name="attest-response"
                          value={opt.value}
                          checked={response === opt.value}
                          onChange={() => setResponse(opt.value)}
                          className="mt-1 text-primary focus:ring-primary"
                        />
                        <div>
                          <span className="block text-sm font-semibold text-ink">{opt.title}</span>
                          <span className="block text-xs text-muted">{opt.desc}</span>
                        </div>
                      </div>
                    </label>
                  ))}
                </fieldset>

                <div>
                  <label htmlFor="attest-scope" className="block text-xs font-semibold text-ink mb-1">{t("Pekerjaan yang Anda amati (wajib)", "Work you observed (required)")}
                  </label>
                  <input
                    id="attest-scope"
                    type="text"
                    required
                    value={scopeDescription}
                    onChange={(e) => setScopeDescription(e.target.value)}
                    placeholder={t("Contoh: Kami menyiapkan formulir pendaftaran dan rekap kehadiran bersama.", "Example: We prepared the registration form and attendance report together.")}
                    className="w-full text-sm border border-border rounded-xl px-3.5 py-2.5 bg-surface"
                  />
                </div>

                <div>
                  <label htmlFor="attest-comment" className="block text-xs font-semibold text-ink mb-1">{t("Catatan tambahan (opsional)", "Additional notes (optional)")}
                  </label>
                  <textarea
                    id="attest-comment"
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder={t("Tambahkan konteks yang membantu pembaca memahami kontribusi ini.", "Add details that help readers understand the contribution.")}
                    className="w-full text-sm border border-border rounded-xl px-3.5 py-2.5 bg-surface"
                  />
                </div>

                <label className="flex items-start gap-2 text-xs text-ink-soft cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowPublicRead}
                    onChange={(e) => setAllowPublicRead(e.target.checked)}
                    className="mt-0.5 rounded border-border text-primary"
                  />
                  <span>{t("Izinkan pengunjung portofolio publik membaca konfirmasi ini. Secara bawaan, konfirmasi ini", "Allow public portfolio visitors to read this review. By default, this review is")}{' '}
                    <strong>{t("hanya dibagikan kepada pemilik kontribusi", "shared only with the contributor")}</strong>{t(". Opsi ini memberikan", ". This grants")}{' '}
                    <code>public: read</code>{t(" untuk berkas konfirmasi ini saja.", " access to this review only.")}
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary w-full text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {submitting
                    ? t("Menyimpan konfirmasi…", "Saving review…")
                    : t("Simpan konfirmasi", "Save review")}
                </button>
              </form>
            </div>
          )}

          {/* History of Attestations Written by This User */}
          <section className="card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <BadgeCheck className="w-5 h-5 text-primary" />
              <h2 className="font-bold text-lg text-ink">{t("Konfirmasi yang Anda berikan (", "Reviews you submitted (")}{myAttestations.length})
              </h2>
            </div>

            {myAttestations.length === 0 ? (
              <p className="text-sm text-muted">{t("Belum ada konfirmasi tersimpan di ", "No reviews have been saved to ")}<code className="text-ink">/trace/attestations/</code>{t(" di Pod Anda.", " in your Pod.")}
              </p>
            ) : (
              <div className="space-y-3">
                {myAttestations.map((att) => (
                  <div
                    key={att.uri}
                    className="rounded-xl border border-border p-4 flex flex-wrap items-start justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <AttestationStatusBadge response={att.response} />
                        <span className="text-xs text-muted">{formatDate(att.createdAt, locale)}</span>
                      </div>
                      <p className="text-sm font-medium text-ink">{att.scopeDescription}</p>
                      {att.comment && <p className="text-xs text-ink-soft">{att.comment}</p>}
                      <p className="text-[11px] font-mono text-muted break-all">{t("URI konfirmasi: ", "Review URI: ")}{att.thingUri}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInspectAtt(att)}
                      className="btn-secondary text-xs py-1.5 px-2.5 inline-flex items-center gap-1 shrink-0"
                    >
                      <Code2 className="w-3.5 h-3.5" />
                      JSON-LD
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {inspectAtt && (
        <JsonLdPreviewModal
          isOpen={Boolean(inspectAtt)}
          onClose={() => setInspectAtt(null)}
          title={t("Konfirmasi rekan", "Peer review")}
          resourceUri={inspectAtt.uri}
          jsonLd={attestationToJsonLd(inspectAtt)}
        />
      )}
    </AppShell>
  )
}
