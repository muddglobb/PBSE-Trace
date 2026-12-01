/**
 * Solid Pod Service for Cross-Pod Peer Attestation (Option B: Attester-Owned Review)
 *
 * Storage path: <attesterPod>/trace/attestations/<uuid>.ttl
 * Schema.org graph per resource:
 *   #it     a schema:Review (identifier, itemReviewed, author, reviewAspect,
 *                            reviewBody, reviewRating -> #rating, dateCreated, schemaVersion)
 *   #rating a schema:Rating (ratingValue, alternateName, ratingExplanation)
 *
 * Each party writes ONLY to their own Solid Pod:
 *   1. Contributor grants read-only access to collaborator WebID on 1 contribution + selected evidence.
 *   2. Collaborator signs in with their own Pod, reviews, and writes schema:Review to THEIR Pod.
 *   3. Collaborator grants read access to contributor WebID (and optionally public).
 *   4. Contributor links the review URI into their contribution's schema:review predicate.
 */

import type { Session } from '@inrupt/solid-client-authn-browser'
import {
  buildThing,
  createSolidDataset,
  createThing,
  getContainedResourceUrlAll,
  getDatetime,
  getSolidDataset,
  getStringNoLocale,
  getThing,
  getUrl,
  saveSolidDatasetAt,
  setThing,
  type SolidDataset,
} from '@inrupt/solid-client'
import { RDF, SCHEMA, SCHEMA_VERSION } from '@/lib/vocab'
import {
  fetchWebIdProfile,
  getSubContainerUrl,
  setResourceAgentRead,
  setResourcePublicRead,
} from '@/lib/solid'
import { generateId, toResourceUrl, toThingUrl } from '@/lib/utils'
import { attestationInputSchema, webIdSchema, type AttestationInput } from '@/lib/validation'
import type { Attestation, AttestationResponse, Contribution, Evidence } from '@/types'

const RESPONSE_LABELS: Record<AttestationResponse, string> = {
  confirmed: 'Peer-confirmed',
  'partially-confirmed': 'Partially confirmed',
  disputed: 'Disputed',
}

function parseResponse(val: string | null): AttestationResponse {
  if (val === 'confirmed' || val === 'partially-confirmed' || val === 'disputed') {
    return val
  }
  return 'partially-confirmed'
}

/**
 * Pure mapper: Attestation -> SolidDataset (100% https://schema.org/)
 */
export function attestationToDataset(
  attestation: Attestation,
  baseDataset?: SolidDataset
): SolidDataset {
  let ds = baseDataset ?? createSolidDataset()

  const itUrl = toThingUrl(attestation.uri, 'it')
  const ratingUrl = toThingUrl(attestation.uri, 'rating')

  const ratingThing = buildThing(createThing({ url: ratingUrl }))
    .addUrl(RDF.type, SCHEMA.Rating)
    .addStringNoLocale(SCHEMA.ratingValue, attestation.response)
    .addStringNoLocale(SCHEMA.alternateName, RESPONSE_LABELS[attestation.response])
    .addStringNoLocale(SCHEMA.ratingExplanation, attestation.scopeDescription)
    .build()

  let reviewBuilder = buildThing(createThing({ url: itUrl }))
    .addUrl(RDF.type, SCHEMA.Review)
    .addStringNoLocale(SCHEMA.identifier, attestation.id)
    .addUrl(SCHEMA.itemReviewed, attestation.contributionUri)
    .addUrl(SCHEMA.author, attestation.attesterWebId)
    .addStringNoLocale(SCHEMA.reviewAspect, attestation.scopeDescription)
    .addUrl(SCHEMA.reviewRating, ratingUrl)
    .addDatetime(SCHEMA.dateCreated, new Date(attestation.createdAt))
    .addStringNoLocale(SCHEMA.schemaVersion, attestation.schemaVersion)

  if (attestation.comment) {
    reviewBuilder = reviewBuilder.addStringNoLocale(SCHEMA.reviewBody, attestation.comment)
  }

  ds = setThing(ds, ratingThing)
  ds = setThing(ds, reviewBuilder.build())
  return ds
}

/**
 * Pure mapper: SolidDataset -> Attestation
 */
export function datasetToAttestation(
  dataset: SolidDataset,
  resourceUrl: string
): Attestation | null {
  const cleanUri = toResourceUrl(resourceUrl)
  const itThing = getThing(dataset, toThingUrl(cleanUri, 'it'))
  if (!itThing) return null

  const ratingUrl = getUrl(itThing, SCHEMA.reviewRating)
  const ratingThing = ratingUrl ? getThing(dataset, ratingUrl) : null

  const id =
    getStringNoLocale(itThing, SCHEMA.identifier) ??
    cleanUri.split('/').pop()?.replace(/\.ttl$/, '') ??
    generateId()

  const createdAt =
    getDatetime(itThing, SCHEMA.dateCreated)?.toISOString() ?? new Date().toISOString()

  return {
    id,
    uri: cleanUri,
    thingUri: toThingUrl(cleanUri, 'it'),
    contributionUri: getUrl(itThing, SCHEMA.itemReviewed) ?? '',
    attesterWebId: getUrl(itThing, SCHEMA.author) ?? '',
    response: parseResponse(ratingThing ? getStringNoLocale(ratingThing, SCHEMA.ratingValue) : null),
    scopeDescription:
      getStringNoLocale(itThing, SCHEMA.reviewAspect) ??
      (ratingThing ? getStringNoLocale(ratingThing, SCHEMA.ratingExplanation) : null) ??
      '',
    comment: getStringNoLocale(itThing, SCHEMA.reviewBody) ?? undefined,
    createdAt,
    schemaVersion: getStringNoLocale(itThing, SCHEMA.schemaVersion) ?? SCHEMA_VERSION,
  }
}

