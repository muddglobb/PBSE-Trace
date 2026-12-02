import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Check,
  Code2,
  Copy,
  ExternalLink,
  FileCode2,
  Loader2,
  SearchCode,
  ShieldCheck,
} from 'lucide-react'
import { getSolidDataset } from '@inrupt/solid-client'
import { AppShell } from '@/components/layout/AppShell'
import { ErrorBanner } from '@/components/ui/PodConnectPrompt'
import { useSolidAuth } from '@/hooks/useSolidAuth'
import { datasetToTurtle, describeSolidError } from '@/lib/solid'
import { datasetToProject } from '@/services/projectService'
import { datasetToContribution } from '@/services/contributionService'
import { datasetToEvidence } from '@/services/evidenceService'
import { datasetToAttestation } from '@/services/attestationService'
import { datasetToPortfolio } from '@/services/portfolioService'
import { datasetToTask } from '@/services/taskService'
import {
  attestationToJsonLd,
  contributionToJsonLd,
  evidenceToJsonLd,
  portfolioToJsonLd,
  projectToJsonLd,
  taskToJsonLd,
} from '@/lib/jsonld'
import { toResourceUrl, unwrapResourceUri } from '@/lib/utils'

interface InspectedResult {
  resourceUri: string
  detectedType: string
  title: string
  subtitle: string
  details: Array<{ label: string; value: string }>
  turtle: string
  jsonLd: unknown | null
}

/**
 * Standalone Solid Pod Resource & Schema.org Inspector (/inspect?uri=...) (D5)
 *
 * Reads any public Solid Pod resource (or private resource when logged in) directly
 * from the Pod, displays raw RDF Turtle, converts to pure https://schema.org JSON-LD,
 * and renders a structured visual preview to prove data portability.
 */
