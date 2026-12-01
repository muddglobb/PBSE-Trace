/**
 * Solid Pod Service for Cross-Pod Peer Attestation (Option B: Attester-Owned Review)
 *
 * Storage path: <attesterPod>/trace/attestations/<uuid>.ttl
 * Schema.org graph per resource:
 *   #it     a schema:Review (identifier, itemReviewed, author, reviewAspect,
 *                            reviewBody, reviewRating -> #rating, dateCreated, schemaVersion)
 *   #rating a schema:Rating (ratingValue, alternateName, ratingExplanation)
 *
 * Hardening (D3):
 *   - Strict validation before linking (verify schema:Review, matching itemReviewed, valid author & ratingValue)
 *   - Idempotent submission (retrying a review for the same contribution updates instead of duplicating)
 *   - Private by default (public read requires explicit reviewer opt-in)
 *   - Complete revocation (revokes contribution, evidence, and project if collaborator is not a project member)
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
  setResourceAgentRead,
  setResourcePublicRead,
} from '@/lib/solid'
import { generateId, toResourceUrl, toThingUrl } from '@/lib/utils'
import {
  ATTESTATION_RESPONSES,
  attestationInputSchema,
  webIdSchema,
  type AttestationInput,
} from '@/lib/validation'
import type { Attestation, AttestationResponse, Contribution, Evidence } from '@/types'

const RESPONSE_LABELS: Record<AttestationResponse, string> = {
  confirmed: 'Peer-confirmed',
  'partially-confirmed': 'Partially confirmed',
  disputed: 'Disputed',
}

function parseStrictResponse(val: string | null): AttestationResponse | null {
  if (val && (ATTESTATION_RESPONSES as readonly string[]).includes(val)) {
    return val as AttestationResponse
  }
  return null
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

  const types = getUrlAll(itThing, RDF.type)
  if (types.length > 0 && !types.includes(SCHEMA.Review)) {
    return null
  }

  const ratingUrl = getUrl(itThing, SCHEMA.reviewRating)
  const ratingThing = ratingUrl ? getThing(dataset, ratingUrl) : null
  const parsedResponse = parseStrictResponse(
    ratingThing ? getStringNoLocale(ratingThing, SCHEMA.ratingValue) : null
  )
  if (!parsedResponse) return null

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
    response: parsedResponse,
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
 * Strictly validates a remote schema:Review resource before linking it to a contribution:
 *  1. Resource exists and is readable.
 *  2. rdf:type is https://schema.org/Review with valid ratingValue.
 *  3. schema:itemReviewed matches the target Contribution URI.
 *  4. schema:author is a valid WebID URL.
 */
export async function validateAttestationForContribution(
  attestationUri: string,
  expectedContributionThingUri: string,
  customFetch: typeof fetch = fetch
): Promise<Attestation> {
  const cleanUri = toResourceUrl(attestationUri.trim())
  const ds = await getSolidDataset(cleanUri, { fetch: customFetch })
  const attestation = datasetToAttestation(ds, cleanUri)

  if (!attestation) {
    throw new Error(
      'Resource pada URI tersebut bukan schema:Review TRACE yang valid atau nilai responsnya tidak dikenali.'
    )
  }

  if (!attestation.attesterWebId || !webIdSchema.safeParse(attestation.attesterWebId).success) {
    throw new Error('Identitas peninjau (schema:author) pada review tidak valid.')
  }

  const reviewedNormalized = toThingUrl(attestation.contributionUri, 'it')
  const expectedNormalized = toThingUrl(expectedContributionThingUri, 'it')
  if (!attestation.contributionUri || reviewedNormalized !== expectedNormalized) {
    throw new Error(
      'Review ini dibuat untuk kontribusi lain (schema:itemReviewed tidak cocok) sehingga tidak dapat ditautkan.'
    )
  }

  return attestation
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
): Promise<{ reviewLink: string; collaboratorWebId: string; aclWarnings: string[] }> {
  const collaboratorWebId = webIdSchema.parse(rawCollaboratorWebId)
  const aclWarnings: string[] = []

  await setResourceAgentRead(session, contribution.uri, collaboratorWebId, true)

  if (contribution.projectUri) {
    await setResourceAgentRead(session, contribution.projectUri, collaboratorWebId, true).catch(
      () => {
        aclWarnings.push('Gagal mengatur izin baca pada konteks proyek.')
      }
    )
  }

  for (const ev of selectedEvidences) {
    await setResourceAgentRead(session, ev.uri, collaboratorWebId, true).catch(() => {
      aclWarnings.push(`Gagal mengatur izin baca untuk metadata bukti "${ev.name}".`)
    })
    if (ev.kind === 'file' && ev.resourceUri) {
      await setResourceAgentRead(session, ev.resourceUri, collaboratorWebId, true).catch(() => {
        aclWarnings.push(`Gagal mengatur izin baca untuk file bukti "${ev.name}".`)
      })
    }
  }

  const reviewLink = `${window.location.origin}/attest?uri=${encodeURIComponent(contribution.uri)}`
  return { reviewLink, collaboratorWebId, aclWarnings }
}

