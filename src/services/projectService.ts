/**
 * Solid Pod Service for schema:Project resources
 *
 * Storage path: <podRoot>/trace/projects/<uuid>.ttl
 * Schema.org graph per resource:
 *   #doc        a schema:DigitalDocument (metadata: dateCreated, dateModified, creativeWorkStatus, schemaVersion, audience, mainEntity -> #it)
 *   #it         a schema:Project         (identifier, name, description, keywords, foundingDate, dissolutionDate,
 *                                         founder, sameAs [if joined], member -> #role & #member-N, parentOrganization -> #org)
 *   #role       a schema:OrganizationRole (roleName, member, startDate, endDate) — this Pod holder's role
 *   #member-N   a schema:OrganizationRole (roleName, member, startDate) — invited collaborators
 *   #org        a schema:Organization    (name) [optional]
 *   #audience   a schema:Audience        (audienceType)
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
  setResourceAgentRead,
  setResourcePublicRead,
} from '@/lib/solid'
import { generateId, toResourceUrl, toThingUrl } from '@/lib/utils'
import { projectInputSchema, webIdSchema, type ProjectInput } from '@/lib/validation'
import type { Project, ProjectMember, ProjectStatus, Visibility } from '@/types'

function parseVisibility(val: string | null): Visibility {
  if (val === 'private' || val === 'collaborator' || val === 'shared' || val === 'public') {
    return val
  }
  return 'private'
}

function parseProjectStatus(val: string | null): ProjectStatus {
  return val === 'Archived' ? 'Archived' : 'Active'
}

/**
 * Returns the canonical shared identity URI of a project (schema:sameAs if joined,
 * otherwise its own #it URI).
 */
export function getCanonicalProjectUri(project: Project): string {
  return project.sharedSourceUri ?? project.thingUri
}

/**
 * Returns the canonical UUID/slug shared across all team members' Pods for a project.
 */
export function getCanonicalProjectId(project: Project): string {
  const canonicalResource = toResourceUrl(getCanonicalProjectUri(project))
  const fileName = canonicalResource.split('/').pop() || project.id
  return fileName.replace(/\.ttl$/, '')
}

/**
 * Returns true if a contribution's projectUri matches either the project's local #it URI
 * or its shared canonical URI (schema:sameAs).
 */
export function contributionBelongsToProject(
  contributionProjectUri: string,
  project: Project
): boolean {
  return (
    contributionProjectUri === project.thingUri ||
    (Boolean(project.sharedSourceUri) && contributionProjectUri === project.sharedSourceUri)
  )
}

/**
 * Builds the shareable join invitation link for a Project resource.
 */
export function buildProjectJoinLink(projectResourceUri: string): string {
  return `${window.location.origin}/projects/join?uri=${encodeURIComponent(
    toResourceUrl(projectResourceUri)
  )}`
}

/**
 * Pure mapper: Project -> SolidDataset (100% https://schema.org/)
 */
