/**
 * Solid Pod Service for schema:Project resources
 *
 * Storage path: <podRoot>/trace/projects/<uuid>.ttl
 * Schema.org graph per resource:
 *   #doc      a schema:DigitalDocument (metadata: dateCreated, dateModified, creativeWorkStatus, schemaVersion, audience, mainEntity -> #it)
 *   #it       a schema:Project         (identifier, name, description, keywords, foundingDate, dissolutionDate, founder, member -> #role, parentOrganization -> #org)
 *   #role     a schema:OrganizationRole (roleName, member, startDate, endDate)
 *   #org      a schema:Organization    (name) [optional]
 *   #audience a schema:Audience        (audienceType)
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
  saveSolidDatasetAt,
  setThing,
  type SolidDataset,
} from '@inrupt/solid-client'
import { RDF, SCHEMA, SCHEMA_VERSION } from '@/lib/vocab'
import { getSubContainerUrl, setResourcePublicRead } from '@/lib/solid'
import { generateId, toResourceUrl, toThingUrl } from '@/lib/utils'
import { projectInputSchema, type ProjectInput } from '@/lib/validation'
import type { Project, ProjectStatus, Visibility } from '@/types'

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

  const roleUrl = getUrl(itThing, SCHEMA.member)
  const roleThing = roleUrl ? getThing(dataset, roleUrl) : null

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
    status: parseProjectStatus(docThing ? getStringNoLocale(docThing, SCHEMA.creativeWorkStatus) : null),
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
  podUrl: string
): Promise<Project[]> {
  const containerUrl = getSubContainerUrl(podUrl, 'projects')
  const containerDataset = await getSolidDataset(containerUrl, { fetch: session.fetch })
  const resourceUrls = getContainedResourceUrlAll(containerDataset).filter((u) =>
    u.endsWith('.ttl')
  )

  const results = await Promise.allSettled(
    resourceUrls.map((url) => getProject(url, session.fetch))
  )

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
    status: 'Active',
    visibility: input.visibility,
    ownerWebId: webId,
    createdAt: now,
    updatedAt: now,
    schemaVersion: SCHEMA_VERSION,
  }

  const dataset = projectToDataset(project)
  await saveSolidDatasetAt(uri, dataset, { fetch: session.fetch })

  if (project.visibility === 'public') {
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

  const dataset = projectToDataset(updated)
  await saveSolidDatasetAt(updated.uri, dataset, { fetch: session.fetch })

  if (existing.visibility !== updated.visibility) {
    await setResourcePublicRead(session, updated.uri, updated.visibility === 'public').catch(
      () => {}
    )
  }

  return updated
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
  const dataset = projectToDataset(updated)
  await saveSolidDatasetAt(updated.uri, dataset, { fetch: session.fetch })
  return updated
}

export async function deleteProject(
  session: Session,
  project: Project
): Promise<void> {
  await deleteSolidDataset(project.uri, { fetch: session.fetch })
}
