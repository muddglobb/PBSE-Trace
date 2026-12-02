import { describe, expect, it } from 'vitest'
import { getPropertyAll, getThingAll, solidDatasetAsTurtle, type SolidDataset } from '@inrupt/solid-client'
import { RDF, SCHEMA, SCHEMA_NS, SCHEMA_VERSION } from '@/lib/vocab'
import { projectToDataset, datasetToProject } from '@/services/projectService'
import { contributionToDataset, datasetToContribution } from '@/services/contributionService'
import { evidenceToDataset, datasetToEvidence } from '@/services/evidenceService'
import { attestationToDataset, datasetToAttestation } from '@/services/attestationService'
import { portfolioToDataset, datasetToPortfolio } from '@/services/portfolioService'
import {
  datasetToProjectFeed,
  projectFeedToDataset,
  type ProjectFeedData,
} from '@/services/projectFeedService'
import {
  attestationToJsonLd,
  contributionToJsonLd,
  evidenceToJsonLd,
  portfolioToJsonLd,
  projectToJsonLd,
} from '@/lib/jsonld'
import {
  contributionInputSchema,
  externalEvidenceInputSchema,
  projectInputSchema,
  webIdSchema,
} from '@/lib/validation'
import { isSafeHttpUrl, isSafeInternalPath } from '@/lib/utils'
import type { Attestation, Contribution, Evidence, Portfolio, Project } from '@/types'

/**
 * Verifies that every single predicate in a SolidDataset is strictly either
 * rdf:type or an https://schema.org/ IRI (zero custom ontology predicates).
 */
function assertPureSchemaOrgDataset(dataset: SolidDataset) {
  const things = getThingAll(dataset)
  expect(things.length).toBeGreaterThan(0)
  for (const thing of things) {
    const predicates = getPropertyAll(thing)
    for (const pred of predicates) {
      const isAllowed = pred === RDF.type || pred.startsWith(SCHEMA_NS)
      expect(isAllowed, `Unexpected non-Schema.org predicate: ${pred}`).toBe(true)
    }
  }
}