export default function InspectPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { session, isLoggedIn } = useSolidAuth()

  const initialUri = unwrapResourceUri(searchParams.get('uri') || '')
  const [uriInput, setUriInput] = useState(initialUri)
  const [result, setResult] = useState<InspectedResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'summary' | 'turtle' | 'jsonld'>('summary')
  const [copied, setCopied] = useState<'turtle' | 'jsonld' | null>(null)

  const inspectUri = useCallback(async (rawTarget: string) => {
    const resolved = unwrapResourceUri(rawTarget)
    if (!resolved) return
    const cleanUri = toResourceUrl(resolved)

    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const activeFetch = isLoggedIn ? session.fetch : fetch
      const dataset = await getSolidDataset(cleanUri, { fetch: activeFetch })
      const turtle = await datasetToTurtle(dataset)

      // Detect entity type cleanly via our pure Schema.org mappers
      const project = datasetToProject(dataset, cleanUri)
      if (project) {
        setResult({
          resourceUri: cleanUri,
          detectedType: 'schema:Project (+ DigitalDocument & OrganizationRole)',
          title: project.title,
          subtitle: `${project.category} • Peran: ${project.role}`,
          details: [
            { label: 'Deskripsi', value: project.description },
            { label: 'Pemilik (schema:founder)', value: project.ownerWebId },
            { label: 'Anggota tercatat', value: `${project.members.length + 1} orang` },
            ...(project.sharedSourceUri
              ? [{ label: 'Proyek Induk (schema:sameAs)', value: project.sharedSourceUri }]
              : []),
          ],
          turtle,
          jsonLd: projectToJsonLd(project),
        })
        return
      }

      const task = datasetToTask(dataset, cleanUri)
      if (task) {
        setResult({
          resourceUri: cleanUri,
          detectedType: 'schema:Action (Project Task)',
          title: task.title,
          subtitle: `Status: ${task.status}`,
          details: [
            { label: 'Deskripsi', value: task.description },
            { label: 'Pemberi tugas (schema:agent)', value: task.assignerWebId },
            { label: 'Penerima tugas (schema:participant)', value: task.assigneeWebId },
            { label: 'Proyek (schema:object)', value: task.projectUri },
            ...(task.resultContributionUri
              ? [{ label: 'Hasil Kontribusi (schema:result)', value: task.resultContributionUri }]
              : []),
          ],
          turtle,
          jsonLd: taskToJsonLd(task),
        })
        return
      }

      const attestation = datasetToAttestation(dataset, cleanUri)
      if (attestation && attestation.contributionUri) {
        setResult({
          resourceUri: cleanUri,
          detectedType: 'schema:Review (+ schema:Rating)',
          title: `Konfirmasi Rekan (${attestation.response})`,
          subtitle: `Oleh: ${attestation.attesterWebId}`,
          details: [
            { label: 'Kontribusi Ditinjau (schema:itemReviewed)', value: attestation.contributionUri },
            { label: 'Cakupan (schema:reviewAspect)', value: attestation.scopeDescription },
            ...(attestation.comment
              ? [{ label: 'Catatan (schema:reviewBody)', value: attestation.comment }]
              : []),
          ],
          turtle,
          jsonLd: attestationToJsonLd(attestation),
        })
        return
      }

      const portfolio = datasetToPortfolio(dataset, cleanUri)
      if (portfolio && cleanUri.includes('/portfolios/')) {
        setResult({
          resourceUri: cleanUri,
          detectedType: 'schema:Collection (Portfolio)',
          title: portfolio.title,
          subtitle: `${portfolio.contributionUris.length} kontribusi terpilih`,
          details: [
            { label: 'Deskripsi', value: portfolio.description },
            { label: 'Pemilik (schema:author)', value: portfolio.ownerWebId },
            { label: 'Visibilitas', value: portfolio.visibility },
          ],
          turtle,
          jsonLd: portfolioToJsonLd(portfolio),
        })
        return
      }

      const evidence = datasetToEvidence(dataset, cleanUri)
      if (evidence && (evidence.resourceUri || evidence.externalUrl)) {
        setResult({
          resourceUri: cleanUri,
          detectedType:
            evidence.kind === 'file' ? 'schema:MediaObject' : 'schema:DigitalDocument',
          title: evidence.name,
          subtitle:
            evidence.kind === 'file'
              ? `${evidence.mediaType || 'File'}${evidence.contentSize ? ` • ${evidence.contentSize}` : ''}`
              : evidence.externalUrl || 'Tautan eksternal',
          details: [
            { label: 'Deskripsi', value: evidence.description },
            { label: 'Kontribusi (schema:isPartOf)', value: evidence.contributionUri },
            ...(evidence.resourceUri
              ? [{ label: 'URL File (schema:contentUrl)', value: evidence.resourceUri }]
              : []),
            ...(evidence.sha256
              ? [{ label: 'Integritas SHA-256 (schema:sha256)', value: evidence.sha256 }]
              : []),
          ],
          turtle,
          jsonLd: evidenceToJsonLd(evidence),
        })
        return
      }

      const contribution = datasetToContribution(dataset, cleanUri)
      if (contribution && contribution.projectUri) {
        setResult({
          resourceUri: cleanUri,
          detectedType: 'schema:CreativeWork (Contribution)',
          title: contribution.title,
          subtitle: `${contribution.category} • ${contribution.startedAt}${contribution.endedAt ? ` – ${contribution.endedAt}` : ''}`,
          details: [
            { label: 'Deskripsi', value: contribution.description },
            { label: 'Kontributor (schema:author)', value: contribution.contributorWebId },
            { label: 'Proyek (schema:about)', value: contribution.projectUri },
            ...(contribution.outputSummary
              ? [{ label: 'Output (schema:abstract)', value: contribution.outputSummary }]
              : []),
            ...(contribution.taskUri
              ? [{ label: 'Tugas Terkait (schema:isBasedOn)', value: contribution.taskUri }]
              : []),
          ],
          turtle,
          jsonLd: contributionToJsonLd(contribution),
        })
        return
      }

      // Generic RDF Turtle fallback for any valid Solid Pod resource
      setResult({
        resourceUri: cleanUri,
        detectedType: 'RDF SolidDataset (Generic Turtle)',
        title: cleanUri.split('/').pop() || cleanUri,
        subtitle: 'Resource RDF berhasil dibaca langsung dari Solid Pod',
        details: [{ label: 'URI Resource', value: cleanUri }],
        turtle,
        jsonLd: null,
      })
    } catch (err) {
      setError(
        describeSolidError(
          err,
          'Gagal membaca resource RDF dari Solid Pod. Pastikan URI benar dan memiliki izin baca (publik atau akun kamu sedang login).'
        )
      )
    } finally {
      setLoading(false)
    }
  }, [isLoggedIn, session])

  useEffect(() => {
    if (!initialUri) return
    setUriInput(initialUri)
    void inspectUri(initialUri)
  }, [initialUri, inspectUri])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const resolved = unwrapResourceUri(uriInput)
    if (!resolved) return
    setUriInput(resolved)
    setSearchParams({ uri: resolved }, { replace: true })
    void inspectUri(resolved)
  }

  const handleCopy = async (kind: 'turtle' | 'jsonld', text: string) => {
    await navigator.clipboard.writeText(text)
    setCopied(kind)
    setTimeout(() => setCopied(null), 2000)
  }

  return (
    <AppShell>
      <div className="max-w-4xl space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-manrope font-bold text-2xl sm:text-3xl text-ink flex items-center gap-2.5">
              <SearchCode className="w-7 h-7 text-primary" />
              Solid &amp; Schema.org Inspector
            </h1>
            <p className="text-muted text-sm mt-1">
              Tempel sembarang URI <code className="text-ink">.ttl</code> (atau link portofolio/proyek) dari Solid Pod mana pun untuk memeriksa RDF Turtle asli dan konversi JSON-LD <code className="text-ink">https://schema.org</code>.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-lavender text-primary">
            <ShieldCheck className="w-3.5 h-3.5" />
            {isLoggedIn ? 'Mode Terautentikasi' : 'Mode Anonim (Publik)'}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="card p-5 space-y-3">
          <label htmlFor="inspect-uri" className="block text-xs font-semibold text-ink">
            URI Resource Solid Pod (.ttl) atau Tautan TRACE
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id="inspect-uri"
              type="url"
              required
              value={uriInput}
              onChange={(e) => setUriInput(e.target.value)}
              placeholder="https://nama.solidcommunity.net/trace/contributions/....ttl"
              className="flex-1 text-xs font-mono border border-border rounded-xl px-3.5 py-2.5 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
            <button
              type="submit"
              disabled={loading}
              className="btn-primary text-xs py-2.5 px-4 inline-flex items-center justify-center gap-1.5 shrink-0"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <SearchCode className="w-4 h-4" />}
              Inspeksi Resource
            </button>
          </div>
        </form>

        {error && <ErrorBanner message={error} />}

        {result && (
          <div className="space-y-4">
            {/* Result Header */}
            <div className="card p-5 flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <span className="inline-block text-xs font-semibold bg-sky text-teal px-2.5 py-0.5 rounded-full">
                  {result.detectedType}
                </span>
                <h2 className="font-manrope font-bold text-xl text-ink">{result.title}</h2>
                <p className="text-xs text-muted">{result.subtitle}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={result.resourceUri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary text-xs py-1.5 px-3 inline-flex items-center gap-1"
                >
                  Buka URI Pod
                  <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href="https://validator.schema.org/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary text-xs py-1.5 px-3 inline-flex items-center gap-1 text-teal"
                >
                  validator.schema.org
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'summary', label: 'Ringkasan Visual', icon: ShieldCheck },
                  { id: 'turtle', label: 'RDF Turtle (.ttl)', icon: FileCode2 },
                  ...(result.jsonLd
                    ? [{ id: 'jsonld' as const, label: 'JSON-LD (Schema.org)', icon: Code2 }]
                    : []),
                ] as const
              ).map((t) => {
                const Icon = t.icon
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl border transition-colors ${
                      activeTab === t.id
                        ? 'bg-lavender text-primary border-primary/30'
                        : 'bg-surface text-ink-soft border-border hover:bg-surface-subtle'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {t.label}
                  </button>
                )
              })}
            </div>

            {activeTab === 'summary' && (
              <div className="card p-6 space-y-3">
                <dl className="divide-y divide-border/70">
                  {result.details.map((d) => (
                    <div key={d.label} className="py-2.5 first:pt-0 last:pb-0">
                      <dt className="text-xs font-semibold text-muted">{d.label}</dt>
                      <dd className="text-sm text-ink mt-0.5 break-all whitespace-pre-line">
                        {d.value}
                      </dd>
                    </div>
                  ))}
                </dl>
                {result.resourceUri.includes('/portfolios/') && (
                  <div className="pt-2">
                    <Link
                      to={`/view?uri=${encodeURIComponent(result.resourceUri)}`}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      Buka di Public Portfolio Viewer →
                    </Link>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'turtle' && (
              <div className="card overflow-hidden">
                <div className="px-4 py-2.5 bg-surface-subtle border-b border-border flex items-center justify-between">
                  <span className="text-xs font-semibold text-muted">
                    RDF Turtle asli dari Solid Pod
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopy('turtle', result.turtle)}
                    className="btn-secondary text-xs py-1 px-2.5 inline-flex items-center gap-1"
                  >
                    {copied === 'turtle' ? (
                      <Check className="w-3.5 h-3.5 text-teal" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copied === 'turtle' ? 'Tersalin' : 'Salin Turtle'}
                  </button>
                </div>
                <pre className="p-5 overflow-auto bg-[#1D1E2E] text-[#E8EAFF] text-xs font-mono leading-relaxed max-h-[520px]">
                  {result.turtle}
                </pre>
              </div>
            )}

            {activeTab === 'jsonld' && result.jsonLd !== null && (
              <div className="card overflow-hidden">
                <div className="px-4 py-2.5 bg-surface-subtle border-b border-border flex items-center justify-between">
                  <span className="text-xs font-semibold text-muted">
                    JSON-LD (@context: &quot;https://schema.org&quot;)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopy('jsonld', JSON.stringify(result.jsonLd, null, 2))
                    }
                    className="btn-secondary text-xs py-1 px-2.5 inline-flex items-center gap-1"
                  >
                    {copied === 'jsonld' ? (
                      <Check className="w-3.5 h-3.5 text-teal" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copied === 'jsonld' ? 'Tersalin' : 'Salin JSON-LD'}
                  </button>
                </div>
                <pre className="p-5 overflow-auto bg-[#1D1E2E] text-[#E8EAFF] text-xs font-mono leading-relaxed max-h-[520px]">
                  {JSON.stringify(result.jsonLd, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  )
}
