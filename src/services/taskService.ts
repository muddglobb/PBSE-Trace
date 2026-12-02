/**
 * Solid Pod Service for Lightweight Project Task Delegation (D1)
 *
 * 100% Pure https://schema.org/ RDF mapping (zero custom ontology, zero cross-Pod writes):
 *   - Task resource:  <assignerPod>/trace/tasks/<uuid>.ttl
 *     #it a schema:Action (identifier, name, description, agent, participant,
 *                          object -> canonicalProjectUri, startTime, endTime,
 *                          actionStatus -> Potential/Active/CompletedActionStatus,
 *                          result -> Contribution #it URI [when completed])
 *   - Project index:  <assignerPod>/trace/projects/tasks-<canonicalProjectId>.ttl
 *     #it a schema:Collection (identifier, name, about -> canonicalProjectUri,
 *                              author -> assignerWebId, hasPart[] -> task #it URIs,
 *                              dateModified, schemaVersion)
 */

import type { Session } from '@inrupt/solid-client-authn-browser'
import {
  buildThing,
  createSolidDataset,
  createThing,
  deleteSolidDataset,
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
  ensureContainer,
  fetchWebIdProfile,
  getSubContainerUrl,
  isNotFoundError,
  saveOrUpdateDatasetAt,
  setResourceAgentRead,
  setResourcePublicRead,
} from '@/lib/solid'
import { generateId, toResourceUrl, toThingUrl } from '@/lib/utils'
import {
  taskInputSchema,
  type ContributionInput,
  type ExternalEvidenceInput,
  type TaskInput,
} from '@/lib/validation'
import {
  contributionBelongsToProject,
  getCanonicalProjectId,
  getCanonicalProjectUri,
} from '@/services/projectService'
import {
  resolveProjectTeammates,
  syncMyProjectTeamFeed,
} from '@/services/projectFeedService'
import { createContribution } from '@/services/contributionService'
import { addExternalEvidence } from '@/services/evidenceService'
import type { Contribution, Project, ProjectTask, TaskStatus } from '@/types'

export interface ProjectTaskIndexData {
  uri: string
  canonicalProjectId: string
  canonicalProjectUri: string
  authorWebId: string
  taskUris: string[]
  updatedAt: string
}

const STATUS_TO_ACTION_IRI: Record<TaskStatus, string> = {
  pending: SCHEMA.PotentialActionStatus,
  'in-progress': SCHEMA.ActiveActionStatus,
  completed: SCHEMA.CompletedActionStatus,
}

function parseActionStatus(iri: string | null): TaskStatus {
  if (iri === SCHEMA.CompletedActionStatus) return 'completed'
  if (iri === SCHEMA.ActiveActionStatus) return 'in-progress'
  return 'pending'
}

export function getProjectTaskIndexUrl(podUrl: string, canonicalProjectId: string): string {
  return `${getSubContainerUrl(podUrl, 'projects')}tasks-${canonicalProjectId}.ttl`
}

/**
 * Pure mapper: ProjectTask -> SolidDataset (100% https://schema.org/Action)
 */
export function taskToDataset(
  task: ProjectTask,
  baseDataset?: SolidDataset
): SolidDataset {
  const ds = baseDataset ?? createSolidDataset()
  const itUrl = toThingUrl(task.uri, 'it')

  let builder = buildThing(createThing({ url: itUrl }))
    .addUrl(RDF.type, SCHEMA.Action)
    .addStringNoLocale(SCHEMA.identifier, task.id)
    .addStringNoLocale(SCHEMA.name, task.title)
    .addStringNoLocale(SCHEMA.description, task.description)
    .addUrl(SCHEMA.agent, task.assignerWebId)
    .addUrl(SCHEMA.participant, task.assigneeWebId)
    .addUrl(SCHEMA.object, task.projectUri)
    .addUrl(SCHEMA.actionStatus, STATUS_TO_ACTION_IRI[task.status])
    .addDatetime(SCHEMA.startTime, new Date(task.assignedAt))

  if (task.dueAt) {
    builder = builder.addStringNoLocale(SCHEMA.endTime, task.dueAt)
  }

  if (task.resultContributionUri) {
    builder = builder.addUrl(SCHEMA.result, task.resultContributionUri)
  }

  return setThing(ds, builder.build())
}

/**
 * Pure mapper: SolidDataset -> ProjectTask
 */
