// Linked Data TypeScript types for TRACE
// Every entity maps 1-to-1 to https://schema.org/ types stored as RDF Turtle on Solid Pods.

export type Visibility = 'private' | 'collaborator' | 'shared' | 'public'

export type ProjectStatus = 'Active' | 'Archived'

export type ContributionStatus = 'Draft' | 'Recorded' | 'Archived'

export type ContributionCategory =
  | 'research'
  | 'development'
  | 'design'
  | 'coordination'
  | 'writing'
  | 'operations'
  | 'analysis'
  | 'communication'
  | 'logistics'
  | 'other'

export type ProjectCategory =
  | 'course'
  | 'organization'
  | 'committee'
  | 'research'
  | 'competition'
  | 'internship'
  | 'volunteer'
  | 'personal'
  | 'other'

export type AttestationResponse = 'confirmed' | 'partially-confirmed' | 'disputed'

export interface SolidProfile {
  webId: string
  name: string | null
  podUrls: string[]
}

export interface ResourceAccessSummary {
  isPublicRead: boolean
  agentReadWebIds: string[]
  isComplete: boolean
}

export interface ProjectMember {
  webId: string
  role: string
  joinedAt?: string // YYYY-MM-DD
  name?: string
}

export interface Project {
  id: string
  /** Resource URL on the Solid Pod, e.g. https://<pod>/trace/projects/<id>.ttl */
  uri: string
  /** Thing URI (#it), e.g. https://<pod>/trace/projects/<id>.ttl#it */
  thingUri: string
  /**
   * If this user joined someone else's project, schema:sameAs points to the
   * canonical owner's Project Thing URI (#it) so all team contributions share one Project identity.
   */
  sharedSourceUri?: string
  title: string
  category: ProjectCategory | string
  description: string
  startedAt: string // YYYY-MM-DD
  endedAt?: string // YYYY-MM-DD, optional if ongoing
  role: string
  organizationName?: string
  /** Other team members recorded via schema:member (OrganizationRole) */
  members: ProjectMember[]
  status: ProjectStatus
  visibility: Visibility
  ownerWebId: string
  createdAt: string // ISO 8601 DateTime
  updatedAt: string // ISO 8601 DateTime
  schemaVersion: string
}

export interface Contribution {
  id: string
  /** Resource URL on the Solid Pod, e.g. https://<pod>/trace/contributions/<id>.ttl */
  uri: string
  /** Thing URI (#it), e.g. https://<pod>/trace/contributions/<id>.ttl#it */
  thingUri: string
  /** Thing URI of the parent Project (#it) */
  projectUri: string
  contributorWebId: string
  title: string
  description: string
  category: ContributionCategory
  startedAt: string // YYYY-MM-DD
  endedAt?: string // YYYY-MM-DD
  outputSummary?: string
  /** Thing URIs (#it) of Evidence resources (schema:hasPart) */
  evidenceUris: string[]
  /** Thing URIs (#it) of Attestation resources (schema:review) */
  attestationUris: string[]
  /** Optional URI of the schema:Action task this contribution fulfilled (schema:isBasedOn) */
  taskUri?: string
  status: ContributionStatus
  visibility: Visibility
  createdAt: string
  updatedAt: string
  schemaVersion: string
}

export type EvidenceKind = 'file' | 'link'

export interface Evidence {
  id: string
  /** Resource URL of the metadata .ttl on Solid Pod */
  uri: string
  /** Thing URI (#it) */
  thingUri: string
  kind: EvidenceKind
  /** Thing URI (#it) of parent Contribution */
  contributionUri: string
  /** Binary file URL on Solid Pod (schema:contentUrl on MediaObject) */
  resourceUri?: string
  /** External URL (schema:url on DigitalDocument) */
  externalUrl?: string
  /** File name or human-readable label (schema:name) */
  name: string
  /** MIME type (schema:encodingFormat) */
  mediaType?: string
  /** Human-readable file size on MediaObject (schema:contentSize) */
  contentSize?: string
  /** Hex SHA-256 digest of uploaded binary file (schema:sha256) */
  sha256?: string
  description: string
  uploadedAt: string
  visibility: Visibility
}

export interface Attestation {
  id: string
  /** Resource URL on the attester's Solid Pod */
  uri: string
  /** Thing URI (#it) */
  thingUri: string
  /** Thing URI (#it) of the Contribution being reviewed (schema:itemReviewed) */
  contributionUri: string
  /** Solid WebID of the collaborator (schema:author) */
  attesterWebId: string
  /** Optional resolved display name of the attester */
  attesterName?: string
  response: AttestationResponse
  /** What aspect/scope of the contribution is being confirmed (schema:reviewAspect) */
  scopeDescription: string
  /** Optional comment from collaborator (schema:reviewBody) */
  comment?: string
  createdAt: string
  schemaVersion: string
}

export interface Portfolio {
  id: string
  /** Resource URL on Solid Pod, e.g. https://<pod>/trace/portfolios/<id>.ttl */
  uri: string
  /** Thing URI (#it) */
  thingUri: string
  title: string
  description: string
  ownerWebId: string
  /** Thing URIs (#it) of selected Contributions (schema:hasPart) */
  contributionUris: string[]
  visibility: Visibility
  createdAt: string
  updatedAt: string
  schemaVersion: string
}

export type TaskStatus = 'pending' | 'in-progress' | 'completed'

export interface ProjectTask {
  id: string
  /** Resource URL on assigner's Solid Pod, e.g. https://<pod>/trace/tasks/<id>.ttl */
  uri: string
  /** Thing URI (#it) */
  thingUri: string
  /** Canonical Project Thing URI (#it) (schema:object) */
  projectUri: string
  /** Title of the task (schema:name) */
  title: string
  /** Detailed expectations / instructions (schema:description) */
  description: string
  /** Assigner Solid WebID (schema:agent) */
  assignerWebId: string
  /** Assignee Solid WebID (schema:participant) */
  assigneeWebId: string
  /** Current status mapped to schema:ActionStatusType */
  status: TaskStatus
  /** Assigned timestamp ISO 8601 (schema:startTime) */
  assignedAt: string
  /** Optional due date or completion timestamp ISO 8601 (schema:endTime) */
  dueAt?: string
  /** Optional URI of resulting Contribution schema:CreativeWork (schema:result) */
  resultContributionUri?: string
}

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'
