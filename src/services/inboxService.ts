/**
 * Solid Pod Inbox Aggregation Service (D2)
 *
 * Collects across all active projects without any central server:
 *   1. Tasks assigned to the current user (from tasks-<canonicalProjectId>.ttl across team Pods)
 *   2. Teammate contributions awaiting confirmation (from feed-<canonicalProjectId>.ttl)
 *   3. Written & received attestation history (schema:Review)
 */

import type { Session } from '@inrupt/solid-client-authn-browser'
import { listProjects } from '@/services/projectService'
import { listContributions } from '@/services/contributionService'
import { listProjectTasks } from '@/services/taskService'
import {
  fetchTeamContributionsForProject,
  type TeammateContributionItem,
} from '@/services/projectFeedService'
import {
  listAttestationsByUris,
  listMyWrittenAttestations,
} from '@/services/attestationService'
import { fallbackNameFromWebId, toThingUrl } from '@/lib/utils'
import type { Attestation, Contribution, Project, ProjectTask } from '@/types'

export interface InboxTaskItem {
  task: ProjectTask
  project: Project
  assignerName: string
  fulfilledContribution?: Contribution
}

export interface InboxPendingReviewItem {
  item: TeammateContributionItem
  project: Project
}

export interface InboxReceivedAttestationItem {
  attestation: Attestation
  contribution: Contribution
}

export interface InboxSnapshot {
  assignedTasks: InboxTaskItem[]
  pendingReviews: InboxPendingReviewItem[]
  writtenAttestations: Attestation[]
  receivedAttestations: InboxReceivedAttestationItem[]
  warnings: string[]
}

export async function loadInboxSnapshot(
  session: Session,
  podUrl: string
): Promise<InboxSnapshot> {
  const myWebId = session.info.webId
  if (!myWebId) {
    return {
      assignedTasks: [],
      pendingReviews: [],
      writtenAttestations: [],
      receivedAttestations: [],
      warnings: [],
    }
  }

  const warnings: string[] = []

  const [projects, myContributions, writtenAttestations] = await Promise.all([
    listProjects(session, podUrl).catch(() => {
      warnings.push('Sebagian daftar proyek gagal dimuat.')
      return [] as Project[]
    }),
    listContributions(session, podUrl).catch(() => {
      warnings.push('Sebagian daftar kontribusi gagal dimuat.')
      return [] as Contribution[]
    }),
    listMyWrittenAttestations(session, podUrl).catch(() => [] as Attestation[]),
  ])

  const activeProjects = projects.filter((p) => p.status === 'Active')
  const myContribByTaskUri = new Map<string, Contribution>()
  for (const c of myContributions) {
    if (c.taskUri) {
      myContribByTaskUri.set(toThingUrl(c.taskUri, 'it'), c)
    }
  }

  const reviewedContributionUris = new Set<string>(
    writtenAttestations.map((a) => toThingUrl(a.contributionUri, 'it'))
  )

  const assignedTasks: InboxTaskItem[] = []
  const pendingReviews: InboxPendingReviewItem[] = []
  const seenTaskUris = new Set<string>()
  const seenReviewContribUris = new Set<string>()

  await Promise.allSettled(
    activeProjects.map(async (project) => {
      // 1. Collect tasks assigned to me in this project
      const tasks = await listProjectTasks(session, podUrl, project).catch(() => {
        warnings.push(`Tugas pada proyek "${project.title}" belum dapat dimuat sepenuhnya.`)
        return [] as ProjectTask[]
      })

      for (const task of tasks) {
        if (task.assigneeWebId !== myWebId) continue
        if (seenTaskUris.has(task.uri)) continue
        seenTaskUris.add(task.uri)

        assignedTasks.push({
          task,
          project,
          assignerName:
            task.assignerWebId === myWebId
              ? 'Diri sendiri'
              : fallbackNameFromWebId(task.assignerWebId),
          fulfilledContribution: myContribByTaskUri.get(task.thingUri),
        })
      }

      // 2. Collect teammate contributions I have not reviewed yet
      const isShared = project.members.length > 0 || Boolean(project.sharedSourceUri)
      if (!isShared) return

      const teamContribs = await fetchTeamContributionsForProject(session, project).catch(() => {
        warnings.push(`Kontribusi rekan pada proyek "${project.title}" belum dapat dijangkau.`)
        return [] as TeammateContributionItem[]
      })

      for (const item of teamContribs) {
        const contribThing = toThingUrl(item.contribution.thingUri, 'it')
        if (seenReviewContribUris.has(contribThing)) continue

        const alreadyReviewed =
          reviewedContributionUris.has(contribThing) ||
          item.attestations.some((a) => a.attesterWebId === myWebId)

        if (!alreadyReviewed) {
          seenReviewContribUris.add(contribThing)
          pendingReviews.push({ item, project })
        }
      }
    })
  )

  // 3. Collect received attestations on my own contributions
  const receivedAttestations: InboxReceivedAttestationItem[] = []
  const contribsWithReviews = myContributions.filter((c) => c.attestationUris.length > 0)
  await Promise.allSettled(
    contribsWithReviews.map(async (contribution) => {
      const atts = await listAttestationsByUris(contribution.attestationUris, session.fetch)
      for (const attestation of atts) {
        receivedAttestations.push({ attestation, contribution })
      }
    })
  )

  // Sort assigned tasks: open first, then newest
  assignedTasks.sort((a, b) => {
    const aDone = a.task.status === 'completed' || Boolean(a.fulfilledContribution) ? 1 : 0
    const bDone = b.task.status === 'completed' || Boolean(b.fulfilledContribution) ? 1 : 0
    if (aDone !== bDone) return aDone - bDone
    return b.task.assignedAt.localeCompare(a.task.assignedAt)
  })

  pendingReviews.sort((a, b) =>
    b.item.contribution.updatedAt.localeCompare(a.item.contribution.updatedAt)
  )

  receivedAttestations.sort((a, b) =>
    b.attestation.createdAt.localeCompare(a.attestation.createdAt)
  )

  return {
    assignedTasks,
    pendingReviews,
    writtenAttestations,
    receivedAttestations,
    warnings,
  }
}