export function datasetToTask(
  dataset: SolidDataset,
  resourceUrl: string
): ProjectTask | null {
  const cleanUri = toResourceUrl(resourceUrl)
  const itThing = getThing(dataset, toThingUrl(cleanUri, 'it'))
  if (!itThing) return null

  const types = getUrlAll(itThing, RDF.type)
  if (types.length > 0 && !types.includes(SCHEMA.Action)) {
    return null
  }

  const id =
    getStringNoLocale(itThing, SCHEMA.identifier) ??
    cleanUri.split('/').pop()?.replace(/\.ttl$/, '') ??
    generateId()

  const assignedAt =
    getDatetime(itThing, SCHEMA.startTime)?.toISOString() ?? new Date().toISOString()
  const endTimeDate = getDatetime(itThing, SCHEMA.endTime)
  const endTimeStr = getStringNoLocale(itThing, SCHEMA.endTime)

  return {
    id,
    uri: cleanUri,
    thingUri: toThingUrl(cleanUri, 'it'),
    projectUri: getUrl(itThing, SCHEMA.object) ?? '',
    title: getStringNoLocale(itThing, SCHEMA.name) ?? 'Tugas Tanpa Judul',
    description: getStringNoLocale(itThing, SCHEMA.description) ?? '',
    assignerWebId: getUrl(itThing, SCHEMA.agent) ?? '',
    assigneeWebId: getUrl(itThing, SCHEMA.participant) ?? '',
    status: parseActionStatus(getUrl(itThing, SCHEMA.actionStatus)),
    assignedAt,
    dueAt: endTimeStr ?? (endTimeDate ? endTimeDate.toISOString().slice(0, 10) : undefined),
    resultContributionUri: getUrl(itThing, SCHEMA.result) ?? undefined,
  }
}

/**
 * Pure mapper: ProjectTaskIndexData -> SolidDataset (100% https://schema.org/Collection)
 */
export function taskIndexToDataset(
  index: ProjectTaskIndexData,
  baseDataset?: SolidDataset
): SolidDataset {
  const ds = baseDataset ?? createSolidDataset()
  const itUrl = toThingUrl(index.uri, 'it')

  let builder = buildThing(createThing({ url: itUrl }))
    .addUrl(RDF.type, SCHEMA.Collection)
    .addStringNoLocale(SCHEMA.identifier, index.canonicalProjectId)
    .addStringNoLocale(SCHEMA.name, 'Project Tasks Index')
    .addUrl(SCHEMA.about, index.canonicalProjectUri)
    .addUrl(SCHEMA.author, index.authorWebId)
    .addDatetime(SCHEMA.dateModified, new Date(index.updatedAt))
    .addStringNoLocale(SCHEMA.schemaVersion, SCHEMA_VERSION)

  for (const tUri of index.taskUris) {
    builder = builder.addUrl(SCHEMA.hasPart, tUri)
  }

  return setThing(ds, builder.build())
}

/**
 * Pure mapper: SolidDataset -> ProjectTaskIndexData
 */
export function datasetToTaskIndex(
  dataset: SolidDataset,
  resourceUrl: string
): ProjectTaskIndexData | null {
  const cleanUri = toResourceUrl(resourceUrl)
  const itThing = getThing(dataset, toThingUrl(cleanUri, 'it'))
  if (!itThing) return null

  return {
    uri: cleanUri,
    canonicalProjectId: getStringNoLocale(itThing, SCHEMA.identifier) ?? '',
    canonicalProjectUri: getUrl(itThing, SCHEMA.about) ?? '',
    authorWebId: getUrl(itThing, SCHEMA.author) ?? '',
    taskUris: getUrlAll(itThing, SCHEMA.hasPart),
    updatedAt: getDatetime(itThing, SCHEMA.dateModified)?.toISOString() ?? new Date().toISOString(),
  }
}

export async function getTask(
  resourceOrThingUrl: string,
  customFetch: typeof fetch = fetch
): Promise<ProjectTask | null> {
  const cleanUri = toResourceUrl(resourceOrThingUrl)
  const ds = await getSolidDataset(cleanUri, { fetch: customFetch })
  return datasetToTask(ds, cleanUri)
}

async function readTaskIndexFromPod(
  podUrl: string,
  canonicalProjectId: string,
  customFetch: typeof fetch
): Promise<ProjectTaskIndexData | null> {
  const indexUrl = getProjectTaskIndexUrl(podUrl, canonicalProjectId)
  try {
    const ds = await getSolidDataset(indexUrl, { fetch: customFetch })
    return datasetToTaskIndex(ds, indexUrl)
  } catch (err) {
    if (isNotFoundError(err)) return null
    throw err
  }
}

