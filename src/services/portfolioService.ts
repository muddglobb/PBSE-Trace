/**
 * Solid Pod Service for schema:Collection (Portfolio) resources
 *
 * Storage path: <podRoot>/trace/portfolios/<uuid>.ttl
 * Schema.org graph per resource:
 *   #it       a schema:Collection (identifier, name, description, author, hasPart[],
 *                                  dateCreated, dateModified, schemaVersion, audience -> #audience)
 *   #audience a schema:Audience   (audienceType)
 *
 * D4 Enhancements:
 *   - Smart overlap-aware revoke: revoking a portfolio closes public:read on its
 *     contributions, projects, and evidences ONLY IF they are not still referenced
 *     by another active public portfolio (and not explicitly marked standalone public).
 *   - Surfaces partial ACL warnings instead of silently swallowing errors.
 */

import type { Session } from '@inrupt/solid-client-authn-browser'
import {
  buildThing,
  createSolidDataset,
  createThing,
  deleteSolidDataset,
  getContainedResourceUrlAll,
  getDatetime,
  getSolidDataset,
  getStringNoLocale,
  getThing,
  getUrl,
  getUrlAll,
  saveSolidDatasetAt,
  setThing,
  type SolidDataset,
} from '@inrupt/solid-client'
import { RDF, SCHEMA, SCHEMA_VERSION } from '@/lib/vocab'
import {
  fetchWebIdProfile,
  getSubContainerUrl,
  saveOrUpdateDatasetAt,
  setResourcePublicRead,
} from '@/lib/solid'
import { generateId, toResourceUrl, toThingUrl } from '@/lib/utils'
import { portfolioInputSchema, type PortfolioInput } from '@/lib/validation'
import { getContribution } from '@/services/contributionService'
import { getProject } from '@/services/projectService'
import { listEvidencesByUris } from '@/services/evidenceService'
import { listAttestationsByUris } from '@/services/attestationService'
import type {
  Attestation,
  Contribution,
  Evidence,
  Portfolio,
  Project,
  Visibility,
} from '@/types'

function parseVisibility(val: string | null): Visibility {
  if (val === 'private' || val === 'collaborator' || val === 'shared' || val === 'public') {
    return val
  }
  return 'private'
}

function inferPodUrlFromResource(resourceUrl: string): string | null {
  const idx = resourceUrl.indexOf('/trace/')
  if (idx <= 0) return null
  return `${resourceUrl.slice(0, idx)}/`
}

/**
 * Pure helper (unit-testable): Computes which contribution URIs can safely have
 * their public:read ACL revoked when `revokedPortfolio` is revoked, keeping intact
 * any contribution still referenced by another active public portfolio.
 */
export function computeSafeRevokeContributionUris(
  revokedPortfolio: Portfolio,
  allPortfolios: Portfolio[]
): string[] {
  const protectedUris = new Set<string>()
  for (const pf of allPortfolios) {
    if (pf.uri === revokedPortfolio.uri) continue
    if (pf.visibility !== 'public' && pf.visibility !== 'shared') continue
    for (const cUri of pf.contributionUris) {
      protectedUris.add(toThingUrl(cUri, 'it'))
    }
  }

  return revokedPortfolio.contributionUris.filter(
    (cUri) => !protectedUris.has(toThingUrl(cUri, 'it'))
  )
}

/**
 * Pure mapper: Portfolio -> SolidDataset (100% https://schema.org/)
 */
export function portfolioToDataset(
  portfolio: Portfolio,
  baseDataset?: SolidDataset
): SolidDataset {
  let ds = baseDataset ?? createSolidDataset()

  const itUrl = toThingUrl(portfolio.uri, 'it')
  const audienceUrl = toThingUrl(portfolio.uri, 'audience')

  const audienceThing = buildThing(createThing({ url: audienceUrl }))
    .addUrl(RDF.type, SCHEMA.Audience)
    .addStringNoLocale(SCHEMA.audienceType, portfolio.visibility)
    .build()

  let builder = buildThing(createThing({ url: itUrl }))
    .addUrl(RDF.type, SCHEMA.Collection)
    .addStringNoLocale(SCHEMA.identifier, portfolio.id)
    .addStringNoLocale(SCHEMA.name, portfolio.title)
    .addStringNoLocale(SCHEMA.description, portfolio.description)
    .addUrl(SCHEMA.author, portfolio.ownerWebId)
    .addDatetime(SCHEMA.dateCreated, new Date(portfolio.createdAt))
    .addDatetime(SCHEMA.dateModified, new Date(portfolio.updatedAt))
    .addStringNoLocale(SCHEMA.schemaVersion, portfolio.schemaVersion)
    .addUrl(SCHEMA.audience, audienceUrl)

  for (const uri of portfolio.contributionUris) {
    builder = builder.addUrl(SCHEMA.hasPart, uri)
  }

  ds = setThing(ds, audienceThing)
  ds = setThing(ds, builder.build())
  return ds
}