describe('TRACE 100% https://schema.org/ Vocabulary & RDF Mapping', () => {
  it('uses canonical https://schema.org/ namespace for all SCHEMA constants', () => {
    for (const [key, iri] of Object.entries(SCHEMA)) {
      expect(iri.startsWith('https://schema.org/'), `${key} must start with https://schema.org/`).toBe(true)
      expect(iri.includes('http://schema.org/')).toBe(false)
    }
  })

  it('round-trips Project <-> schema:Project + schema:DigitalDocument + schema:OrganizationRole', async () => {
    const project: Project = {
      id: 'proj-001',
      uri: 'https://nara.pod.example/trace/projects/proj-001.ttl',
      thingUri: 'https://nara.pod.example/trace/projects/proj-001.ttl#it',
      sharedSourceUri: 'https://ketua.pod.example/trace/projects/master-001.ttl#it',
      title: 'Seminar Teknologi Kampus 2026',
      category: 'committee',
      description: 'Seminar tahunan mahasiswa membahas teknologi web terdesentralisasi.',
      startedAt: '2026-07-01',
      endedAt: '2026-09-30',
      role: 'Koordinator Registrasi',
      organizationName: 'BEM Fakultas Ilmu Komputer',
      members: [
        {
          webId: 'https://budi.pod.example/profile/card#me',
          role: 'Divisi Acara',
          joinedAt: '2026-07-05',
        },
      ],
      status: 'Active',
      visibility: 'collaborator',
      ownerWebId: 'https://nara.pod.example/profile/card#me',
      createdAt: '2026-07-01T08:00:00.000Z',
      updatedAt: '2026-07-02T09:30:00.000Z',
      schemaVersion: SCHEMA_VERSION,
    }

    const ds = projectToDataset(project)
    assertPureSchemaOrgDataset(ds)

    const turtle = await solidDatasetAsTurtle(ds)
    expect(turtle).toContain('@prefix schema: <https://schema.org/>.')
    expect(turtle).toContain('a schema:Project')
    expect(turtle).toContain('a schema:OrganizationRole')
    expect(turtle).toContain('a schema:DigitalDocument')
    expect(turtle).toContain('schema:sameAs')
    expect(turtle).not.toContain('http://schema.org/')

    const parsed = datasetToProject(ds, project.uri)
    expect(parsed).toEqual(project)

    const jsonld = projectToJsonLd(project)
    expect(jsonld['@context']).toBe('https://schema.org')
    expect(jsonld['@type']).toBe('DigitalDocument')
    expect(jsonld.mainEntity['@type']).toBe('Project')
    expect(jsonld.mainEntity.sameAs).toBe(project.sharedSourceUri)
    expect(Array.isArray(jsonld.mainEntity.member)).toBe(true)
    expect(jsonld.mainEntity.member).toHaveLength(2)
  })

  it('round-trips Contribution <-> schema:CreativeWork with temporalCoverage, hasPart, and review', async () => {
    const contribution: Contribution = {
      id: 'contrib-001',
      uri: 'https://nara.pod.example/trace/contributions/contrib-001.ttl',
      thingUri: 'https://nara.pod.example/trace/contributions/contrib-001.ttl#it',
      projectUri: 'https://nara.pod.example/trace/projects/proj-001.ttl#it',
      contributorWebId: 'https://nara.pod.example/profile/card#me',
      title: 'Merancang alur registrasi workshop',
      description: 'Membuat form pendaftaran, menstrukturkan data peserta, dan menguji email konfirmasi.',
      category: 'operations',
      startedAt: '2026-08-01',
      endedAt: '2026-08-12',
      outputSummary: 'Form registrasi aktif dan rekap 184 peserta.',
      evidenceUris: ['https://nara.pod.example/trace/evidence/ev-001.ttl#it'],
      attestationUris: ['https://lead.pod.example/trace/attestations/att-001.ttl#it'],
      status: 'Recorded',
      visibility: 'collaborator',
      createdAt: '2026-08-12T10:00:00.000Z',
      updatedAt: '2026-08-12T11:00:00.000Z',
      schemaVersion: SCHEMA_VERSION,
    }

    const ds = contributionToDataset(contribution)
    assertPureSchemaOrgDataset(ds)

    const turtle = await solidDatasetAsTurtle(ds)
    expect(turtle).toContain('@prefix schema: <https://schema.org/>.')
    expect(turtle).toContain('a schema:CreativeWork')
    expect(turtle).toContain('2026-08-01/2026-08-12')

    const parsed = datasetToContribution(ds, contribution.uri)
    expect(parsed).toEqual(contribution)

    const jsonld = contributionToJsonLd(contribution)
    expect(jsonld['@context']).toBe('https://schema.org')
    expect(jsonld['@type']).toBe('CreativeWork')
    expect(jsonld.temporalCoverage).toBe('2026-08-01/2026-08-12')
  })

  it('round-trips Evidence (MediaObject file & DigitalDocument link)', async () => {
    const fileEvidence: Evidence = {
      id: 'ev-file-1',
      uri: 'https://nara.pod.example/trace/evidence/ev-file-1.ttl',
      thingUri: 'https://nara.pod.example/trace/evidence/ev-file-1.ttl#it',
      kind: 'file',
      contributionUri: 'https://nara.pod.example/trace/contributions/contrib-001.ttl#it',
      resourceUri: 'https://nara.pod.example/trace/evidence/files/ev-file-1-rekap.pdf',
      name: 'rekap.pdf',
      mediaType: 'application/pdf',
      description: 'Rekap kehadiran peserta workshop (disensor).',
      uploadedAt: '2026-08-12T10:05:00.000Z',
      visibility: 'private',
    }

    const fileDs = evidenceToDataset(fileEvidence)
    assertPureSchemaOrgDataset(fileDs)
    expect(datasetToEvidence(fileDs, fileEvidence.uri)).toEqual(fileEvidence)
    expect(evidenceToJsonLd(fileEvidence)['@type']).toBe('MediaObject')

    const linkEvidence: Evidence = {
      id: 'ev-link-1',
      uri: 'https://nara.pod.example/trace/evidence/ev-link-1.ttl',
      thingUri: 'https://nara.pod.example/trace/evidence/ev-link-1.ttl#it',
      kind: 'link',
      contributionUri: 'https://nara.pod.example/trace/contributions/contrib-001.ttl#it',
      externalUrl: 'https://github.com/example/workshop-registration',
      name: 'Repositori Form Registrasi',
      description: 'Kode sumber dan dokumentasi alur registrasi.',
      uploadedAt: '2026-08-12T10:10:00.000Z',
      visibility: 'public',
    }

    const linkDs = evidenceToDataset(linkEvidence)
    assertPureSchemaOrgDataset(linkDs)
    expect(datasetToEvidence(linkDs, linkEvidence.uri)).toEqual(linkEvidence)
    expect(evidenceToJsonLd(linkEvidence)['@type']).toBe('DigitalDocument')
  })

  it('round-trips Attestation <-> schema:Review + schema:Rating without numeric scores', async () => {
    const attestation: Attestation = {
      id: 'att-001',
      uri: 'https://lead.pod.example/trace/attestations/att-001.ttl',
      thingUri: 'https://lead.pod.example/trace/attestations/att-001.ttl#it',
      contributionUri: 'https://nara.pod.example/trace/contributions/contrib-001.ttl#it',
      attesterWebId: 'https://lead.pod.example/profile/card#me',
      response: 'confirmed',
      scopeDescription: 'Saya ketua acara yang meninjau form pendaftaran dan rekap peserta.',
      comment: 'Alur registrasi berjalan lancar pada hari pelaksanaan.',
      createdAt: '2026-08-14T15:00:00.000Z',
      schemaVersion: SCHEMA_VERSION,
    }

    const ds = attestationToDataset(attestation)
    assertPureSchemaOrgDataset(ds)

    const turtle = await solidDatasetAsTurtle(ds)
    expect(turtle).toContain('@prefix schema: <https://schema.org/>.')
    expect(turtle).toContain('a schema:Review')
    expect(turtle).toContain('a schema:Rating')

    const parsed = datasetToAttestation(ds, attestation.uri)
    expect(parsed).toEqual(attestation)

    const jsonld = attestationToJsonLd(attestation)
    expect(jsonld['@type']).toBe('Review')
    expect(jsonld.reviewRating.ratingValue).toBe('confirmed')
    expect(jsonld.reviewRating.alternateName).toBe('Peer-confirmed')
  })

  it('round-trips Portfolio <-> schema:Collection', async () => {
    const portfolio: Portfolio = {
      id: 'pf-001',
      uri: 'https://nara.pod.example/trace/portfolios/pf-001.ttl',
      thingUri: 'https://nara.pod.example/trace/portfolios/pf-001.ttl#it',
      title: 'Portofolio Magang 2026',
      description: 'Kumpulan kontribusi terpilih selama semester 5.',
      ownerWebId: 'https://nara.pod.example/profile/card#me',
      contributionUris: ['https://nara.pod.example/trace/contributions/contrib-001.ttl#it'],
      visibility: 'public',
      createdAt: '2026-09-01T12:00:00.000Z',
      updatedAt: '2026-09-01T12:00:00.000Z',
      schemaVersion: SCHEMA_VERSION,
    }

    const ds = portfolioToDataset(portfolio)
    assertPureSchemaOrgDataset(ds)
    expect(datasetToPortfolio(ds, portfolio.uri)).toEqual(portfolio)

    const jsonld = portfolioToJsonLd(portfolio)
    expect(jsonld['@type']).toBe('Collection')
    expect(jsonld.hasPart).toEqual(portfolio.contributionUris)
  })

  it('round-trips Per-Project Team Feed <-> schema:Collection (100% Schema.org)', async () => {
    const feed: ProjectFeedData = {
      uri: 'https://budi.pod.example/trace/projects/feed-proj-001.ttl',
      canonicalProjectId: 'proj-001',
      canonicalProjectUri: 'https://nara.pod.example/trace/projects/proj-001.ttl#it',
      authorWebId: 'https://budi.pod.example/profile/card#me',
      contributionUris: ['https://budi.pod.example/trace/contributions/c-budi-1.ttl#it'],
      updatedAt: '2026-09-02T10:00:00.000Z',
    }

    const ds = projectFeedToDataset(feed)
    assertPureSchemaOrgDataset(ds)

    const turtle = await solidDatasetAsTurtle(ds)
    expect(turtle).toContain('@prefix schema: <https://schema.org/>.')
    expect(turtle).toContain('a schema:Collection')

    expect(datasetToProjectFeed(ds, feed.uri)).toEqual(feed)
  })

  it('validates user inputs with Zod before writing to Solid Pod', () => {
    const invalidDateProject = projectInputSchema.safeParse({
      title: 'Test',
      category: 'course',
      description: 'Deskripsi yang cukup panjang',
      startedAt: '2026-09-10',
      endedAt: '2026-09-01',
      role: 'Developer',
      visibility: 'private',
    })
    expect(invalidDateProject.success).toBe(false)

    const invalidContrib = contributionInputSchema.safeParse({
      projectUri: 'not-a-url',
      title: 'ab',
      description: 'pendek',
      category: 'development',
      startedAt: '2026-08-01',
    })
    expect(invalidContrib.success).toBe(false)

    expect(
      externalEvidenceInputSchema.safeParse({
        name: 'Repo',
        externalUrl: 'javascript:alert(1)',
        description: 'XSS attempt',
      }).success
    ).toBe(false)

    expect(webIdSchema.safeParse('https://nara.solidcommunity.net/profile/card#me').success).toBe(true)
    expect(webIdSchema.safeParse('bukan-webid').success).toBe(false)
  })

  it('rejects unsafe external URL schemes and open-redirect return paths', () => {
    expect(isSafeHttpUrl('https://solidcommunity.net')).toBe(true)
    expect(isSafeHttpUrl('http://localhost:3000')).toBe(true)
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false)
    expect(isSafeHttpUrl('data:text/html,<script>alert(1)</script>')).toBe(false)

    const maliciousEvidence: Evidence = {
      id: 'ev-xss',
      uri: 'https://evil.pod.example/trace/evidence/ev-xss.ttl',
      thingUri: 'https://evil.pod.example/trace/evidence/ev-xss.ttl#it',
      kind: 'link',
      contributionUri: 'https://evil.pod.example/trace/contributions/c1.ttl#it',
      externalUrl: 'javascript:alert(document.domain)',
      name: 'Malicious Link',
      description: 'Crafted outside TRACE UI',
      uploadedAt: '2026-08-12T10:10:00.000Z',
      visibility: 'public',
    }
    const parsedMalicious = datasetToEvidence(
      evidenceToDataset(maliciousEvidence),
      maliciousEvidence.uri
    )
    expect(parsedMalicious?.externalUrl).toBeUndefined()

    expect(isSafeInternalPath('/projects/join?uri=https%3A%2F%2Fpod.example')).toBe(true)
    expect(isSafeInternalPath('//evil.example')).toBe(false)
    expect(isSafeInternalPath('/\\evil.example')).toBe(false)
    expect(isSafeInternalPath('/\tevil.example')).toBe(false)
    expect(isSafeInternalPath('https://evil.example')).toBe(false)
  })
})