async function grantTaskAclToTeammates(
  session: Session,
  resourceUrl: string,
  teammateWebIds: string[],
  allowPublicRead: boolean
): Promise<void> {
  if (allowPublicRead) {
    await setResourcePublicRead(session, resourceUrl, true).catch(() => {})
  }
  for (const mateWebId of teammateWebIds) {
    if (mateWebId && mateWebId !== session.info.webId) {
      await setResourceAgentRead(session, resourceUrl, mateWebId, true).catch(() => {})
    }
  }
}

/**
 * Creates a new delegated task (`schema:Action`) in the assigner's Solid Pod,
 * updates the assigner's per-project tasks index, and grants read ACL to all teammates.
 */
export async function createProjectTask(
  session: Session,
  podUrl: string,
  project: Project,
  rawInput: TaskInput
): Promise<ProjectTask> {
  const input = taskInputSchema.parse(rawInput)
  const assignerWebId = session.info.webId
  if (!assignerWebId) throw new Error('Sesi Solid tidak aktif.')

  // Ensure /trace/tasks/ exists lazily for Pods bootstrapped before D1
  const tasksContainer = getSubContainerUrl(podUrl, 'tasks')
  await ensureContainer(tasksContainer, session.fetch)

  const id = generateId()
  const uri = `${tasksContainer}${id}.ttl`
  const canonicalId = getCanonicalProjectId(project)
  const canonicalUri = getCanonicalProjectUri(project)
  const now = new Date().toISOString()

  const task: ProjectTask = {
    id,
    uri,
    thingUri: toThingUrl(uri, 'it'),
    projectUri: canonicalUri,
    title: input.title,
    description: input.description,
    assignerWebId,
    assigneeWebId: input.assigneeWebId,
    status: 'pending',
    assignedAt: now,
    dueAt: input.dueAt,
  }

  await saveSolidDatasetAt(uri, taskToDataset(task), { fetch: session.fetch })

  // Update per-project task index in assigner's Pod
  const existingIndex = await readTaskIndexFromPod(podUrl, canonicalId, session.fetch).catch(
    () => null
  )
  const nextTaskUris = Array.from(
    new Set([...(existingIndex?.taskUris ?? []), task.thingUri])
  )
  const indexUrl = getProjectTaskIndexUrl(podUrl, canonicalId)
  const indexData: ProjectTaskIndexData = {
    uri: indexUrl,
    canonicalProjectId: canonicalId,
    canonicalProjectUri: canonicalUri,
    authorWebId: assignerWebId,
    taskUris: nextTaskUris,
    updatedAt: now,
  }

  await saveOrUpdateDatasetAt(
    indexUrl,
    (base) => taskIndexToDataset(indexData, base),
    session.fetch
  )

  // Grant read ACL to all teammates + assignee
  const teammates = await resolveProjectTeammates(project, assignerWebId, session.fetch).catch(
    () => []
  )
  const recipientWebIds = Array.from(
    new Set([...teammates.map((t) => t.webId), input.assigneeWebId])
  )
  const allowPublic = project.visibility === 'public'

  await grantTaskAclToTeammates(session, uri, recipientWebIds, allowPublic)
  await grantTaskAclToTeammates(session, indexUrl, recipientWebIds, allowPublic)

  return task
}

/**
 * Updates a task's status (and optional resulting schema:CreativeWork URI) on the assigner's Pod.
 */
export async function updateProjectTaskStatus(
  session: Session,
  task: ProjectTask,
  status: TaskStatus,
  resultContributionUri?: string
): Promise<ProjectTask> {
  const updated: ProjectTask = {
    ...task,
    status,
    resultContributionUri: resultContributionUri ?? task.resultContributionUri,
  }

  await saveOrUpdateDatasetAt(
    updated.uri,
    (base) => taskToDataset(updated, base),
    session.fetch
  )

  return updated
}

/**
 * Deletes a task created by the current user and removes it from their per-project tasks index.
 */
export async function deleteProjectTask(
  session: Session,
  podUrl: string,
  project: Project,
  task: ProjectTask
): Promise<void> {
  await deleteSolidDataset(task.uri, { fetch: session.fetch })

  const canonicalId = getCanonicalProjectId(project)
  const existingIndex = await readTaskIndexFromPod(podUrl, canonicalId, session.fetch).catch(
    () => null
  )
  if (!existingIndex) return

  const nextIndex: ProjectTaskIndexData = {
    ...existingIndex,
    taskUris: existingIndex.taskUris.filter((u) => toResourceUrl(u) !== toResourceUrl(task.uri)),
    updatedAt: new Date().toISOString(),
  }

  await saveOrUpdateDatasetAt(
    existingIndex.uri,
    (base) => taskIndexToDataset(nextIndex, base),
    session.fetch
  )
}