export function projectToDataset(
  project: Project,
  baseDataset?: SolidDataset
): SolidDataset {
  let ds = baseDataset ?? createSolidDataset()

  const docUrl = toThingUrl(project.uri, 'doc')
  const itUrl = toThingUrl(project.uri, 'it')
  const roleUrl = toThingUrl(project.uri, 'role')
  const orgUrl = toThingUrl(project.uri, 'org')
  const audienceUrl = toThingUrl(project.uri, 'audience')

  const audienceThing = buildThing(createThing({ url: audienceUrl }))
    .addUrl(RDF.type, SCHEMA.Audience)
    .addStringNoLocale(SCHEMA.audienceType, project.visibility)
    .build()

  const docThing = buildThing(createThing({ url: docUrl }))
    .addUrl(RDF.type, SCHEMA.DigitalDocument)
    .addUrl(SCHEMA.mainEntity, itUrl)
    .addDatetime(SCHEMA.dateCreated, new Date(project.createdAt))
    .addDatetime(SCHEMA.dateModified, new Date(project.updatedAt))
    .addStringNoLocale(SCHEMA.creativeWorkStatus, project.status)
    .addStringNoLocale(SCHEMA.schemaVersion, project.schemaVersion)
    .addUrl(SCHEMA.audience, audienceUrl)
    .build()

  let roleBuilder = buildThing(createThing({ url: roleUrl }))
    .addUrl(RDF.type, SCHEMA.OrganizationRole)
    .addStringNoLocale(SCHEMA.roleName, project.role)
    .addUrl(SCHEMA.member, project.ownerWebId)
    .addStringNoLocale(SCHEMA.startDate, project.startedAt)
  if (project.endedAt) {
    roleBuilder = roleBuilder.addStringNoLocale(SCHEMA.endDate, project.endedAt)
  }
  const roleThing = roleBuilder.build()

  let projectBuilder = buildThing(createThing({ url: itUrl }))
    .addUrl(RDF.type, SCHEMA.Project)
    .addStringNoLocale(SCHEMA.identifier, project.id)
    .addStringNoLocale(SCHEMA.name, project.title)
    .addStringNoLocale(SCHEMA.description, project.description)
    .addStringNoLocale(SCHEMA.keywords, project.category)
    .addStringNoLocale(SCHEMA.foundingDate, project.startedAt)
    .addUrl(SCHEMA.founder, project.ownerWebId)
    .addUrl(SCHEMA.member, roleUrl)

  if (project.sharedSourceUri) {
    projectBuilder = projectBuilder.addUrl(SCHEMA.sameAs, project.sharedSourceUri)
  }

  if (project.endedAt) {
    projectBuilder = projectBuilder.addStringNoLocale(SCHEMA.dissolutionDate, project.endedAt)
  }

  if (project.organizationName) {
    const orgThing = buildThing(createThing({ url: orgUrl }))
      .addUrl(RDF.type, SCHEMA.Organization)
      .addStringNoLocale(SCHEMA.name, project.organizationName)
      .build()
    ds = setThing(ds, orgThing)
    projectBuilder = projectBuilder.addUrl(SCHEMA.parentOrganization, orgUrl)
  }

  // Persist invited/team members as additional schema:OrganizationRole nodes
  project.members.forEach((member, idx) => {
    const memberRoleUrl = toThingUrl(project.uri, `member-${idx}`)
    let mBuilder = buildThing(createThing({ url: memberRoleUrl }))
      .addUrl(RDF.type, SCHEMA.OrganizationRole)
      .addUrl(SCHEMA.member, member.webId)
      .addStringNoLocale(SCHEMA.roleName, member.role)
    if (member.joinedAt) {
      mBuilder = mBuilder.addStringNoLocale(SCHEMA.startDate, member.joinedAt)
    }
    ds = setThing(ds, mBuilder.build())
    projectBuilder = projectBuilder.addUrl(SCHEMA.member, memberRoleUrl)
  })

  const projectThing = projectBuilder.build()

  ds = setThing(ds, audienceThing)
  ds = setThing(ds, docThing)
  ds = setThing(ds, roleThing)
  ds = setThing(ds, projectThing)
  return ds
}

/**
 * Pure mapper: SolidDataset -> Project
 */
