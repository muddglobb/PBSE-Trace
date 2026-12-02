/**
 * Solid Pod Core Helpers for TRACE
 *
 * Manages Pod discovery (pim:storage), WebID profile reading, container
 * initialization (404-safe), Solid Type Index interoperability, and real
 * WAC/ACP access control via @inrupt/solid-client universalAccess.
 *
 * Container layout on the user's Solid Pod:
 *   <podRoot>/trace/
 *     projects/        — 1 .ttl per schema:Project
 *     contributions/   — 1 .ttl per schema:CreativeWork
 *     evidence/        — 1 .ttl per schema:MediaObject | schema:DigitalDocument
 *       files/         — uploaded binary evidence files
 *     attestations/    — 1 .ttl per schema:Review written by this user
 *     portfolios/      — 1 .ttl per schema:Collection
 */

import type { Session } from '@inrupt/solid-client-authn-browser'
import {
  buildThing,
  createContainerAt,
  createSolidDataset,
  createThing,
  getPodUrlAll,
  getSolidDataset,
  getStringNoLocale,
  getThing,
  getThingAll,
  getUrl,
  removeThing,
  saveSolidDatasetAt,
  setThing,
  universalAccess,
  type SolidDataset,
} from '@inrupt/solid-client'
import { FOAF, RDF, SCHEMA, SOLID, VCARD } from '@/lib/vocab'
import { fallbackNameFromWebId, generateId, toResourceUrl } from '@/lib/utils'
import type { ResourceAccessSummary, SolidProfile } from '@/types'

export type TraceSubContainer =
  | 'projects'
  | 'contributions'
  | 'evidence'
  | 'evidence/files'
  | 'attestations'
  | 'portfolios'
  | 'tasks'

const TRACE_CONTAINER = 'trace/'

const TOP_LEVEL_SUB_CONTAINERS = [
  'projects',
  'contributions',
  'evidence',
  'attestations',
  'portfolios',
  'tasks',
] as const satisfies readonly TraceSubContainer[]

export function normalizeContainerUrl(url: string): string {
  return url.endsWith('/') ? url : `${url}/`
}

export function getTraceContainerUrl(podUrl: string): string {
  return `${normalizeContainerUrl(podUrl)}${TRACE_CONTAINER}`
}

export function getSubContainerUrl(podUrl: string, sub: TraceSubContainer): string {
  return `${getTraceContainerUrl(podUrl)}${sub}/`
}

/**
 * Checks whether an error thrown by @inrupt/solid-client is an HTTP 404 Not Found.
 */
export function isNotFoundError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  const e = err as { statusCode?: number; response?: { status?: number } }
  return e.statusCode === 404 || e.response?.status === 404
}

/**
 * Checks whether an error thrown by @inrupt/solid-client is HTTP 401 or 403.
 */
export function isUnauthorizedError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  const e = err as { statusCode?: number; response?: { status?: number } }
  const code = e.statusCode ?? e.response?.status
  return code === 401 || code === 403
}

/**
 * Formats a user-friendly Indonesian error message from a Solid fetch error.
 */
export function describeSolidError(err: unknown, fallback = 'Gagal menghubungi Solid Pod.'): string {
  if (isUnauthorizedError(err)) {
    return 'Akses ditolak oleh Solid Pod (401/403). Pastikan kamu memiliki izin untuk resource ini.'
  }
  if (isNotFoundError(err)) {
    return 'Resource tidak ditemukan di Solid Pod (404).'
  }
  if (err instanceof Error && err.message) {
    return err.message
  }
  return fallback
}

/**
 * Discovers the user's Solid Pod root URL(s) and display name from their WebID profile.
 */