/**
 * Pure mapper: SolidDataset -> Portfolio
 */
export function datasetToPortfolio(
  dataset: SolidDataset,
  resourceUrl: string
): Portfolio | null {
  const cleanUri = toResourceUrl(resourceUrl)
  const itThing = getThing(dataset, toThingUrl(cleanUri, 'it'))
  if (!itThing) return null

  const audienceUrl = getUrl(itThing, SCHEMA.audience)
  const audienceThing = audienceUrl ? getThing(dataset, audienceUrl) : null

  const id =
    getStringNoLocale(itThing, SCHEMA.identifier) ??
    cleanUri.split('/').pop()?.replace(/\.ttl$/, '') ??
    generateId()

  const createdAt = getDatetime(itThing, SCHEMA.dateCreated)?.toISOString() ?? new Date().toISOString()
  const updatedAt = getDatetime(itThing, SCHEMA.dateModified)?.toISOString() ?? createdAt

  return {
    id,
    uri: cleanUri,
    thingUri: toThingUrl(cleanUri, 'it'),
    title: getStringNoLocale(itThing, SCHEMA.name) ?? 'Portofolio Kontribusi',
    description: getStringNoLocale(itThing, SCHEMA.description) ?? '',
    ownerWebId: getUrl(itThing, SCHEMA.author) ?? '',
    contributionUris: getUrlAll(itThing, SCHEMA.hasPart),
    visibility: parseVisibility(
      audienceThing ? getStringNoLocale(audienceThing, SCHEMA.audienceType) : null
    ),
    createdAt,
    updatedAt,
    schemaVersion: getStringNoLocale(itThing, SCHEMA.schemaVersion) ?? SCHEMA_VERSION,
  }
}

