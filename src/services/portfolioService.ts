/**
 * Solid Pod Service for schema:Collection (Portfolio) resources
 *
 * Storage path: <podRoot>/trace/portfolios/<uuid>.ttl
 * Schema.org graph per resource:
 *   #it       a schema:Collection (identifier, name, description, author, hasPart[],
 *                                  dateCreated, dateModified, schemaVersion, audience -> #audience)
 *   #audience a schema:Audience   (audienceType)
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
  podUrl: string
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
): Promise<{ portfolio: Portfolio; shareUrl: string }> {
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

  // Set granular public read access ONLY on selected resources
  await setResourcePublicRead(session, uri, true)

  const projectUris = new Set<string>()
  for (const contrib of selectedContributions) {
    await setResourcePublicRead(session, contrib.uri, true).catch(() => {})
    if (contrib.projectUri) projectUris.add(contrib.projectUri)

    if (includeEvidenceInPublic && contrib.evidenceUris.length > 0) {
      const evidences = await listEvidencesByUris(contrib.evidenceUris, session.fetch)
      for (const ev of evidences) {
        await setResourcePublicRead(session, ev.uri, true).catch(() => {})
        if (ev.kind === 'file' && ev.resourceUri) {
          await setResourcePublicRead(session, ev.resourceUri, true).catch(() => {})
        }
      }
    }
  }

  for (const projUri of projectUris) {
    await setResourcePublicRead(session, projUri, true).catch(() => {})
  }

  const shareUrl = `${window.location.origin}/view?uri=${encodeURIComponent(uri)}`
  return { portfolio, shareUrl }
}

export async function revokePortfolioAccess(
  session: Session,
  portfolio: Portfolio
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
  return updated
}

export async function republishPortfolioAccess(
  session: Session,
  portfolio: Portfolio
): Promise<Portfolio> {
  await setResourcePublicRead(session, portfolio.uri, true)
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