export function datasetToProject(
  dataset: SolidDataset,
  resourceUrl: string
): Project | null {
  const cleanUri = toResourceUrl(resourceUrl)
  const docThing = getThing(dataset, toThingUrl(cleanUri, 'doc'))
  const itThing = getThing(dataset, toThingUrl(cleanUri, 'it'))
  if (!itThing) return null

  const types = getUrlAll(itThing, RDF.type)
  if (types.length > 0 && !types.includes(SCHEMA.Project)) {
    return null
  }

  const primaryRoleUrl = toThingUrl(cleanUri, 'role')
  const memberRoleUrls = getUrlAll(itThing, SCHEMA.member)

  const roleThing =
    getThing(dataset, primaryRoleUrl) ??
    (memberRoleUrls[0] ? getThing(dataset, memberRoleUrls[0]) : null)

  const members: ProjectMember[] = []
  for (const mUrl of memberRoleUrls) {
    if (mUrl === primaryRoleUrl) continue
    const mThing = getThing(dataset, mUrl)
    if (!mThing) continue
    const mWebId = getUrl(mThing, SCHEMA.member)
    if (!mWebId) continue
    members.push({
      webId: mWebId,
      role: getStringNoLocale(mThing, SCHEMA.roleName) ?? 'Anggota',
      joinedAt: getStringNoLocale(mThing, SCHEMA.startDate) ?? undefined,
    })
  }

  const orgUrl = getUrl(itThing, SCHEMA.parentOrganization)
  const orgThing = orgUrl ? getThing(dataset, orgUrl) : null

  const audienceUrl = docThing ? getUrl(docThing, SCHEMA.audience) : null
  const audienceThing = audienceUrl ? getThing(dataset, audienceUrl) : null

  const id =
    getStringNoLocale(itThing, SCHEMA.identifier) ??
    cleanUri.split('/').pop()?.replace(/\.ttl$/, '') ??
    generateId()

  const createdAtDate = docThing ? getDatetime(docThing, SCHEMA.dateCreated) : null
  const updatedAtDate = docThing ? getDatetime(docThing, SCHEMA.dateModified) : null
  const nowIso = new Date().toISOString()

  return {
    id,
    uri: cleanUri,
    thingUri: toThingUrl(cleanUri, 'it'),
    sharedSourceUri: getUrl(itThing, SCHEMA.sameAs) ?? undefined,
    title: getStringNoLocale(itThing, SCHEMA.name) ?? 'Proyek Tanpa Nama',
    category: getStringNoLocale(itThing, SCHEMA.keywords) ?? 'other',
    description: getStringNoLocale(itThing, SCHEMA.description) ?? '',
    startedAt:
      getStringNoLocale(itThing, SCHEMA.foundingDate) ??
      (roleThing ? getStringNoLocale(roleThing, SCHEMA.startDate) : null) ??
      nowIso.slice(0, 10),
    endedAt:
      getStringNoLocale(itThing, SCHEMA.dissolutionDate) ??
      (roleThing ? getStringNoLocale(roleThing, SCHEMA.endDate) : null) ??
      undefined,
    role: (roleThing ? getStringNoLocale(roleThing, SCHEMA.roleName) : null) ?? 'Kontributor',
    organizationName: orgThing ? (getStringNoLocale(orgThing, SCHEMA.name) ?? undefined) : undefined,
    members,
    status: parseProjectStatus(
      docThing ? getStringNoLocale(docThing, SCHEMA.creativeWorkStatus) : null
    ),
    visibility: parseVisibility(
      audienceThing ? getStringNoLocale(audienceThing, SCHEMA.audienceType) : null
    ),
    ownerWebId: getUrl(itThing, SCHEMA.founder) ?? '',
    createdAt: createdAtDate ? createdAtDate.toISOString() : nowIso,
    updatedAt: updatedAtDate ? updatedAtDate.toISOString() : nowIso,
    schemaVersion:
      (docThing ? getStringNoLocale(docThing, SCHEMA.schemaVersion) : null) ?? SCHEMA_VERSION,
  }
}

export async function getProject(
  resourceOrThingUrl: string,
  customFetch: typeof fetch = fetch
): Promise<Project | null> {
  const cleanUri = toResourceUrl(resourceOrThingUrl)
  const ds = await getSolidDataset(cleanUri, { fetch: customFetch })
  return datasetToProject(ds, cleanUri)
}