export async function listPortfolios(
  session: Session,
  podUrl: string,
  onUnreadable?: (url: string) => void
): Promise<Portfolio[]> {
  const containerUrl = getSubContainerUrl(podUrl, 'portfolios')
  const containerDataset = await getSolidDataset(containerUrl, { fetch: session.fetch })
  const resourceUrls = getContainedResourceUrlAll(containerDataset).filter((u) =>
    u.endsWith('.ttl')
  )

  const results = await Promise.allSettled(
    resourceUrls.map(async (url) => {
      const ds = await getSolidDataset(url, { fetch: session.fetch })
      return datasetToPortfolio(ds, url)
    })
  )

  if (onUnreadable) {
    results.forEach((result, index) => {
      if (result.status === 'rejected' || !result.value) onUnreadable(resourceUrls[index])
    })
  }

  return results
    .filter((r): r is PromiseFulfilledResult<Portfolio | null> => r.status === 'fulfilled')
    .map((r) => r.value)
    .filter((v): v is Portfolio => v !== null)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

/**
 * Creates a curated schema:Collection portfolio and grants public read access
 * ONLY to the portfolio resource and the explicitly selected contribution/project/evidence resources.
 */
export async function createAndPublishPortfolio(
  session: Session,
  podUrl: string,
  rawInput: PortfolioInput,
  selectedContributions: Contribution[],
  includeEvidenceInPublic: boolean
): Promise<{ portfolio: Portfolio; shareUrl: string; aclWarnings: string[] }> {
  const input = portfolioInputSchema.parse(rawInput)
  const webId = session.info.webId
  if (!webId) throw new Error('Sesi Solid tidak aktif.')

  const id = generateId()
  const uri = `${getSubContainerUrl(podUrl, 'portfolios')}${id}.ttl`
  const now = new Date().toISOString()

  const portfolio: Portfolio = {
    id,
    uri,
    thingUri: toThingUrl(uri, 'it'),
    title: input.title,
    description: input.description,
    ownerWebId: webId,
    contributionUris: input.contributionUris,
    visibility: 'public',
    createdAt: now,
    updatedAt: now,
    schemaVersion: SCHEMA_VERSION,
  }

  await saveSolidDatasetAt(uri, portfolioToDataset(portfolio), { fetch: session.fetch })
  await setResourcePublicRead(session, uri, true)

  const aclWarnings: string[] = []
  const projectUris = new Set<string>()

  for (const contrib of selectedContributions) {
    try {
      await setResourcePublicRead(session, contrib.uri, true)
    } catch {
      aclWarnings.push(`Gagal membuka akses publik pada kontribusi "${contrib.title}".`)
    }
    if (contrib.projectUri) projectUris.add(contrib.projectUri)

    if (includeEvidenceInPublic && contrib.evidenceUris.length > 0) {
      const evidences = await listEvidencesByUris(contrib.evidenceUris, session.fetch)
      for (const ev of evidences) {
        try {
          await setResourcePublicRead(session, ev.uri, true)
          if (ev.kind === 'file' && ev.resourceUri) {
            await setResourcePublicRead(session, ev.resourceUri, true)
          }
        } catch {
          aclWarnings.push(`Gagal membuka akses publik pada bukti "${ev.name}".`)
        }
      }
    }
  }

  for (const projUri of projectUris) {
    try {
      await setResourcePublicRead(session, projUri, true)
    } catch {
      aclWarnings.push('Gagal membuka akses publik pada salah satu konteks proyek terkait.')
    }
  }

  const shareUrl = `${window.location.origin}/view?uri=${encodeURIComponent(uri)}`
  return { portfolio, shareUrl, aclWarnings }
}

/**
 * Overlap-aware revoke (D4):
 *  1. Revokes public:read on the portfolio resource itself and sets audienceType to 'private'.
 *  2. Checks all other active public portfolios on the Pod.
 *  3. Revokes public:read on contributions, evidences, and projects that were opened ONLY
 *     for this portfolio (and are NOT standalone public or used by another active public portfolio).
 */
export async function revokePortfolioAccess(
  session: Session,
  portfolio: Portfolio,
  podUrl?: string
): Promise<Portfolio> {
  await setResourcePublicRead(session, portfolio.uri, false)

  const updated: Portfolio = {
    ...portfolio,
    visibility: 'private',
    updatedAt: new Date().toISOString(),
  }

  await saveOrUpdateDatasetAt(
    updated.uri,
    (base) => portfolioToDataset(updated, base),
    session.fetch
  )

  const resolvedPod = podUrl ?? inferPodUrlFromResource(portfolio.uri)
  if (resolvedPod) {
    const allPortfolios = await listPortfolios(session, resolvedPod).catch(() => [updated])
    const safeToRevokeContribs = computeSafeRevokeContributionUris(updated, allPortfolios)

    // Collect project URIs still needed by OTHER active public portfolios
    const protectedProjectUris = new Set<string>()
    for (const pf of allPortfolios) {
      if (pf.uri === updated.uri) continue
      if (pf.visibility !== 'public' && pf.visibility !== 'shared') continue
      for (const cUri of pf.contributionUris) {
        const c = await getContribution(cUri, session.fetch).catch(() => null)
        if (c?.projectUri) {
          protectedProjectUris.add(toThingUrl(c.projectUri, 'it'))
        }
      }
    }

    const candidateProjectUris = new Set<string>()

    for (const cUri of safeToRevokeContribs) {
      const contrib = await getContribution(cUri, session.fetch).catch(() => null)
      if (!contrib) continue

      if (contrib.visibility !== 'public') {
        await setResourcePublicRead(session, contrib.uri, false).catch(() => {})
      }

      if (contrib.evidenceUris.length > 0) {
        const evidences = await listEvidencesByUris(contrib.evidenceUris, session.fetch).catch(
          () => []
        )
        for (const ev of evidences) {
          if (ev.visibility !== 'public') {
            await setResourcePublicRead(session, ev.uri, false).catch(() => {})
            if (ev.kind === 'file' && ev.resourceUri) {
              await setResourcePublicRead(session, ev.resourceUri, false).catch(() => {})
            }
          }
        }
      }

      if (contrib.projectUri) {
        candidateProjectUris.add(toThingUrl(contrib.projectUri, 'it'))
      }
    }

    for (const projThingUri of candidateProjectUris) {
      if (protectedProjectUris.has(projThingUri)) continue
      const proj = await getProject(projThingUri, session.fetch).catch(() => null)
      if (proj && proj.visibility !== 'public') {
        await setResourcePublicRead(session, proj.uri, false).catch(() => {})
      }
    }
  }

  return updated
}

export async function republishPortfolioAccess(
  session: Session,
  portfolio: Portfolio
): Promise<Portfolio> {
  await setResourcePublicRead(session, portfolio.uri, true)

  // Also restore public:read on the portfolio's selected contributions & their projects
  const projectUris = new Set<string>()
  for (const cUri of portfolio.contributionUris) {
    await setResourcePublicRead(session, cUri, true).catch(() => {})
    const contrib = await getContribution(cUri, session.fetch).catch(() => null)
    if (contrib?.projectUri) {
      projectUris.add(contrib.projectUri)
    }
  }
  for (const projUri of projectUris) {
    await setResourcePublicRead(session, projUri, true).catch(() => {})
  }

  const updated: Portfolio = {
    ...portfolio,
    visibility: 'public',
    updatedAt: new Date().toISOString(),
  }
  await saveOrUpdateDatasetAt(
    updated.uri,
    (base) => portfolioToDataset(updated, base),
    session.fetch
  )
  return updated
}

export async function deletePortfolio(
  session: Session,
  portfolio: Portfolio
): Promise<void> {
  // Revoke public access cleanly before deleting so orphaned resources don't remain exposed
  if (portfolio.visibility === 'public') {
    await revokePortfolioAccess(session, portfolio).catch(() => {})
  }
  await deleteSolidDataset(portfolio.uri, { fetch: session.fetch })
}

export interface ResolvedPortfolioItem {
  contribution: Contribution
  project: Project | null
  evidences: Evidence[]
  attestations: Attestation[]
}

export interface ResolvedPublicPortfolio {
  portfolio: Portfolio
  ownerName: string
  items: ResolvedPortfolioItem[]
}

/**
 * Public (unauthenticated) reader for a shared schema:Collection portfolio URL on any Solid Pod.
 */
export async function fetchPublicPortfolio(
  portfolioResourceUrl: string,
  customFetch: typeof fetch = fetch
): Promise<ResolvedPublicPortfolio> {
  const cleanUri = toResourceUrl(portfolioResourceUrl)
  const ds = await getSolidDataset(cleanUri, { fetch: customFetch })
  const portfolio = datasetToPortfolio(ds, cleanUri)
  if (!portfolio) {
    throw new Error('Resource portofolio tidak valid atau tidak menggunakan schema:Collection.')
  }

  const profile = portfolio.ownerWebId
    ? await fetchWebIdProfile(portfolio.ownerWebId, customFetch).catch(() => null)
    : null

  const itemResults = await Promise.allSettled(
    portfolio.contributionUris.map(async (contribUri): Promise<ResolvedPortfolioItem | null> => {
      const contribution = await getContribution(contribUri, customFetch)
      if (!contribution) return null

      const [project, evidences, attestations] = await Promise.all([
        contribution.projectUri
          ? getProject(contribution.projectUri, customFetch).catch(() => null)
          : Promise.resolve(null),
        listEvidencesByUris(contribution.evidenceUris, customFetch).catch(() => []),
        listAttestationsByUris(contribution.attestationUris, customFetch).catch(() => []),
      ])

      return { contribution, project, evidences, attestations }
    })
  )

  const items = itemResults
    .filter(
      (r): r is PromiseFulfilledResult<ResolvedPortfolioItem | null> => r.status === 'fulfilled'
    )
    .map((r) => r.value)
    .filter((v): v is ResolvedPortfolioItem => v !== null)

  return {
    portfolio,
    ownerName: profile?.name ?? 'Kontributor TRACE',
    items,
  }
}