/**
 * Grants scoped read-only access to a collaborator WebID for a single contribution,
 * its parent project context, and explicitly selected evidence resources.
 */
export async function grantCollaboratorAttestationAccess(
  session: Session,
  rawCollaboratorWebId: string,
  contribution: Contribution,
  selectedEvidences: Evidence[]
): Promise<{ reviewLink: string; collaboratorWebId: string }> {
  const collaboratorWebId = webIdSchema.parse(rawCollaboratorWebId)

  await setResourceAgentRead(session, contribution.uri, collaboratorWebId, true)

  if (contribution.projectUri) {
    await setResourceAgentRead(session, contribution.projectUri, collaboratorWebId, true).catch(
      () => {}
    )
  }

  for (const ev of selectedEvidences) {
    await setResourceAgentRead(session, ev.uri, collaboratorWebId, true).catch(() => {})
    if (ev.kind === 'file' && ev.resourceUri) {
      await setResourceAgentRead(session, ev.resourceUri, collaboratorWebId, true).catch(() => {})
    }
  }

  const reviewLink = `${window.location.origin}/attest?uri=${encodeURIComponent(contribution.uri)}`
  return { reviewLink, collaboratorWebId }
}

/**
 * Revokes a collaborator WebID's read access from a contribution and its evidence.
 */
export async function revokeCollaboratorAttestationAccess(
  session: Session,
  collaboratorWebId: string,
  contribution: Contribution,
  evidences: Evidence[]
): Promise<void> {
  await setResourceAgentRead(session, contribution.uri, collaboratorWebId, false)

  for (const ev of evidences) {
    await setResourceAgentRead(session, ev.uri, collaboratorWebId, false).catch(() => {})
    if (ev.kind === 'file' && ev.resourceUri) {
      await setResourceAgentRead(session, ev.resourceUri, collaboratorWebId, false).catch(() => {})
    }
  }
}

/**
 * Writes a schema:Review attestation into the ATTESTER's own Solid Pod
 * and grants read access to the contributor (and optionally public read for portfolios).
 */
export async function createAttestation(
  session: Session,
  attesterPodUrl: string,
  rawInput: AttestationInput,
  contributorWebId: string,
  allowPublicRead: boolean
): Promise<Attestation> {
  const input = attestationInputSchema.parse(rawInput)
  const attesterWebId = session.info.webId
  if (!attesterWebId) throw new Error('Sesi Solid kolaborator tidak aktif.')

  const id = generateId()
  const uri = `${getSubContainerUrl(attesterPodUrl, 'attestations')}${id}.ttl`
  const now = new Date().toISOString()

  const attestation: Attestation = {
    id,
    uri,
    thingUri: toThingUrl(uri, 'it'),
    contributionUri: toThingUrl(input.contributionUri, 'it'),
    attesterWebId,
    response: input.response,
    scopeDescription: input.scopeDescription,
    comment: input.comment,
    createdAt: now,
    schemaVersion: SCHEMA_VERSION,
  }

  await saveSolidDatasetAt(uri, attestationToDataset(attestation), { fetch: session.fetch })

  if (contributorWebId && contributorWebId !== attesterWebId) {
    await setResourceAgentRead(session, uri, contributorWebId, true).catch(() => {})
  }

  if (allowPublicRead) {
    await setResourcePublicRead(session, uri, true).catch(() => {})
  }

  return attestation
}

export async function fetchAttestation(
  resourceOrThingUrl: string,
  customFetch: typeof fetch = fetch
): Promise<Attestation | null> {
  const cleanUri = toResourceUrl(resourceOrThingUrl)
  const ds = await getSolidDataset(cleanUri, { fetch: customFetch })
  const att = datasetToAttestation(ds, cleanUri)
  if (!att) return null

  if (att.attesterWebId) {
    const profile = await fetchWebIdProfile(att.attesterWebId, customFetch).catch(() => null)
    if (profile?.name) {
      att.attesterName = profile.name
    }
  }
  return att
}

export async function listAttestationsByUris(
  attestationUris: string[],
  customFetch: typeof fetch = fetch
): Promise<Attestation[]> {
  if (attestationUris.length === 0) return []
  const results = await Promise.allSettled(
    attestationUris.map((uri) => fetchAttestation(uri, customFetch))
  )
  return results
    .filter((r): r is PromiseFulfilledResult<Attestation | null> => r.status === 'fulfilled')
    .map((r) => r.value)
    .filter((v): v is Attestation => v !== null)
}

export async function listMyWrittenAttestations(
  session: Session,
  podUrl: string
): Promise<Attestation[]> {
  const containerUrl = getSubContainerUrl(podUrl, 'attestations')
  const containerDataset = await getSolidDataset(containerUrl, { fetch: session.fetch })
  const resourceUrls = getContainedResourceUrlAll(containerDataset).filter((u) =>
    u.endsWith('.ttl')
  )

  const results = await Promise.allSettled(
    resourceUrls.map((url) => fetchAttestation(url, session.fetch))
  )
  return results
    .filter((r): r is PromiseFulfilledResult<Attestation | null> => r.status === 'fulfilled')
    .map((r) => r.value)
    .filter((v): v is Attestation => v !== null)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}
