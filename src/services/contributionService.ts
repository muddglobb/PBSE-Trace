/**
 * Solid Pod Service for schema:CreativeWork (Contribution) resources
 *
 * Storage path: <podRoot>/trace/contributions/<uuid>.ttl
 * Schema.org graph per resource:
 *   #it       a schema:CreativeWork (identifier, name, description, abstract, author, about,
 *                                    keywords, temporalCoverage, hasPart, review,
 *                                    creativeWorkStatus, dateCreated, dateModified,
 *                                    schemaVersion, audience -> #audience)
 *   #audience a schema:Audience     (audienceType)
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
  getSubContainerUrl,
  saveOrUpdateDatasetAt,
  setResourcePublicRead,
} from '@/lib/solid'
import {
  buildTemporalCoverage,
  generateId,
  parseTemporalCoverage,
  toResourceUrl,
  toThingUrl,
} from '@/lib/utils'
import {
  CONTRIBUTION_CATEGORIES,
  contributionInputSchema,
  type ContributionInput,
} from '@/lib/validation'
import { validateAttestationForContribution } from '@/services/attestationService'
import type {
  Contribution,
  ContributionCategory,
  ContributionStatus,
  Visibility,
} from '@/types'

function parseCategory(val: string | null): ContributionCategory {
  if (val && (CONTRIBUTION_CATEGORIES as readonly string[]).includes(val)) {
    return val as ContributionCategory
  }
  return 'other'
}

function parseStatus(val: string | null): ContributionStatus {
  if (val === 'Draft' || val === 'Recorded' || val === 'Archived') return val
  return 'Recorded'
}

function parseVisibility(val: string | null): Visibility {
  if (val === 'private' || val === 'collaborator' || val === 'shared' || val === 'public') {
    return val
  }
  return 'private'
}

/**
 * Pure mapper: Contribution -> SolidDataset (100% https://schema.org/)
 */
export function contributionToDataset(
  contribution: Contribution,
  baseDataset?: SolidDataset
): SolidDataset {
  let ds = baseDataset ?? createSolidDataset()

  const itUrl = toThingUrl(contribution.uri, 'it')
  const audienceUrl = toThingUrl(contribution.uri, 'audience')

  const audienceThing = buildThing(createThing({ url: audienceUrl }))
    .addUrl(RDF.type, SCHEMA.Audience)
    .addStringNoLocale(SCHEMA.audienceType, contribution.visibility)
    .build()

  let builder = buildThing(createThing({ url: itUrl }))
    .addUrl(RDF.type, SCHEMA.CreativeWork)
    .addStringNoLocale(SCHEMA.identifier, contribution.id)
    .addStringNoLocale(SCHEMA.name, contribution.title)
    .addStringNoLocale(SCHEMA.description, contribution.description)
    .addUrl(SCHEMA.author, contribution.contributorWebId)
    .addUrl(SCHEMA.about, contribution.projectUri)
    .addStringNoLocale(SCHEMA.keywords, contribution.category)
    .addStringNoLocale(
      SCHEMA.temporalCoverage,
      buildTemporalCoverage(contribution.startedAt, contribution.endedAt)
    )
    .addStringNoLocale(SCHEMA.creativeWorkStatus, contribution.status)
    .addDatetime(SCHEMA.dateCreated, new Date(contribution.createdAt))
    .addDatetime(SCHEMA.dateModified, new Date(contribution.updatedAt))
    .addStringNoLocale(SCHEMA.schemaVersion, contribution.schemaVersion)
    .addUrl(SCHEMA.audience, audienceUrl)

  if (contribution.outputSummary) {
    builder = builder.addStringNoLocale(SCHEMA.abstract, contribution.outputSummary)
  }

  if (contribution.taskUri) {
    builder = builder.addUrl(SCHEMA.isBasedOn, contribution.taskUri)
  }

  for (const evUri of contribution.evidenceUris) {
    builder = builder.addUrl(SCHEMA.hasPart, evUri)
  }

  for (const attUri of contribution.attestationUris) {
    builder = builder.addUrl(SCHEMA.review, attUri)
  }

  const itThing = builder.build()

  ds = setThing(ds, audienceThing)
  ds = setThing(ds, itThing)
  return ds
}

/**
 * Pure mapper: SolidDataset -> Contribution
 */
