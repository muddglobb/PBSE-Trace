/**
 * Solid Pod Helpers for TRACE
 *
 * TRACE stores all contribution data as Linked Data (Turtle/JSON-LD) on the
 * user's personal Solid Pod. Data is organized under a dedicated container:
 *
 *   <podUrl>/trace/
 *     projects/       — Project resources
 *     contributions/  — Contribution resources
 *     evidence/       — Evidence file attachments
 *     attestations/   — Received attestation resources
 *
 * Data format: Turtle (text/turtle) with TRACE vocabulary terms mapped to
 * schema.org, Dublin Core, and a custom TRACE ontology namespace:
 *   https://trace.app/ns#
 */

import type { Session } from '@inrupt/solid-client-authn-browser'
import {
  createContainerAt,
  getSolidDataset,
  universalAccess,
} from '@inrupt/solid-client'

const TRACE_CONTAINER = 'trace/'

/**
 * Returns the URL of the TRACE root container on a given Pod.
 */
export function getTraceContainerUrl(podUrl: string): string {
  const base = podUrl.endsWith('/') ? podUrl : `${podUrl}/`
  return `${base}${TRACE_CONTAINER}`
}

/**
 * Returns the URL of a specific sub-container within the TRACE container.
 */
export function getSubContainerUrl(
  podUrl: string,
  sub: 'projects' | 'contributions' | 'evidence' | 'attestations'
): string {
  return `${getTraceContainerUrl(podUrl)}${sub}/`
}

/**
 * Initializes the TRACE container hierarchy on the user's Pod.
 * Creates the root container and all sub-containers if they don't yet exist.
 * This should be called once after the user logs in for the first time.
 */
export async function initializeTraceContainer(
  session: Session,
  podUrl: string
): Promise<void> {
  const { fetch } = session
  const containers: Array<'projects' | 'contributions' | 'evidence' | 'attestations'> = [
    'projects',
    'contributions',
    'evidence',
    'attestations',
  ]

  // Ensure root trace/ container exists
  const rootUrl = getTraceContainerUrl(podUrl)
  try {
    await getSolidDataset(rootUrl, { fetch })
  } catch {
    await createContainerAt(rootUrl, { fetch })
  }

  // Ensure each sub-container exists
  for (const sub of containers) {
    const subUrl = getSubContainerUrl(podUrl, sub)
    try {
      await getSolidDataset(subUrl, { fetch })
    } catch {
      await createContainerAt(subUrl, { fetch })
    }
  }
}

/**
 * Sets public read access on the portfolio container so shared contributions
 * can be viewed by anyone with the link.
 * Access control is granular — only resources marked as 'public' are exposed.
 */
export async function setPublicReadAccess(
  session: Session,
  resourceUrl: string
): Promise<void> {
  await universalAccess.setPublicAccess(
    resourceUrl,
    { read: true, write: false, append: false, controlRead: false, controlWrite: false },
    { fetch: session.fetch }
  )
}