/**
 * Revokes a collaborator WebID's read access from a contribution, its evidence,
 * and optionally its parent project (unless the collaborator is an active project member).
 */
export async function revokeCollaboratorAttestationAccess(
  session: Session,
  collaboratorWebId: string,
  contribution: Contribution,
  evidences: Evidence[],
  options?: { keepProjectRead?: boolean }
): Promise<{ aclWarnings: string[] }> {
  const aclWarnings: string[] = []

  await setResourceAgentRead(session, contribution.uri, collaboratorWebId, false)

  for (const ev of evidences) {
    await setResourceAgentRead(session, ev.uri, collaboratorWebId, false).catch(() => {
      aclWarnings.push(`Gagal mencabut akses metadata bukti "${ev.name}".`)
    })
    if (ev.kind === 'file' && ev.resourceUri) {
      await setResourceAgentRead(session, ev.resourceUri, collaboratorWebId, false).catch(() => {
        aclWarnings.push(`Gagal mencabut akses file bukti "${ev.name}".`)
      })
    }
  }

  if (!options?.keepProjectRead && contribution.projectUri) {
    await setResourceAgentRead(session, contribution.projectUri, collaboratorWebId, false).catch(
      () => {
        aclWarnings.push('Gagal mencabut akses konteks proyek.')
      }
    )
  }

  return { aclWarnings }
}

/**
 * Writes (or idempotently updates) a schema:Review attestation into the ATTESTER's
 * own Solid Pod and grants read access to the contributor (private by default unless
 * `allowPublicRead` is explicitly enabled by the reviewer).
 */
export async function createAttestation(
  session: Session,
  attesterPodUrl: string,
  rawInput: AttestationInput,
  contributorWebId: string,
  allowPublicRead = false
): Promise<Attestation> {
  const input = attestationInputSchema.parse(rawInput)
  const attesterWebId = session.info.webId
  if (!attesterWebId) throw new Error('Sesi Solid kolaborator tidak aktif.')

  const targetContributionThingUri = toThingUrl(input.contributionUri, 'it')
  const now = new Date().toISOString()

  // Idempotency: check if this reviewer already created a review for this exact contribution
  const existingMine = await listMyWrittenAttestations(session, attesterPodUrl).catch(() => [])
  const previous = existingMine.find(
    (att) => toThingUrl(att.contributionUri, 'it') === targetContributionThingUri
  )

  const id = previous?.id ?? generateId()
  const uri = previous?.uri ?? `${getSubContainerUrl(attesterPodUrl, 'attestations')}${id}.ttl`

  const attestation: Attestation = {
    id,
    uri,
    thingUri: toThingUrl(uri, 'it'),
    contributionUri: targetContributionThingUri,
    attesterWebId,
    response: input.response,
    scopeDescription: input.scopeDescription,
    comment: input.comment,
    createdAt: now,
    schemaVersion: SCHEMA_VERSION,
  }

  if (previous) {
    await saveOrUpdateDatasetAt(
      uri,
      (base) => attestationToDataset(attestation, base),
      session.fetch
    )
  } else {
    await saveSolidDatasetAt(uri, attestationToDataset(attestation), { fetch: session.fetch })
  }

  if (contributorWebId && contributorWebId !== attesterWebId) {
    await setResourceAgentRead(session, uri, contributorWebId, true)
  }

  await setResourcePublicRead(session, uri, allowPublicRead).catch(() => {})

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