export function datasetToContribution(
  dataset: SolidDataset,
  resourceUrl: string
): Contribution | null {
  const cleanUri = toResourceUrl(resourceUrl)
  const itThing = getThing(dataset, toThingUrl(cleanUri, 'it'))
  if (!itThing) return null

  const audienceUrl = getUrl(itThing, SCHEMA.audience)
  const audienceThing = audienceUrl ? getThing(dataset, audienceUrl) : null

  const id =
    getStringNoLocale(itThing, SCHEMA.identifier) ??
    cleanUri.split('/').pop()?.replace(/\.ttl$/, '') ??
    generateId()

  const { startedAt, endedAt } = parseTemporalCoverage(
    getStringNoLocale(itThing, SCHEMA.temporalCoverage)
  )

  const createdAt = getDatetime(itThing, SCHEMA.dateCreated)?.toISOString() ?? new Date().toISOString()
  const updatedAt = getDatetime(itThing, SCHEMA.dateModified)?.toISOString() ?? createdAt

  return {
    id,
    uri: cleanUri,
    thingUri: toThingUrl(cleanUri, 'it'),
    projectUri: getUrl(itThing, SCHEMA.about) ?? '',
    contributorWebId: getUrl(itThing, SCHEMA.author) ?? '',
    title: getStringNoLocale(itThing, SCHEMA.name) ?? 'Kontribusi Tanpa Judul',
    description: getStringNoLocale(itThing, SCHEMA.description) ?? '',
    category: parseCategory(getStringNoLocale(itThing, SCHEMA.keywords)),
    startedAt,
    endedAt,
    outputSummary: getStringNoLocale(itThing, SCHEMA.abstract) ?? undefined,
    evidenceUris: getUrlAll(itThing, SCHEMA.hasPart),
    attestationUris: getUrlAll(itThing, SCHEMA.review),
    taskUri: getUrl(itThing, SCHEMA.isBasedOn) ?? undefined,
    status: parseStatus(getStringNoLocale(itThing, SCHEMA.creativeWorkStatus)),
    visibility: parseVisibility(
      audienceThing ? getStringNoLocale(audienceThing, SCHEMA.audienceType) : null
    ),
    createdAt,
    updatedAt,
    schemaVersion: getStringNoLocale(itThing, SCHEMA.schemaVersion) ?? SCHEMA_VERSION,
  }
}

export async function getContribution(
  resourceOrThingUrl: string,
  customFetch: typeof fetch = fetch
): Promise<Contribution | null> {
  const cleanUri = toResourceUrl(resourceOrThingUrl)
  const ds = await getSolidDataset(cleanUri, { fetch: customFetch })
  return datasetToContribution(ds, cleanUri)
}