export async function fetchWebIdProfile(
  webId: string,
  customFetch: typeof fetch = fetch
): Promise<SolidProfile> {
  const [storage, profileName] = await Promise.allSettled([
    getPodUrlAll(webId, { fetch: customFetch }),
    getSolidDataset(toResourceUrl(webId), { fetch: customFetch }).then((dataset) => {
      const profile = getThing(dataset, webId)
      if (!profile) return null
      return getStringNoLocale(profile, SCHEMA.name) ??
        getStringNoLocale(profile, FOAF.name) ??
        getStringNoLocale(profile, VCARD.fn)
    }),
  ])
  let podUrls = storage.status === 'fulfilled' ? storage.value : []
  const name = profileName.status === 'fulfilled' ? profileName.value : null

  // Fallback Pod root if WebID profile omits pim:storage
  if (podUrls.length === 0) {
    try {
      const parsed = new URL(webId)
      const profileIdx = parsed.pathname.indexOf('/profile/')
      if (profileIdx > 0) {
        podUrls = [`${parsed.origin}${parsed.pathname.slice(0, profileIdx)}/`]
      } else {
        podUrls = [`${parsed.origin}/`]
      }
    } catch {
      podUrls = []
    }
  }

  return {
    webId,
    name: name || fallbackNameFromWebId(webId),
    podUrls: podUrls.map(normalizeContainerUrl),
  }
}

/**
 * Ensures a Solid container exists. Creates it ONLY when the server returns 404.
 * Ignores 409/412 if another concurrent call created the container simultaneously.
 */
export async function ensureContainer(
  containerUrl: string,
  customFetch: typeof fetch
): Promise<void> {
  const normalized = normalizeContainerUrl(containerUrl)
  try {
    await getSolidDataset(normalized, { fetch: customFetch })
  } catch (err) {
    if (isNotFoundError(err)) {
      try {
        await createContainerAt(normalized, { fetch: customFetch })
      } catch (createErr) {
        const status =
          (createErr as { statusCode?: number; response?: { status?: number } })?.statusCode ??
          (createErr as { response?: { status?: number } })?.response?.status
        if (status === 409 || status === 412) {
          return
        }
        throw createErr
      }
      return
    }
    throw err
  }
}

/**
 * Safely creates or updates a Solid RDF resource without triggering HTTP 412
 * Precondition Failed. For existing resources, fetches the current SolidDataset
 * (preserving ETag & resource metadata), clears previous things, and applies
 * the new things so @inrupt/solid-client issues a valid PATCH/PUT update.
 */
export async function saveOrUpdateDatasetAt(
  resourceUrl: string,
  buildDataset: (baseDataset: SolidDataset) => SolidDataset,
  customFetch: typeof fetch
): Promise<SolidDataset> {
  const cleanUri = toResourceUrl(resourceUrl)
  let base: SolidDataset

  try {
    const existing = await getSolidDataset(cleanUri, { fetch: customFetch })
    base = getThingAll(existing).reduce((ds, thing) => removeThing(ds, thing), existing)
  } catch (err) {
    if (isNotFoundError(err)) {
      base = createSolidDataset()
    } else {
      throw err
    }
  }

  const nextDataset = buildDataset(base)
  return saveSolidDatasetAt(cleanUri, nextDataset, { fetch: customFetch })
}

/**
 * Best-effort registration of TRACE's Schema.org containers inside the user's
 * solid:privateTypeIndex so other Solid apps can discover TRACE data.
 */
export async function registerTraceTypeIndex(
  session: Session,
  podUrl: string
): Promise<void> {
  const webId = session.info.webId
  if (!webId) return

  try {
    const profileDataset = await getSolidDataset(toResourceUrl(webId), { fetch: session.fetch })
    const profileThing = getThing(profileDataset, webId)
    if (!profileThing) return

    const privateTypeIndexUrl = getUrl(profileThing, SOLID.privateTypeIndex)
    if (!privateTypeIndexUrl) return

    let typeIndexDataset = await getSolidDataset(privateTypeIndexUrl, { fetch: session.fetch })
    const existingThings = getThingAll(typeIndexDataset)

    const registrations: Array<{ forClass: string; container: string }> = [
      { forClass: SCHEMA.Project, container: getSubContainerUrl(podUrl, 'projects') },
      { forClass: SCHEMA.CreativeWork, container: getSubContainerUrl(podUrl, 'contributions') },
      { forClass: SCHEMA.MediaObject, container: getSubContainerUrl(podUrl, 'evidence') },
      { forClass: SCHEMA.Review, container: getSubContainerUrl(podUrl, 'attestations') },
      { forClass: SCHEMA.Collection, container: getSubContainerUrl(podUrl, 'portfolios') },
      { forClass: SCHEMA.Action, container: getSubContainerUrl(podUrl, 'tasks') },
    ]

    let changed = false
    for (const reg of registrations) {
      const alreadyExists = existingThings.some(
        (t) =>
          getUrl(t, SOLID.forClass) === reg.forClass &&
          getUrl(t, SOLID.instanceContainer) === reg.container
      )
      if (!alreadyExists) {
        const regThing = buildThing(createThing({ name: `trace-${generateId().slice(0, 8)}` }))
          .addUrl(RDF.type, SOLID.TypeRegistration)
          .addUrl(SOLID.forClass, reg.forClass)
          .addUrl(SOLID.instanceContainer, reg.container)
          .build()
        typeIndexDataset = setThing(typeIndexDataset, regThing)
        changed = true
      }
    }

    if (changed) {
      await saveSolidDatasetAt(privateTypeIndexUrl, typeIndexDataset, { fetch: session.fetch })
    }
  } catch {
    // Type Index registration is optional / server-dependent; never block Pod setup
  }
}