export async function listProjects(
  session: Session,
  podUrl: string,
  onUnreadable?: (url: string) => void
): Promise<Project[]> {
  const containerUrl = getSubContainerUrl(podUrl, 'projects')
  const containerDataset = await getSolidDataset(containerUrl, { fetch: session.fetch })
  const resourceUrls = getContainedResourceUrlAll(containerDataset).filter((u) => {
    const fileName = u.split('/').pop() ?? ''
    return u.endsWith('.ttl') && !fileName.startsWith('feed-') && !fileName.startsWith('tasks-')
  })

  const results = await Promise.allSettled(
    resourceUrls.map((url) => getProject(url, session.fetch))
  )

  if (onUnreadable) {
    results.forEach((result, index) => {
      if (result.status === 'rejected' || !result.value) onUnreadable(resourceUrls[index])
    })
  }

  const projects: Project[] = []
  for (const res of results) {
    if (res.status === 'fulfilled' && res.value) {
      projects.push(res.value)
    }
  }

  return projects.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export async function createProject(
  session: Session,
  podUrl: string,
  rawInput: ProjectInput
): Promise<Project> {
  const input = projectInputSchema.parse(rawInput)
  const webId = session.info.webId
  if (!webId) throw new Error('Sesi Solid tidak aktif.')

  const id = generateId()
  const uri = `${getSubContainerUrl(podUrl, 'projects')}${id}.ttl`
  const now = new Date().toISOString()

  const project: Project = {
    id,
    uri,
    thingUri: toThingUrl(uri, 'it'),
    title: input.title,
    category: input.category,
    description: input.description,
    startedAt: input.startedAt,
    endedAt: input.endedAt,
    role: input.role,
    organizationName: input.organizationName,
    members: [],
    status: 'Active',
    visibility: input.visibility,
    ownerWebId: webId,
    createdAt: now,
    updatedAt: now,
    schemaVersion: SCHEMA_VERSION,
  }

  const dataset = projectToDataset(project)
  await saveSolidDatasetAt(uri, dataset, { fetch: session.fetch })

  if (project.visibility === 'public' || project.visibility === 'shared') {
    await setResourcePublicRead(session, uri, true).catch(() => {})
  }

  return project
}

export async function updateProject(
  session: Session,
  existing: Project,
  rawInput: ProjectInput
): Promise<Project> {
  const input = projectInputSchema.parse(rawInput)
  const updated: Project = {
    ...existing,
    title: input.title,
    category: input.category,
    description: input.description,
    startedAt: input.startedAt,
    endedAt: input.endedAt,
    role: input.role,
    organizationName: input.organizationName,
    visibility: input.visibility,
    updatedAt: new Date().toISOString(),
  }

  await saveOrUpdateDatasetAt(
    updated.uri,
    (base) => projectToDataset(updated, base),
    session.fetch
  )

  if (existing.visibility !== updated.visibility) {
    const isPublic = updated.visibility === 'public' || updated.visibility === 'shared'
    await setResourcePublicRead(session, updated.uri, isPublic).catch(() => {})
  }

  return updated
}

/**
 * Updates a Project's Solid ACL visibility (private / collaborator / public)
 * so other users can discover and join the project via its invitation link.
 */
export async function setProjectVisibility(
  session: Session,
  existing: Project,
  visibility: Visibility
): Promise<Project> {
  const isPublic = visibility === 'public' || visibility === 'shared'
  await setResourcePublicRead(session, existing.uri, isPublic)

  const updated: Project = {
    ...existing,
    visibility,
    updatedAt: new Date().toISOString(),
  }

  await saveOrUpdateDatasetAt(
    updated.uri,
    (base) => projectToDataset(updated, base),
    session.fetch
  )

  return updated
}

/**
 * Invites a collaborator by Solid WebID:
 *  1. Grants read-only Solid ACL access on this Project .ttl resource.
 *  2. Records the collaborator as a schema:OrganizationRole under schema:member.
 *  3. Returns the updated Project and a shareable /projects/join?uri=... link.
 */
export async function inviteProjectMember(
  session: Session,
  existing: Project,
  rawMemberWebId: string,
  role = 'Anggota Tim'
): Promise<{ project: Project; inviteLink: string }> {
  const memberWebId = webIdSchema.parse(rawMemberWebId)
  const cleanRole = role.trim() || 'Anggota Tim'

  if (memberWebId === session.info.webId) {
    throw new Error('Kamu sudah menjadi pemilik proyek ini.')
  }

  await setResourceAgentRead(session, existing.uri, memberWebId, true)

  const today = new Date().toISOString().slice(0, 10)
  const alreadyIdx = existing.members.findIndex((m) => m.webId === memberWebId)
  const nextMembers: ProjectMember[] =
    alreadyIdx >= 0
      ? existing.members.map((m, i) => (i === alreadyIdx ? { ...m, role: cleanRole } : m))
      : [...existing.members, { webId: memberWebId, role: cleanRole, joinedAt: today }]

  const nextVisibility: Visibility =
    existing.visibility === 'private' ? 'collaborator' : existing.visibility

  const updated: Project = {
    ...existing,
    members: nextMembers,
    visibility: nextVisibility,
    updatedAt: new Date().toISOString(),
  }

  await saveOrUpdateDatasetAt(
    updated.uri,
    (base) => projectToDataset(updated, base),
    session.fetch
  )

  return {
    project: updated,
    inviteLink: buildProjectJoinLink(updated.uri),
  }
}

/**
 * Removes an invited member from schema:member and revokes their Solid ACL read access.
 */
export async function removeProjectMember(
  session: Session,
  existing: Project,
  memberWebId: string
): Promise<Project> {
  await setResourceAgentRead(session, existing.uri, memberWebId, false).catch(() => {})

  const nextMembers = existing.members.filter((m) => m.webId !== memberWebId)
  const nextVisibility: Visibility =
    existing.visibility === 'collaborator' && nextMembers.length === 0
      ? 'private'
      : existing.visibility

  const updated: Project = {
    ...existing,
    members: nextMembers,
    visibility: nextVisibility,
    updatedAt: new Date().toISOString(),
  }

  await saveOrUpdateDatasetAt(
    updated.uri,
    (base) => projectToDataset(updated, base),
    session.fetch
  )

  return updated
}

/**
 * Joins a shared Project hosted on another user's Solid Pod.
 * Saves a local schema:Project membership entry in the current user's Pod
 * linked to the canonical project URI via schema:sameAs.
 */
export async function joinSharedProject(
  session: Session,
  podUrl: string,
  sourceProject: Project,
  myRole: string
): Promise<Project> {
  const webId = session.info.webId
  if (!webId) throw new Error('Sesi Solid tidak aktif.')

  const canonicalUri = getCanonicalProjectUri(sourceProject)

  // Check if user already joined this project
  const myProjects = await listProjects(session, podUrl)
  const existing = myProjects.find(
    (p) => p.thingUri === canonicalUri || p.sharedSourceUri === canonicalUri
  )
  if (existing) {
    return existing
  }

  const id = generateId()
  const uri = `${getSubContainerUrl(podUrl, 'projects')}${id}.ttl`
  const now = new Date().toISOString()

  // Include original project owner + teammates (excluding self) so member can pick them for attestation
  const teammates: ProjectMember[] = []
  if (sourceProject.ownerWebId && sourceProject.ownerWebId !== webId) {
    teammates.push({
      webId: sourceProject.ownerWebId,
      role: sourceProject.role || 'Pemilik Proyek',
      joinedAt: sourceProject.startedAt,
    })
  }
  for (const m of sourceProject.members) {
    if (m.webId !== webId && !teammates.some((t) => t.webId === m.webId)) {
      teammates.push(m)
    }
  }

  const joinedProject: Project = {
    id,
    uri,
    thingUri: toThingUrl(uri, 'it'),
    sharedSourceUri: canonicalUri,
    title: sourceProject.title,
    category: sourceProject.category,
    description: sourceProject.description,
    startedAt: sourceProject.startedAt,
    endedAt: sourceProject.endedAt,
    role: myRole.trim() || 'Anggota Tim',
    organizationName: sourceProject.organizationName,
    members: teammates,
    status: 'Active',
    visibility: 'private',
    ownerWebId: webId,
    createdAt: now,
    updatedAt: now,
    schemaVersion: SCHEMA_VERSION,
  }

  await saveSolidDatasetAt(uri, projectToDataset(joinedProject), { fetch: session.fetch })
  return joinedProject
}

export async function setProjectArchived(
  session: Session,
  existing: Project,
  archived: boolean
): Promise<Project> {
  const updated: Project = {
    ...existing,
    status: archived ? 'Archived' : 'Active',
    updatedAt: new Date().toISOString(),
  }
  await saveOrUpdateDatasetAt(
    updated.uri,
    (base) => projectToDataset(updated, base),
    session.fetch
  )
  return updated
}

export async function deleteProject(
  session: Session,
  project: Project
): Promise<void> {
  await deleteSolidDataset(project.uri, { fetch: session.fetch })
}