export async function listContributions(
  session: Session,
  podUrl: string,
  onUnreadable?: (url: string) => void
): Promise<Contribution[]> {
  const containerUrl = getSubContainerUrl(podUrl, 'contributions')
  const containerDataset = await getSolidDataset(containerUrl, { fetch: session.fetch })
  const resourceUrls = getContainedResourceUrlAll(containerDataset).filter((u) =>
    u.endsWith('.ttl')
  )

  const results = await Promise.allSettled(
    resourceUrls.map((url) => getContribution(url, session.fetch))
  )

  if (onUnreadable) {
    results.forEach((result, index) => {
      if (result.status === 'rejected' || !result.value) onUnreadable(resourceUrls[index])
    })
  }

  const items: Contribution[] = []
  for (const res of results) {
    if (res.status === 'fulfilled' && res.value) {
      items.push(res.value)
    }
  }

  return items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export async function createContribution(
  session: Session,
  podUrl: string,
  rawInput: ContributionInput,
  options?: { taskUri?: string }
): Promise<Contribution> {
  const input = contributionInputSchema.parse(rawInput)
  const webId = session.info.webId
  if (!webId) throw new Error('Sesi Solid tidak aktif.')

  const id = generateId()
  const uri = `${getSubContainerUrl(podUrl, 'contributions')}${id}.ttl`
  const now = new Date().toISOString()

  const contribution: Contribution = {
    id,
    uri,
    thingUri: toThingUrl(uri, 'it'),
    projectUri: input.projectUri,
    contributorWebId: webId,
    title: input.title,
    description: input.description,
    category: input.category,
    startedAt: input.startedAt,
    endedAt: input.endedAt,
    outputSummary: input.outputSummary,
    evidenceUris: [],
    attestationUris: [],
    taskUri: options?.taskUri,
    status: input.status,
    visibility: input.visibility,
    createdAt: now,
    updatedAt: now,
    schemaVersion: SCHEMA_VERSION,
  }

  const dataset = contributionToDataset(contribution)
  await saveSolidDatasetAt(uri, dataset, { fetch: session.fetch })

  if (contribution.visibility === 'public') {
    await setResourcePublicRead(session, uri, true).catch(() => {})
    if (contribution.projectUri) {
      await setResourcePublicRead(session, contribution.projectUri, true).catch(() => {})
    }
  }

  return contribution
}

export async function updateContribution(
  session: Session,
  existing: Contribution,
  rawInput: ContributionInput
): Promise<Contribution> {
  const input = contributionInputSchema.parse(rawInput)
  const updated: Contribution = {
    ...existing,
    projectUri: input.projectUri,
    title: input.title,
    description: input.description,
    category: input.category,
    startedAt: input.startedAt,
    endedAt: input.endedAt,
    outputSummary: input.outputSummary,
    status: input.status,
    visibility: input.visibility,
    updatedAt: new Date().toISOString(),
  }

  await saveOrUpdateDatasetAt(
    updated.uri,
    (base) => contributionToDataset(updated, base),
    session.fetch
  )

  if (existing.visibility !== updated.visibility) {
    await setResourcePublicRead(session, updated.uri, updated.visibility === 'public').catch(
      () => {}
    )
  }

  return updated
}

export async function linkEvidenceToContribution(
  session: Session,
  contribution: Contribution,
  evidenceThingUri: string
): Promise<Contribution> {
  if (contribution.evidenceUris.includes(evidenceThingUri)) return contribution
  const updated: Contribution = {
    ...contribution,
    evidenceUris: [...contribution.evidenceUris, evidenceThingUri],
    updatedAt: new Date().toISOString(),
  }
  await saveOrUpdateDatasetAt(
    updated.uri,
    (base) => contributionToDataset(updated, base),
    session.fetch
  )
  return updated
}

export async function unlinkEvidenceFromContribution(
  session: Session,
  contribution: Contribution,
  evidenceThingUri: string
): Promise<Contribution> {
  const updated: Contribution = {
    ...contribution,
    evidenceUris: contribution.evidenceUris.filter((u) => u !== evidenceThingUri),
    updatedAt: new Date().toISOString(),
  }
  await saveOrUpdateDatasetAt(
    updated.uri,
    (base) => contributionToDataset(updated, base),
    session.fetch
  )
  return updated
}

export async function linkAttestationToContribution(
  session: Session,
  contribution: Contribution,
  attestationThingUri: string
): Promise<Contribution> {
  // D3: Strictly verify schema:Review type, itemReviewed match, author, and ratingValue before linking
  const validated = await validateAttestationForContribution(
    attestationThingUri,
    contribution.thingUri,
    session.fetch
  )
  const normalized = validated.thingUri
  if (contribution.attestationUris.includes(normalized)) return contribution
  const updated: Contribution = {
    ...contribution,
    attestationUris: [...contribution.attestationUris, normalized],
    // Note: intentionally do NOT bump updatedAt when only linking an attestation,
    // so contribution.updatedAt reflects material edits by the contributor!
  }
  await saveOrUpdateDatasetAt(
    updated.uri,
    (base) => contributionToDataset(updated, base),
    session.fetch
  )
  return updated
}

export async function setContributionVisibility(
  session: Session,
  contribution: Contribution,
  visibility: Visibility
): Promise<Contribution> {
  const isPublic = visibility === 'public' || visibility === 'shared'
  await setResourcePublicRead(session, contribution.uri, isPublic)
  if (isPublic && contribution.projectUri) {
    await setResourcePublicRead(session, contribution.projectUri, true).catch(() => {})
  }

  const updated: Contribution = {
    ...contribution,
    visibility,
    updatedAt: new Date().toISOString(),
  }
  await saveOrUpdateDatasetAt(
    updated.uri,
    (base) => contributionToDataset(updated, base),
    session.fetch
  )
  return updated
}

export async function deleteContribution(
  session: Session,
  contribution: Contribution
): Promise<void> {
  await deleteSolidDataset(contribution.uri, { fetch: session.fetch })
}
