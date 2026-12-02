/**
 * Solid Pod Service for Evidence resources
 *
 * Storage paths:
 *   Metadata: <podRoot>/trace/evidence/<uuid>.ttl
 *   Binary:   <podRoot>/trace/evidence/files/<uuid>-<filename>
 *
 * Schema.org types:
 *   - Uploaded file  -> schema:MediaObject    (contentUrl, encodingFormat, uploadDate, isPartOf)
 *   - External link  -> schema:DigitalDocument (url, dateCreated, isPartOf)
 */

import type { Session } from '@inrupt/solid-client-authn-browser'
import {
  buildThing,
  createSolidDataset,
  createThing,
  deleteFile,
  deleteSolidDataset,
  getContainedResourceUrlAll,
  getDatetime,
  getFile,
  getSolidDataset,
  getStringNoLocale,
  getThing,
  getUrl,
  getUrlAll,
  overwriteFile,
  saveSolidDatasetAt,
  setThing,
  type SolidDataset,
} from '@inrupt/solid-client'
import { RDF, SCHEMA } from '@/lib/vocab'
import {
  getSubContainerUrl,
  saveOrUpdateDatasetAt,
  setResourcePublicRead,
} from '@/lib/solid'
import {
  formatFileSize,
  generateId,
  isSafeHttpUrl,
  sanitizeFileName,
  toResourceUrl,
  toThingUrl,
} from '@/lib/utils'
import {
  externalEvidenceInputSchema,
  fileEvidenceMetaSchema,
  validateEvidenceFile,
  type ExternalEvidenceInput,
} from '@/lib/validation'
import {
  linkEvidenceToContribution,
  unlinkEvidenceFromContribution,
} from '@/services/contributionService'
import type { Contribution, Evidence, Visibility } from '@/types'

function parseVisibility(val: string | null): Visibility {
  if (val === 'private' || val === 'collaborator' || val === 'shared' || val === 'public') {
    return val
  }
  return 'private'
}

/**
 * Computes a lowercase hex SHA-256 digest of a binary file/buffer (D5: schema:sha256).
 */
export async function computeSha256Hex(data: ArrayBuffer | Uint8Array): Promise<string | undefined> {
  try {
    if (typeof crypto === 'undefined' || !crypto.subtle) return undefined
    const view = data instanceof Uint8Array ? data : new Uint8Array(data)
    const bufferCopy = new ArrayBuffer(view.byteLength)
    new Uint8Array(bufferCopy).set(view)
    const digest = await crypto.subtle.digest('SHA-256', bufferCopy)
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
  } catch {
    return undefined
  }
}

/**
 * Pure mapper: Evidence -> SolidDataset (100% https://schema.org/)
 */
export function evidenceToDataset(
  evidence: Evidence,
  baseDataset?: SolidDataset
): SolidDataset {
  let ds = baseDataset ?? createSolidDataset()

  const itUrl = toThingUrl(evidence.uri, 'it')
  const audienceUrl = toThingUrl(evidence.uri, 'audience')

  const audienceThing = buildThing(createThing({ url: audienceUrl }))
    .addUrl(RDF.type, SCHEMA.Audience)
    .addStringNoLocale(SCHEMA.audienceType, evidence.visibility)
    .build()

  const rdfType = evidence.kind === 'file' ? SCHEMA.MediaObject : SCHEMA.DigitalDocument

  let builder = buildThing(createThing({ url: itUrl }))
    .addUrl(RDF.type, rdfType)
    .addStringNoLocale(SCHEMA.identifier, evidence.id)
    .addStringNoLocale(SCHEMA.name, evidence.name)
    .addStringNoLocale(SCHEMA.description, evidence.description)
    .addUrl(SCHEMA.isPartOf, evidence.contributionUri)
    .addDatetime(SCHEMA.dateCreated, new Date(evidence.uploadedAt))
    .addUrl(SCHEMA.audience, audienceUrl)

  if (evidence.kind === 'file') {
    builder = builder.addDatetime(SCHEMA.uploadDate, new Date(evidence.uploadedAt))
    if (evidence.resourceUri) {
      builder = builder.addUrl(SCHEMA.contentUrl, evidence.resourceUri)
    }
    if (evidence.mediaType) {
      builder = builder.addStringNoLocale(SCHEMA.encodingFormat, evidence.mediaType)
    }
    if (evidence.contentSize) {
      builder = builder.addStringNoLocale(SCHEMA.contentSize, evidence.contentSize)
    }
    if (evidence.sha256) {
      builder = builder.addStringNoLocale(SCHEMA.sha256, evidence.sha256)
    }
  } else if (evidence.externalUrl) {
    builder = builder.addUrl(SCHEMA.url, evidence.externalUrl)
  }

  ds = setThing(ds, audienceThing)
  ds = setThing(ds, builder.build())
  return ds
}