/**
 * Reads all tasks for a Project from the current user's Pod AND all teammates' Pods.
 */
export async function listProjectTasks(
  session: Session,
  podUrl: string,
  project: Project
): Promise<ProjectTask[]> {
  const myWebId = session.info.webId
  if (!myWebId) return []

  const canonicalId = getCanonicalProjectId(project)
  const teammates = await resolveProjectTeammates(project, myWebId, session.fetch).catch(
    () => []
  )

  const podRoots = new Set<string>([podUrl])
  const profileResults = await Promise.allSettled(
    teammates.map((m) => fetchWebIdProfile(m.webId, session.fetch))
  )
  for (const res of profileResults) {
    if (res.status === 'fulfilled' && res.value.podUrls[0]) {
      podRoots.add(res.value.podUrls[0])
    }
  }

  const taskMap = new Map<string, ProjectTask>()

  await Promise.allSettled(
    Array.from(podRoots).map(async (root) => {
      const index = await readTaskIndexFromPod(root, canonicalId, session.fetch).catch(() => null)
      if (!index || index.taskUris.length === 0) return

      const taskResults = await Promise.allSettled(
        index.taskUris.map((tUri) => getTask(tUri, session.fetch))
      )
      for (const tr of taskResults) {
        if (tr.status === 'fulfilled' && tr.value) {
          taskMap.set(tr.value.uri, tr.value)
        }
      }
    })
  )

  const order: Record<TaskStatus, number> = {
    'in-progress': 0,
    pending: 1,
    completed: 2,
  }

  return Array.from(taskMap.values()).sort((a, b) => {
    const diff = order[a.status] - order[b.status]
    if (diff !== 0) return diff
    return b.assignedAt.localeCompare(a.assignedAt)
  })
}

/**
 * Completes a task by turning it directly into a structured schema:CreativeWork
 * Contribution stored in the assignee's own Solid Pod (linked via schema:isBasedOn),
 * optionally attaching an external link evidence, syncing the team feed, and
 * marking the task completed if the current user owns the task resource.
 */
export async function completeTaskAsContribution(
  session: Session,
  podUrl: string,
  project: Project,
  task: ProjectTask,
  contributionInput: ContributionInput,
  myExistingContributions: Contribution[],
  optionalEvidence?: ExternalEvidenceInput
): Promise<{ contribution: Contribution; updatedTask: ProjectTask }> {
  const myWebId = session.info.webId
  if (!myWebId) throw new Error('Sesi Solid tidak aktif.')

  const isTeamProject = Boolean(
    project.members.length > 0 || project.sharedSourceUri || project.visibility === 'public'
  )

  let contribution = await createContribution(
    session,
    podUrl,
    {
      ...contributionInput,
      projectUri: project.thingUri,
      visibility:
        contributionInput.visibility === 'private' && isTeamProject
          ? 'collaborator'
          : contributionInput.visibility,
    },
    { taskUri: task.thingUri }
  )

  if (optionalEvidence && optionalEvidence.externalUrl.trim()) {
    const evResult = await addExternalEvidence(session, podUrl, contribution, {
      ...optionalEvidence,
      visibility: contribution.visibility,
    })
    contribution = evResult.contribution
  }

  // Sync per-project team feed so assigner & all teammates immediately see the completed contribution
  const teammates = await resolveProjectTeammates(project, myWebId, session.fetch).catch(
    () => []
  )
  const recipientWebIds = Array.from(
    new Set([...teammates.map((t) => t.webId), task.assignerWebId])
  ).filter((w) => w && w !== myWebId)

  if (recipientWebIds.length > 0 || project.visibility === 'public') {
    const allMyInProject = [
      contribution,
      ...myExistingContributions.filter((c) => contributionBelongsToProject(c.projectUri, project)),
    ]
    await syncMyProjectTeamFeed(
      session,
      podUrl,
      project,
      allMyInProject,
      recipientWebIds
    ).catch(() => {})
  }

  // If current user is also the assigner (owns the task resource), mark it CompletedActionStatus directly
  let updatedTask = task
  if (task.assignerWebId === myWebId) {
    updatedTask = await updateProjectTaskStatus(
      session,
      task,
      'completed',
      contribution.thingUri
    )
  }

  return { contribution, updatedTask }
}
