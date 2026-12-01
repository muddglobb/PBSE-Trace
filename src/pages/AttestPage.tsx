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
      <div className="mb-6">
        <h1 className="font-manrope font-bold text-2xl sm:text-3xl text-ink">
          Konfirmasi Rekan (Peer Attestation)
        </h1>
        <p className="text-muted text-sm mt-1">
          Tinjau kontribusi rekan tim dan simpan pernyataan konfirmasimu sebagai{' '}
          <code className="text-ink">schema:Review</code> di Solid Pod milikmu sendiri.
        </p>
      </div>

      {!isLoggedIn || !podReady ? (
        <PodConnectPrompt
          title="Masuk dengan Solid Pod untuk memberi konfirmasi"
          description="Identitas WebID kamu diperlukan untuk membaca kontribusi yang dibagikan dan menyimpan schema:Review secara autentik di Pod milikmu."
        />
      ) : (
        <div className="space-y-6">
          {/* Lookup Contribution URI */}
          <form onSubmit={handleFetchSubmit} className="card p-5 space-y-3">
            <label htmlFor="attest-uri" className="block text-xs font-semibold text-ink">
              URI Resource Kontribusi yang Diminta Konfirmasinya
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="attest-uri"
                type="url"
                value={uriInput}
                onChange={(e) => setUriInput(e.target.value)}
                placeholder="https://teman.solidcommunity.net/trace/contributions/....ttl"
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
                )}
                Muat Kontribusi
              </button>
            </div>
          </form>

          {error && <ErrorBanner message={error} />}

          {/* Created Attestation Success Panel */}
          {createdAttestation && (
            <div className="card p-6 border-teal/40 bg-[#DDF5EF]/40 space-y-3">
              <div className="flex items-center gap-2 text-[#145E55]">
                <CheckCircle2 className="w-5 h-5" />
                <h2 className="font-manrope font-bold text-base">
                  Konfirmasi tersimpan di Solid Pod kamu!
                </h2>
              </div>
              <p className="text-sm text-ink-soft">
                Kirimkan URI <code className="text-ink">schema:Review</code> di bawah ini kepada pemilik kontribusi agar ia dapat menautkannya pada catatannya:
              </p>
              <div className="flex items-center gap-2">
                <code className="text-xs font-mono bg-surface border border-border rounded-lg px-3 py-2 flex-1 break-all">
                  {createdAttestation.thingUri}
                </code>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(createdAttestation.thingUri)
                    setCopiedUri(true)
                    setTimeout(() => setCopiedUri(false), 2000)
                  }}
                  className="btn-primary text-xs py-2 px-3 inline-flex items-center gap-1.5 shrink-0"
                >
                  {copiedUri ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedUri ? 'Tersalin' : 'Salin URI'}
                </button>
              </div>
            </div>
          )}

          {/* Loaded Contribution Review View */}
          {targetContribution && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* What is being reviewed */}
              <div className="card p-6 space-y-4">
                <div className="text-xs font-semibold uppercase tracking-wide text-primary">
                  Kontribusi yang Ditinjau
                </div>
                <div>
                  <h2 className="font-manrope font-bold text-xl text-ink">
                    {targetContribution.title}
                  </h2>
                  <p className="text-xs text-muted mt-1">
                    Pemilik: <strong className="text-ink">{requesterName}</strong>
                  </p>
                  {targetProject && (
                    <p className="text-xs text-primary font-medium mt-0.5">
                      Proyek: {targetProject.title} ({targetProject.role})
                    </p>
                  )}
                  <p className="text-xs text-muted mt-0.5">
                    Periode: {formatDateRange(targetContribution.startedAt, targetContribution.endedAt)}
                  </p>
                </div>

                <div className="pt-3 border-t border-border">
                  <p className="text-xs font-semibold text-muted mb-1">Deskripsi pekerjaan</p>
                  <p className="text-sm text-ink-soft leading-relaxed whitespace-pre-line">
                    {targetContribution.description}
                  </p>
                </div>

                {targetContribution.outputSummary && (
                  <div className="rounded-lg bg-surface-subtle p-3">
                    <p className="text-xs font-semibold text-muted mb-0.5">Output</p>
                    <p className="text-sm text-ink">{targetContribution.outputSummary}</p>
                  </div>
                )}

                {targetEvidences.length > 0 && (
                  <div className="space-y-2 pt-2">
                    <p className="text-xs font-semibold text-muted">
                      Bukti yang dibagikan ({targetEvidences.length})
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
                  <h2 className="font-manrope font-bold text-lg text-ink">
                    Tanggapan Konfirmasimu
                  </h2>
                  <p className="text-xs text-muted mt-1">
                    Kamu bebas mengkonfirmasi sebagian atau menolak jika tidak menyaksikan bagian tertentu. Pernyataan ini adalah konteks kolaborator, bukan verifikasi formal.
                  </p>
                </div>

                <fieldset className="space-y-2">
                  <legend className="text-xs font-semibold text-ink mb-1">
                    Pilihan konfirmasi (wajib)
                  </legend>
                  {(
                    [
                      {
                        value: 'confirmed',
                        title: 'Konfirmasi deskripsi ini',
                        desc: 'Saya menyaksikan dan dapat mengkonfirmasi pekerjaan yang dijelaskan.',
                      },
                      {
                        value: 'partially-confirmed',
                        title: 'Konfirmasi sebagian',
                        desc: 'Saya hanya dapat mengkonfirmasi sebagian cakupan kerja di atas.',
                      },
                      {
                        value: 'disputed',
                        title: 'Tidak dapat mengkonfirmasi / Perlu klarifikasi',
                        desc: 'Deskripsi tidak sesuai dengan pengamatan saya atau butuh perbaikan.',
                      },
                    ] as const
                  ).map((opt) => (
                    <label
                      key={opt.value}
                      className={`block rounded-xl border p-3 cursor-pointer transition-colors ${
                        response === opt.value
                          ? 'border-primary bg-lavender/40'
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
                  <label htmlFor="attest-scope" className="block text-xs font-semibold text-ink mb-1">
                    Cakupan yang kamu ketahui / dasar konfirmasi (wajib)
                  </label>
                  <input
                    id="attest-scope"
                    type="text"
                    required
                    value={scopeDescription}
                    onChange={(e) => setScopeDescription(e.target.value)}
                    placeholder="Contoh: Bekerja bersama di divisi acara saat menyiapkan form & rekap peserta"
                    className="w-full text-sm border border-border rounded-xl px-3.5 py-2.5 bg-surface"
                  />
                </div>

                <div>
                  <label htmlFor="attest-comment" className="block text-xs font-semibold text-ink mb-1">
                    Catatan tambahan (opsional)
                  </label>
                  <textarea
                    id="attest-comment"
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Tambahkan konteks yang membantu pembaca memahami kontribusi ini."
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
                  <span>
                    Izinkan pembaca portofolio publik melihat konfirmasi ini (opsional — default{' '}
                    <strong>privat hanya untuk pemilik kontribusi</strong>; jika dicentang akan membuka ACL{' '}
                    <code>public: read</code> pada file review ini saja).
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary w-full text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {submitting
                    ? 'Menyimpan schema:Review ke Pod kamu…'
                    : 'Simpan Konfirmasi di Pod Saya'}
                </button>
              </form>
            </div>
          )}

          {/* History of Attestations Written by This User */}
          <section className="card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <BadgeCheck className="w-5 h-5 text-primary" />
              <h2 className="font-manrope font-bold text-lg text-ink">
                Konfirmasi yang Pernah Kamu Berikan ({myAttestations.length})
              </h2>
            </div>

            {myAttestations.length === 0 ? (
              <p className="text-sm text-muted">
                Belum ada konfirmasi yang tersimpan di container <code className="text-ink">/trace/attestations/</code> Pod kamu.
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
                        <span className="text-xs text-muted">{formatDate(att.createdAt)}</span>
                      </div>
                      <p className="text-sm font-medium text-ink">{att.scopeDescription}</p>
                      {att.comment && <p className="text-xs text-ink-soft">{att.comment}</p>}
                      <p className="text-[11px] font-mono text-muted break-all">
                        Review URI: {att.thingUri}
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
          title="Peer Attestation"
          resourceUri={inspectAtt.uri}
          jsonLd={attestationToJsonLd(inspectAtt)}
        />
      )}
    </AppShell>
  )
}
