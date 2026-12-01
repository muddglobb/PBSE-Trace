/**
 * Solid Pod Service for Per-Project Team Contribution Feeds
 *
 * Enables teammates in a shared Project to view each other's contributions
 * across separate Solid Pods WITHOUT exposing contributions from other projects
 * and WITHOUT requiring write access to anyone else's Pod.
 *
 * Storage path (deterministic on each member's Pod):
 *   <memberPod>/trace/projects/feed-<canonicalProjectId>.ttl
 *
 * Schema.org graph (100% pure https://schema.org/):
 *   #it a schema:Collection (identifier, name, about -> canonicalProjectUri,
 *                            author -> memberWebId, hasPart[] -> contribution #it URIs,
 *                            dateModified, schemaVersion)
 */

import type { Session } from '@inrupt/solid-client-authn-browser'
import {
  buildThing,
  createSolidDataset,
  createThing,
  getDatetime,
  getSolidDataset,
  getStringNoLocale,
  getThing,
  getUrl,
  getUrlAll,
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
import { fallbackNameFromWebId, toResourceUrl, toThingUrl } from '@/lib/utils'
import {
  getCanonicalProjectId,
  getCanonicalProjectUri,
  getProject,
} from '@/services/projectService'
import { getContribution } from '@/services/contributionService'
import { listEvidencesByUris } from '@/services/evidenceService'
import { listAttestationsByUris } from '@/services/attestationService'
import type { Attestation, Contribution, Evidence, Project } from '@/types'

export interface ProjectFeedData {
  uri: string
  canonicalProjectId: string
  canonicalProjectUri: string
  authorWebId: string
  contributionUris: string[]
  updatedAt: string
}

export interface TeammateContributionItem {
  contribution: Contribution
  authorWebId: string
  authorName: string
  authorRole?: string
  evidences: Evidence[]
  attestations: Attestation[]
}

export function getProjectFeedUrl(podUrl: string, canonicalProjectId: string): string {
  return `${getSubContainerUrl(podUrl, 'projects')}feed-${canonicalProjectId}.ttl`
}

/**
 * Pure mapper: ProjectFeedData -> SolidDataset (100% https://schema.org/Collection)
 */
export function projectFeedToDataset(
  feed: ProjectFeedData,
  baseDataset?: SolidDataset
): SolidDataset {
  const ds = baseDataset ?? createSolidDataset()
  const itUrl = toThingUrl(feed.uri, 'it')

  let builder = buildThing(createThing({ url: itUrl }))
    .addUrl(RDF.type, SCHEMA.Collection)
    .addStringNoLocale(SCHEMA.identifier, feed.canonicalProjectId)
    .addStringNoLocale(SCHEMA.name, 'Project Team Contribution Feed')
    .addUrl(SCHEMA.about, feed.canonicalProjectUri)
    .addUrl(SCHEMA.author, feed.authorWebId)
    .addDatetime(SCHEMA.dateModified, new Date(feed.updatedAt))
    .addStringNoLocale(SCHEMA.schemaVersion, SCHEMA_VERSION)

  for (const cUri of feed.contributionUris) {
    builder = builder.addUrl(SCHEMA.hasPart, cUri)
  }

  return setThing(ds, builder.build())
}

/**
 * Pure mapper: SolidDataset -> ProjectFeedData
 */
export function datasetToProjectFeed(
  dataset: SolidDataset,
  resourceUrl: string
): ProjectFeedData | null {
  const cleanUri = toResourceUrl(resourceUrl)
  const itThing = getThing(dataset, toThingUrl(cleanUri, 'it'))
  if (!itThing) return null

  return {
    uri: cleanUri,
    canonicalProjectId: getStringNoLocale(itThing, SCHEMA.identifier) ?? '',
    canonicalProjectUri: getUrl(itThing, SCHEMA.about) ?? '',
    authorWebId: getUrl(itThing, SCHEMA.author) ?? '',
    contributionUris: getUrlAll(itThing, SCHEMA.hasPart),
    updatedAt: getDatetime(itThing, SCHEMA.dateModified)?.toISOString() ?? new Date().toISOString(),
  }
}

/**
 * Resolves the complete list of teammate WebIDs (excluding current user) by merging
 * local project.members with the live canonical owner's project.members (if joined).
 */
export async function resolveProjectTeammates(
  project: Project,
  myWebId: string,
  customFetch: typeof fetch
): Promise<Array<{ webId: string; role?: string }>> {
  const map = new Map<string, string | undefined>()

  const addMember = (webId: string | undefined, role?: string) => {
    if (!webId || webId === myWebId) return
    if (!map.has(webId)) {
      map.set(webId, role)
    }
  }

  // Local record members & owner
  addMember(project.ownerWebId, project.role)
  for (const m of project.members) {
    addMember(m.webId, m.role)
  }

  // If this is a joined project, also read the live source project from the owner's Pod
  // so any newly added teammates are automatically discovered.
  if (project.sharedSourceUri) {
    try {
      const source = await getProject(project.sharedSourceUri, customFetch)
      if (source) {
        addMember(source.ownerWebId, source.role)
        for (const m of source.members) {
          addMember(m.webId, m.role)
        }
      }
    } catch {
      // Non-fatal: fall back to locally cached teammates
    }
  }

  return Array.from(map.entries()).map(([webId, role]) => ({ webId, role }))
}

/**
 * Writes/updates the current user's per-project contribution feed (`schema:Collection`)
 * and grants read-only Solid ACL access on the feed + project contributions + evidence
 * to all project teammates (and public read if the project itself is open via link).
 */
export async function syncMyProjectTeamFeed(
  session: Session,
  podUrl: string,
  project: Project,
  myProjectContributions: Contribution[],
  teammateWebIds: string[],
  options?: { allowPublicRead?: boolean }
): Promise<void> {
  const myWebId = session.info.webId
  if (!myWebId) return

  const canonicalId = getCanonicalProjectId(project)
  const canonicalUri = getCanonicalProjectUri(project)
  const feedUrl = getProjectFeedUrl(podUrl, canonicalId)

  const feed: ProjectFeedData = {
    uri: feedUrl,
    canonicalProjectId: canonicalId,
    canonicalProjectUri: canonicalUri,
    authorWebId: myWebId,
    contributionUris: myProjectContributions.map((c) => c.thingUri),
    updatedAt: new Date().toISOString(),
  }

  await saveOrUpdateDatasetAt(
    feedUrl,
    (base) => projectFeedToDataset(feed, base),
    session.fetch
  )

  const allowPublic = options?.allowPublicRead ?? project.visibility === 'public'

  // Set ACL on feed resource
  if (allowPublic) {
    await setResourcePublicRead(session, feedUrl, true).catch(() => {})
  }
  for (const mateWebId of teammateWebIds) {
    await setResourceAgentRead(session, feedUrl, mateWebId, true).catch(() => {})
  }

  // Ensure each of my contributions (and their evidence) in this project is readable by teammates
  for (const contrib of myProjectContributions) {
    if (allowPublic) {
      await setResourcePublicRead(session, contrib.uri, true).catch(() => {})
    }
    for (const mateWebId of teammateWebIds) {
      await setResourceAgentRead(session, contrib.uri, mateWebId, true).catch(() => {})
    }

    if (contrib.evidenceUris.length > 0 && (teammateWebIds.length > 0 || allowPublic)) {
      const evs = await listEvidencesByUris(contrib.evidenceUris, session.fetch).catch(() => [])
      for (const ev of evs) {
        if (allowPublic) {
          await setResourcePublicRead(session, ev.uri, true).catch(() => {})
          if (ev.kind === 'file' && ev.resourceUri) {
            await setResourcePublicRead(session, ev.resourceUri, true).catch(() => {})
          }
        }
        for (const mateWebId of teammateWebIds) {
          await setResourceAgentRead(session, ev.uri, mateWebId, true).catch(() => {})
          if (ev.kind === 'file' && ev.resourceUri) {
            await setResourceAgentRead(session, ev.resourceUri, mateWebId, true).catch(() => {})
          }
        }
      }
    }
  }
}

/**
 * Revokes a removed member's read access from the per-project feed and contributions.
 */
export async function revokeTeammateFromProjectFeed(
  session: Session,
  podUrl: string,
  project: Project,
  myProjectContributions: Contribution[],
  removedWebId: string
): Promise<void> {
  const canonicalId = getCanonicalProjectId(project)
  const feedUrl = getProjectFeedUrl(podUrl, canonicalId)

  await setResourceAgentRead(session, feedUrl, removedWebId, false).catch(() => {})
  for (const contrib of myProjectContributions) {
    await setResourceAgentRead(session, contrib.uri, removedWebId, false).catch(() => {})
  }
}

/**
 * Fetches contributions shared by all other teammates in this project directly from
 * each teammate's Solid Pod (`<teammatePod>/trace/projects/feed-<canonicalId>.ttl`).
 */
export async function fetchTeamContributionsForProject(
  session: Session,
  project: Project
): Promise<TeammateContributionItem[]> {
  const myWebId = session.info.webId
  if (!myWebId) return []

  const canonicalId = getCanonicalProjectId(project)
  const teammates = await resolveProjectTeammates(project, myWebId, session.fetch)
  if (teammates.length === 0) return []

  const results = await Promise.allSettled(
    teammates.map(async (mate): Promise<TeammateContributionItem[]> => {
      const profile = await fetchWebIdProfile(mate.webId, session.fetch).catch(() => null)
      const matePodUrl = profile?.podUrls[0]
      if (!matePodUrl) return []

      const mateFeedUrl = getProjectFeedUrl(matePodUrl, canonicalId)
      const feedDs = await getSolidDataset(mateFeedUrl, { fetch: session.fetch })
      const feed = datasetToProjectFeed(feedDs, mateFeedUrl)
      if (!feed || feed.contributionUris.length === 0) return []

      const authorName = profile?.name || fallbackNameFromWebId(mate.webId)

      const contribResults = await Promise.allSettled(
        feed.contributionUris.map(async (cUri): Promise<TeammateContributionItem | null> => {
          const contribution = await getContribution(cUri, session.fetch)
          if (!contribution) return null

          const [evidences, attestations] = await Promise.all([
            listEvidencesByUris(contribution.evidenceUris, session.fetch).catch(() => []),
            listAttestationsByUris(contribution.attestationUris, session.fetch).catch(() => []),
          ])

          return {
            contribution,
            authorWebId: mate.webId,
            authorName,
            authorRole: mate.role,
            evidences,
            attestations,
          }
        })
      )

      return contribResults
        .filter(
          (r): r is PromiseFulfilledResult<TeammateContributionItem | null> =>
            r.status === 'fulfilled'
        )
        .map((r) => r.value)
        .filter((v): v is TeammateContributionItem => v !== null)
    })
  )

  const allItems: TeammateContributionItem[] = []
  for (const res of results) {
    if (res.status === 'fulfilled') {
      allItems.push(...res.value)
    }
  }

  return allItems.sort((a, b) =>
    b.contribution.updatedAt.localeCompare(a.contribution.updatedAt)
  )
}