/**
 * Pure mapper: SolidDataset -> Evidence
 */
export function datasetToEvidence(
  dataset: SolidDataset,
  resourceUrl: string
): Evidence | null {
  const cleanUri = toResourceUrl(resourceUrl)
  const itThing = getThing(dataset, toThingUrl(cleanUri, 'it'))
  if (!itThing) return null

  const types = getUrlAll(itThing, RDF.type)
  const contentUrl = getUrl(itThing, SCHEMA.contentUrl)
  const rawExternalUrl = getUrl(itThing, SCHEMA.url)
  const externalUrl = rawExternalUrl && isSafeHttpUrl(rawExternalUrl) ? rawExternalUrl : null
  const isMedia = types.includes(SCHEMA.MediaObject) || Boolean(contentUrl)

  const audienceUrl = getUrl(itThing, SCHEMA.audience)
  const audienceThing = audienceUrl ? getThing(dataset, audienceUrl) : null

  const id =
    getStringNoLocale(itThing, SCHEMA.identifier) ??
    cleanUri.split('/').pop()?.replace(/\.ttl$/, '') ??
    generateId()

  const uploadedAt =
    getDatetime(itThing, SCHEMA.uploadDate)?.toISOString() ??
    getDatetime(itThing, SCHEMA.dateCreated)?.toISOString() ??
    new Date().toISOString()

  return {
    id,
    uri: cleanUri,
    thingUri: toThingUrl(cleanUri, 'it'),
    kind: isMedia ? 'file' : 'link',
    contributionUri: getUrl(itThing, SCHEMA.isPartOf) ?? '',
    resourceUri: contentUrl ?? undefined,
    externalUrl: externalUrl ?? undefined,
    name: getStringNoLocale(itThing, SCHEMA.name) ?? 'Bukti',
    mediaType: getStringNoLocale(itThing, SCHEMA.encodingFormat) ?? undefined,
    contentSize: getStringNoLocale(itThing, SCHEMA.contentSize) ?? undefined,
    sha256: getStringNoLocale(itThing, SCHEMA.sha256) ?? undefined,
    description: getStringNoLocale(itThing, SCHEMA.description) ?? '',
    uploadedAt,
    visibility: parseVisibility(
      audienceThing ? getStringNoLocale(audienceThing, SCHEMA.audienceType) : null
    ),
  }
}

export async function getEvidence(
  resourceOrThingUrl: string,
  customFetch: typeof fetch = fetch
): Promise<Evidence | null> {
  const cleanUri = toResourceUrl(resourceOrThingUrl)
  const ds = await getSolidDataset(cleanUri, { fetch: customFetch })
  return datasetToEvidence(ds, cleanUri)
}

export async function listEvidencesByUris(
  evidenceUris: string[],
  customFetch: typeof fetch = fetch
): Promise<Evidence[]> {
  if (evidenceUris.length === 0) return []
  const results = await Promise.allSettled(
    evidenceUris.map((uri) => getEvidence(uri, customFetch))
  )
  const items: Evidence[] = []
  for (const res of results) {
    if (res.status === 'fulfilled' && res.value) {
      items.push(res.value)
    }
  }
  return items
}

export async function listAllPodEvidences(
  session: Session,
  podUrl: string,
  onUnreadable?: (url: string) => void
): Promise<Evidence[]> {
  const containerUrl = getSubContainerUrl(podUrl, 'evidence')
  const containerDataset = await getSolidDataset(containerUrl, { fetch: session.fetch })
  const resourceUrls = getContainedResourceUrlAll(containerDataset).filter((u) =>
    u.endsWith('.ttl')
  )

  const results = await Promise.allSettled(
    resourceUrls.map((url) => getEvidence(url, session.fetch))
  )
  if (onUnreadable) {
    results.forEach((result, index) => {
      if (result.status === 'rejected' || !result.value) onUnreadable(resourceUrls[index])
    })
  }

  return results
    .filter((r): r is PromiseFulfilledResult<Evidence | null> => r.status === 'fulfilled')
    .map((r) => r.value)
    .filter((v): v is Evidence => v !== null)
}

