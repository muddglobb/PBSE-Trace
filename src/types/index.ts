// TypeScript type definitions for TRACE
// All data is stored as Linked Data on the user's Solid Pod.

export type Visibility = 'private' | 'collaborator' | 'shared' | 'public'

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

export type AttestationResponse = 'confirmed' | 'partially-confirmed' | 'disputed'

export interface Project {
  id: string
  title: string
  category: string
  description: string
  startedAt: string          // ISO 8601
  endedAt?: string           // ISO 8601, optional if ongoing
  role: string
  organizationName?: string
  visibility: Visibility
  ownerWebId: string         // Solid WebID of the project owner
  createdAt: string
  updatedAt: string
}

export interface Contribution {
  id: string
  projectId: string
  contributorWebId: string   // Solid WebID of the contributor
  title: string
  description: string
  category: ContributionCategory
  startedAt: string          // ISO 8601
  endedAt?: string           // ISO 8601
  outputSummary?: string
  evidenceReferences: string[]   // URIs pointing to Evidence resources
  attestationReferences: string[] // URIs pointing to Attestation resources
  createdAt: string
  updatedAt: string
  visibility: Visibility
  schemaVersion: string      // e.g. "1.0"
}

export interface Evidence {
  id: string
  contributionId: string
  resourceUri?: string       // URI of a resource on a Solid Pod
  externalUrl?: string       // External URL (GitHub, Figma, etc.)
  fileName?: string          // For uploaded files
  mediaType?: string         // MIME type
  description: string
  uploadedAt: string
  visibility: Visibility
}

export interface Attestation {
  id: string
  contributionUri: string    // URI of the Contribution being attested
  attesterWebId: string      // Solid WebID of the attester
  response: AttestationResponse
  scopeDescription: string   // What aspect of the contribution the attester can confirm
  comment?: string
  createdAt: string
  schemaVersion: string      // e.g. "1.0"
}
