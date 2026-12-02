/**
 * Pure https://schema.org JSON-LD Serializers
 *
 * Produces standards-compliant JSON-LD documents verifiable directly at
 * https://validator.schema.org/ with zero custom vocabulary terms.
 */

import type { Attestation, Contribution, Evidence, Portfolio, Project, ProjectTask } from '@/types'
import { buildTemporalCoverage } from '@/lib/utils'

const SCHEMA_CONTEXT = 'https://schema.org'

export function projectToJsonLd(project: Project) {
  return {
    '@context': SCHEMA_CONTEXT,
    '@type': 'DigitalDocument',
    '@id': `${project.uri}#doc`,
    dateCreated: project.createdAt,
    dateModified: project.updatedAt,
    creativeWorkStatus: project.status,
    schemaVersion: project.schemaVersion,
    audience: {
      '@type': 'Audience',
      audienceType: project.visibility,
    },
    mainEntity: {
      '@type': 'Project',
      '@id': project.thingUri,
      ...(project.sharedSourceUri ? { sameAs: project.sharedSourceUri } : {}),
      identifier: project.id,
      name: project.title,
      description: project.description,
      keywords: project.category,
      foundingDate: project.startedAt,
      ...(project.endedAt ? { dissolutionDate: project.endedAt } : {}),
      founder: {
        '@type': 'Person',
        '@id': project.ownerWebId,
      },
      ...(project.organizationName
        ? {
            parentOrganization: {
              '@type': 'Organization',
              name: project.organizationName,
            },
          }
        : {}),
      member: [
        {
          '@type': 'OrganizationRole',
          roleName: project.role,
          startDate: project.startedAt,
          ...(project.endedAt ? { endDate: project.endedAt } : {}),
          member: {
            '@type': 'Person',
            '@id': project.ownerWebId,
          },
        },
        ...project.members.map((m) => ({
          '@type': 'OrganizationRole',
          roleName: m.role,
          ...(m.joinedAt ? { startDate: m.joinedAt } : {}),
          member: {
            '@type': 'Person',
            '@id': m.webId,
          },
        })),
      ],
    },
  }
}

export function evidenceToJsonLd(evidence: Evidence) {
  if (evidence.kind === 'file') {
    return {
      '@context': SCHEMA_CONTEXT,
      '@type': 'MediaObject',
      '@id': evidence.thingUri,
      identifier: evidence.id,
      name: evidence.name,
      description: evidence.description,
      ...(evidence.resourceUri ? { contentUrl: evidence.resourceUri } : {}),
      ...(evidence.mediaType ? { encodingFormat: evidence.mediaType } : {}),
      ...(evidence.contentSize ? { contentSize: evidence.contentSize } : {}),
      ...(evidence.sha256 ? { sha256: evidence.sha256 } : {}),
      uploadDate: evidence.uploadedAt,
      dateCreated: evidence.uploadedAt,
      isPartOf: evidence.contributionUri,
      audience: {
        '@type': 'Audience',
        audienceType: evidence.visibility,
      },
    }
  }

  return {
    '@context': SCHEMA_CONTEXT,
    '@type': 'DigitalDocument',
    '@id': evidence.thingUri,
    identifier: evidence.id,
    name: evidence.name,
    description: evidence.description,
    ...(evidence.externalUrl ? { url: evidence.externalUrl } : {}),
    dateCreated: evidence.uploadedAt,
    isPartOf: evidence.contributionUri,
    audience: {
      '@type': 'Audience',
      audienceType: evidence.visibility,
    },
  }
}

const ATTESTATION_LABELS: Record<Attestation['response'], string> = {
  confirmed: 'Peer-confirmed',
  'partially-confirmed': 'Partially confirmed',
  disputed: 'Disputed',
}

export function attestationToJsonLd(attestation: Attestation) {
  return {
    '@context': SCHEMA_CONTEXT,
    '@type': 'Review',
    '@id': attestation.thingUri,
    identifier: attestation.id,
    itemReviewed: attestation.contributionUri,
    author: {
      '@type': 'Person',
      '@id': attestation.attesterWebId,
      ...(attestation.attesterName ? { name: attestation.attesterName } : {}),
    },
    reviewAspect: attestation.scopeDescription,
    ...(attestation.comment ? { reviewBody: attestation.comment } : {}),
    reviewRating: {
      '@type': 'Rating',
      ratingValue: attestation.response,
      alternateName: ATTESTATION_LABELS[attestation.response],
      ratingExplanation: attestation.scopeDescription,
    },
    dateCreated: attestation.createdAt,
    schemaVersion: attestation.schemaVersion,
  }
}