export async function addExternalEvidence(
  session: Session,
  podUrl: string,
  contribution: Contribution,
  rawInput: ExternalEvidenceInput
): Promise<{ evidence: Evidence; contribution: Contribution }> {
  const input = externalEvidenceInputSchema.parse(rawInput)
  const id = generateId()
  const uri = `${getSubContainerUrl(podUrl, 'evidence')}${id}.ttl`
  const now = new Date().toISOString()

  const evidence: Evidence = {
    id,
    uri,
    thingUri: toThingUrl(uri, 'it'),
    kind: 'link',
    contributionUri: contribution.thingUri,
    externalUrl: input.externalUrl,
    name: input.name,
    description: input.description,
    uploadedAt: now,
    visibility: input.visibility,
  }

  await saveSolidDatasetAt(uri, evidenceToDataset(evidence), { fetch: session.fetch })

  if (evidence.visibility === 'public' || evidence.visibility === 'shared') {
    await setResourcePublicRead(session, uri, true).catch(() => {})
  }

  const updatedContribution = await linkEvidenceToContribution(
    session,
    contribution,
    evidence.thingUri
  )
  return { evidence, contribution: updatedContribution }
}

export async function uploadFileEvidence(
  session: Session,
  podUrl: string,
  contribution: Contribution,
  file: File,
  description: string,
  visibility: Visibility = 'private'
): Promise<{ evidence: Evidence; contribution: Contribution }> {
  const fileErr = validateEvidenceFile(file)
  if (fileErr) throw new Error(fileErr)

  const parsedMeta = fileEvidenceMetaSchema.parse({ description, visibility })
  const id = generateId()
  const safeName = sanitizeFileName(file.name)
  const binaryUrl = `${getSubContainerUrl(podUrl, 'evidence/files')}${id}-${safeName}`
  const metaUri = `${getSubContainerUrl(podUrl, 'evidence')}${id}.ttl`
  const now = new Date().toISOString()

  const buffer = await file.arrayBuffer()
  const sha256 = await computeSha256Hex(buffer)
  const contentSize = formatFileSize(file.size)

  await overwriteFile(binaryUrl, file, {
    contentType: file.type || 'application/octet-stream',
    fetch: session.fetch,
  })

  const evidence: Evidence = {
    id,
    uri: metaUri,
    thingUri: toThingUrl(metaUri, 'it'),
    kind: 'file',
    contributionUri: contribution.thingUri,
    resourceUri: binaryUrl,
    name: file.name,
    mediaType: file.type || 'application/octet-stream',
    contentSize,
    sha256,
    description: parsedMeta.description,
    uploadedAt: now,
    visibility: parsedMeta.visibility,
  }

  await saveSolidDatasetAt(metaUri, evidenceToDataset(evidence), { fetch: session.fetch })

  if (evidence.visibility === 'public' || evidence.visibility === 'shared') {
    await setResourcePublicRead(session, metaUri, true).catch(() => {})
    await setResourcePublicRead(session, binaryUrl, true).catch(() => {})
  }

  const updatedContribution = await linkEvidenceToContribution(
    session,
    contribution,
    evidence.thingUri
  )
  return { evidence, contribution: updatedContribution }
}

export async function setEvidencePublicRead(
  session: Session,
  evidence: Evidence,
  isPublic: boolean
): Promise<Evidence> {
  await setResourcePublicRead(session, evidence.uri, isPublic)
  if (evidence.kind === 'file' && evidence.resourceUri) {
    await setResourcePublicRead(session, evidence.resourceUri, isPublic)
  }
  const updated: Evidence = {
    ...evidence,
    visibility: isPublic ? 'public' : 'private',
  }
  await saveOrUpdateDatasetAt(
    updated.uri,
    (base) => evidenceToDataset(updated, base),
    session.fetch
  )
  return updated
}

export async function deleteEvidence(
  session: Session,
  contribution: Contribution,
  evidence: Evidence
): Promise<Contribution> {
  if (evidence.kind === 'file' && evidence.resourceUri) {
    await deleteFile(evidence.resourceUri, { fetch: session.fetch }).catch(() => {})
  }
  await deleteSolidDataset(evidence.uri, { fetch: session.fetch }).catch(() => {})
  return unlinkEvidenceFromContribution(session, contribution, evidence.thingUri)
}

/**
 * Fetches a protected binary evidence file using the active Solid session
 * and returns a temporary browser Object URL for preview/download.
 */
export async function fetchEvidenceBlobUrl(
  fileUrl: string,
  customFetch: typeof fetch = fetch
): Promise<string> {
  const blob = await getFile(fileUrl, { fetch: customFetch })
  return URL.createObjectURL(blob)
}