/**
 * Initializes the TRACE container hierarchy on the user's Pod (404-safe)
 * and starts optional Solid Type Index registration once storage is ready.
 */
export async function initializeTraceContainer(
  session: Session,
  podUrl: string
): Promise<void> {
  const rootUrl = getTraceContainerUrl(podUrl)
  await ensureContainer(rootUrl, session.fetch)

  // Let in-flight sibling writes finish before reporting an error and allowing a retry.
  const results = await Promise.allSettled(TOP_LEVEL_SUB_CONTAINERS.map(async (sub) => {
    await ensureContainer(getSubContainerUrl(podUrl, sub), session.fetch)
    if (sub === 'evidence') {
      await ensureContainer(getSubContainerUrl(podUrl, 'evidence/files'), session.fetch)
    }
  }))
  const failure = results.find((result) => result.status === 'rejected')
  if (failure) throw failure.reason

  void registerTraceTypeIndex(session, podUrl)
}

/**
 * Sets or revokes public read access on a single Solid resource (WAC & ACP compatible).
 */
export async function setResourcePublicRead(
  session: Session,
  resourceUrl: string,
  enabled: boolean
): Promise<void> {
  const cleanUrl = toResourceUrl(resourceUrl)
  const access = await universalAccess.setPublicAccess(
    cleanUrl,
    {
      read: enabled,
      write: false,
      append: false,
      controlRead: false,
      controlWrite: false,
    },
    { fetch: session.fetch }
  )
  if (access?.read !== enabled) {
    throw new Error('Perubahan akses baca belum dapat dikonfirmasi oleh Solid Pod.')
  }
}

/**
 * Grants or revokes read-only access for a specific Solid WebID on a single resource.
 */
export async function setResourceAgentRead(
  session: Session,
  resourceUrl: string,
  agentWebId: string,
  enabled: boolean
): Promise<void> {
  const cleanUrl = toResourceUrl(resourceUrl)
  const access = await universalAccess.setAgentAccess(
    cleanUrl,
    agentWebId,
    {
      read: enabled,
      write: false,
      append: false,
      controlRead: false,
      controlWrite: false,
    },
    { fetch: session.fetch }
  )
  if (access?.read !== enabled) {
    throw new Error('Perubahan akses baca belum dapat dikonfirmasi oleh Solid Pod.')
  }
}

/**
 * Reads current effective public & per-agent read access on a Solid resource.
 */
export async function getResourceAccessSummary(
  session: Session,
  resourceUrl: string
): Promise<ResourceAccessSummary> {
  const cleanUrl = toResourceUrl(resourceUrl)
  const ownerWebId = session.info.webId

  const [publicResult, agentResult] = await Promise.allSettled([
    universalAccess.getPublicAccess(cleanUrl, { fetch: session.fetch }),
    universalAccess.getAgentAccessAll(cleanUrl, { fetch: session.fetch }),
  ])
  const publicAccess = publicResult.status === 'fulfilled' ? publicResult.value : null
  const agentAccess = agentResult.status === 'fulfilled' ? agentResult.value : null

  return {
    isPublicRead: Boolean(publicAccess?.read),
    agentReadWebIds: Object.entries(agentAccess ?? {})
      .filter(([webId, modes]) => webId !== ownerWebId && Boolean(modes?.read))
      .map(([webId]) => webId),
    isComplete: publicAccess != null && agentAccess != null,
  }
}