export function contributionToJsonLd(
  contribution: Contribution,
  options?: {
    project?: Project
    evidences?: Evidence[]
    attestations?: Attestation[]
  }
) {
  return {
    '@context': SCHEMA_CONTEXT,
    '@type': 'CreativeWork',
    '@id': contribution.thingUri,
    identifier: contribution.id,
    name: contribution.title,
    description: contribution.description,
    ...(contribution.outputSummary ? { abstract: contribution.outputSummary } : {}),
    author: {
      '@type': 'Person',
      '@id': contribution.contributorWebId,
    },
    about: options?.project
      ? {
          '@type': 'Project',
          '@id': options.project.thingUri,
          name: options.project.title,
        }
      : {
          '@type': 'Project',
          '@id': contribution.projectUri,
        },
    keywords: contribution.category,
    temporalCoverage: buildTemporalCoverage(contribution.startedAt, contribution.endedAt),
    ...(contribution.taskUri ? { isBasedOn: contribution.taskUri } : {}),
    ...(options?.evidences && options.evidences.length > 0
      ? {
          hasPart: options.evidences.map((ev) => {
            const { '@context': _ctx, ...rest } = evidenceToJsonLd(ev)
            return rest
          }),
        }
      : contribution.evidenceUris.length > 0
        ? { hasPart: contribution.evidenceUris }
        : {}),
    ...(options?.attestations && options.attestations.length > 0
      ? {
          review: options.attestations.map((att) => {
            const { '@context': _ctx, ...rest } = attestationToJsonLd(att)
            return rest
          }),
        }
      : contribution.attestationUris.length > 0
        ? { review: contribution.attestationUris }
        : {}),
    creativeWorkStatus: contribution.status,
    dateCreated: contribution.createdAt,
    dateModified: contribution.updatedAt,
    schemaVersion: contribution.schemaVersion,
    audience: {
      '@type': 'Audience',
      audienceType: contribution.visibility,
    },
  }
}

export function portfolioToJsonLd(
  portfolio: Portfolio,
  contributions?: Contribution[]
) {
  return {
    '@context': SCHEMA_CONTEXT,
    '@type': 'Collection',
    '@id': portfolio.thingUri,
    identifier: portfolio.id,
    name: portfolio.title,
    description: portfolio.description,
    author: {
      '@type': 'Person',
      '@id': portfolio.ownerWebId,
    },
    hasPart: contributions
      ? contributions.map((c) => {
          const { '@context': _ctx, ...rest } = contributionToJsonLd(c)
          return rest
        })
      : portfolio.contributionUris,
    dateCreated: portfolio.createdAt,
    dateModified: portfolio.updatedAt,
    schemaVersion: portfolio.schemaVersion,
    audience: {
      '@type': 'Audience',
      audienceType: portfolio.visibility,
    },
  }
}

const TASK_STATUS_TO_SCHEMA: Record<ProjectTask['status'], string> = {
  pending: 'https://schema.org/PotentialActionStatus',
  'in-progress': 'https://schema.org/ActiveActionStatus',
  completed: 'https://schema.org/CompletedActionStatus',
}

export function taskToJsonLd(task: ProjectTask) {
  return {
    '@context': SCHEMA_CONTEXT,
    '@type': 'Action',
    '@id': task.thingUri,
    identifier: task.id,
    name: task.title,
    description: task.description,
    agent: {
      '@type': 'Person',
      '@id': task.assignerWebId,
    },
    participant: {
      '@type': 'Person',
      '@id': task.assigneeWebId,
    },
    object: {
      '@type': 'Project',
      '@id': task.projectUri,
    },
    actionStatus: TASK_STATUS_TO_SCHEMA[task.status],
    startTime: task.assignedAt,
    ...(task.dueAt ? { endTime: task.dueAt } : {}),
    ...(task.resultContributionUri
      ? {
          result: {
            '@type': 'CreativeWork',
            '@id': task.resultContributionUri,
          },
        }
      : {}),
  }
}

export function exportAllToJsonLd(data: {
  webId: string
  profileName?: string | null
  projects: Project[]
  contributions: Contribution[]
  evidences: Evidence[]
  portfolios: Portfolio[]
}) {
  return {
    '@context': SCHEMA_CONTEXT,
    '@type': 'Collection',
    name: 'TRACE Personal Contribution Archive',
    author: {
      '@type': 'Person',
      '@id': data.webId,
      ...(data.profileName ? { name: data.profileName } : {}),
    },
    dateCreated: new Date().toISOString(),
    hasPart: [
      ...data.projects.map((p) => {
        const { '@context': _ctx, ...rest } = projectToJsonLd(p)
        return rest
      }),
      ...data.contributions.map((c) => {
        const { '@context': _ctx, ...rest } = contributionToJsonLd(c)
        return rest
      }),
      ...data.evidences.map((e) => {
        const { '@context': _ctx, ...rest } = evidenceToJsonLd(e)
        return rest
      }),
      ...data.portfolios.map((pf) => {
        const { '@context': _ctx, ...rest } = portfolioToJsonLd(pf)
        return rest
      }),
    ],
  }
}
