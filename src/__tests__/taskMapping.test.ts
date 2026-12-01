import { describe, expect, it } from 'vitest'
import {
  getPropertyAll,
  getThingAll,
  solidDatasetAsTurtle,
  type SolidDataset,
} from '@inrupt/solid-client'
import { RDF, SCHEMA, SCHEMA_NS, SCHEMA_VERSION } from '@/lib/vocab'
import {
  datasetToTask,
  datasetToTaskIndex,
  taskIndexToDataset,
  taskToDataset,
  type ProjectTaskIndexData,
} from '@/services/taskService'
import {
  contributionToDataset,
  datasetToContribution,
} from '@/services/contributionService'
import {
  attestationToDataset,
  validateAttestationForContribution,
} from '@/services/attestationService'
import { computeSafeRevokeContributionUris } from '@/services/portfolioService'
import {
  computeSha256Hex,
  datasetToEvidence,
  evidenceToDataset,
} from '@/services/evidenceService'
import {
  contributionToJsonLd,
  evidenceToJsonLd,
  taskToJsonLd,
} from '@/lib/jsonld'
import { taskInputSchema } from '@/lib/validation'
import type { Attestation, Contribution, Evidence, Portfolio, ProjectTask } from '@/types'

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

function makeMockTurtleFetch(turtle: string, url: string): typeof fetch {
  return (async () =>
    new Response(turtle, {
      status: 200,
      headers: {
        'Content-Type': 'text/turtle',
        'Content-Location': url,
      },
    })) as unknown as typeof fetch
}

describe('D1–D5: Task Delegation, Attestation Hardening, Portfolio Overlap & File Integrity', () => {
  it('D1: round-trips ProjectTask <-> schema:Action across all ActionStatusType states', async () => {
    const baseTask: ProjectTask = {
      id: 'task-001',
      uri: 'https://nara.pod.example/trace/tasks/task-001.ttl',
      thingUri: 'https://nara.pod.example/trace/tasks/task-001.ttl#it',
      projectUri: 'https://nara.pod.example/trace/projects/proj-001.ttl#it',
      title: 'Buat desain poster seminar kampus',
      description: 'Poster ukuran A3 dengan jadwal pembicara dan QR pendaftaran.',
      assignerWebId: 'https://nara.pod.example/profile/card#me',
      assigneeWebId: 'https://budi.pod.example/profile/card#me',
      status: 'pending',
      assignedAt: '2026-08-01T09:00:00.000Z',
      dueAt: '2026-08-10',
    }

    const pendingDs = taskToDataset(baseTask)
    assertPureSchemaOrgDataset(pendingDs)
    const pendingTurtle = await solidDatasetAsTurtle(pendingDs)
    expect(pendingTurtle).toContain('@prefix schema: <https://schema.org/>.')
    expect(pendingTurtle).toContain('a schema:Action')
    expect(pendingTurtle).toContain('schema:PotentialActionStatus')
    expect(pendingTurtle).not.toContain('http://schema.org/')
    expect(datasetToTask(pendingDs, baseTask.uri)).toEqual(baseTask)

    const activeTask: ProjectTask = { ...baseTask, status: 'in-progress' }
    const activeDs = taskToDataset(activeTask)
    assertPureSchemaOrgDataset(activeDs)
    expect(await solidDatasetAsTurtle(activeDs)).toContain('schema:ActiveActionStatus')
    expect(datasetToTask(activeDs, activeTask.uri)).toEqual(activeTask)

    const completedTask: ProjectTask = {
      ...baseTask,
      status: 'completed',
      resultContributionUri: 'https://budi.pod.example/trace/contributions/c-001.ttl#it',
    }
    const completedDs = taskToDataset(completedTask)
    assertPureSchemaOrgDataset(completedDs)
    const completedTurtle = await solidDatasetAsTurtle(completedDs)
    expect(completedTurtle).toContain('schema:CompletedActionStatus')
    expect(completedTurtle).toContain('schema:result')
    expect(datasetToTask(completedDs, completedTask.uri)).toEqual(completedTask)

    const jsonld = taskToJsonLd(completedTask)
    expect(jsonld['@context']).toBe('https://schema.org')
    expect(jsonld['@type']).toBe('Action')
    expect(jsonld.actionStatus).toBe(SCHEMA.CompletedActionStatus)
    expect(jsonld.result).toEqual({
      '@type': 'CreativeWork',
      '@id': completedTask.resultContributionUri,
    })
  })

  it('D1: round-trips ProjectTaskIndex <-> schema:Collection (100% Schema.org)', async () => {
    const index: ProjectTaskIndexData = {
      uri: 'https://nara.pod.example/trace/projects/tasks-proj-001.ttl',
      canonicalProjectId: 'proj-001',
      canonicalProjectUri: 'https://nara.pod.example/trace/projects/proj-001.ttl#it',
      authorWebId: 'https://nara.pod.example/profile/card#me',
      taskUris: [
        'https://nara.pod.example/trace/tasks/task-001.ttl#it',
        'https://nara.pod.example/trace/tasks/task-002.ttl#it',
      ],
      updatedAt: '2026-08-05T14:00:00.000Z',
    }

    const ds = taskIndexToDataset(index)
    assertPureSchemaOrgDataset(ds)
    const turtle = await solidDatasetAsTurtle(ds)
    expect(turtle).toContain('@prefix schema: <https://schema.org/>.')
    expect(turtle).toContain('a schema:Collection')
    expect(datasetToTaskIndex(ds, index.uri)).toEqual(index)
  })

  it('D1: round-trips Contribution with taskUri via schema:isBasedOn', async () => {
    const contribution: Contribution = {
      id: 'contrib-task-1',
      uri: 'https://budi.pod.example/trace/contributions/contrib-task-1.ttl',
      thingUri: 'https://budi.pod.example/trace/contributions/contrib-task-1.ttl#it',
      projectUri: 'https://nara.pod.example/trace/projects/proj-001.ttl#it',
      taskUri: 'https://nara.pod.example/trace/tasks/task-001.ttl#it',
      contributorWebId: 'https://budi.pod.example/profile/card#me',
      title: 'Selesai desain poster seminar A3',
      description: 'Mendesain poster seminar final dengan QR registrasi aktif dan ekspor siap cetak.',
      category: 'design',
      startedAt: '2026-08-01',
      endedAt: '2026-08-08',
      outputSummary: 'File poster A3 PNG & PDF terverifikasi panitia.',
      evidenceUris: [],
      attestationUris: [],
      status: 'Recorded',
      visibility: 'collaborator',
      createdAt: '2026-08-08T10:00:00.000Z',
      updatedAt: '2026-08-08T10:00:00.000Z',
      schemaVersion: SCHEMA_VERSION,
    }

    const ds = contributionToDataset(contribution)
    assertPureSchemaOrgDataset(ds)
    const turtle = await solidDatasetAsTurtle(ds)
    expect(turtle).toContain('schema:isBasedOn')
    expect(datasetToContribution(ds, contribution.uri)).toEqual(contribution)

    const jsonld = contributionToJsonLd(contribution)
    expect(jsonld.isBasedOn).toBe(contribution.taskUri)
  })

  it('D1: validates task inputs with Zod before writing to Solid Pod', () => {
    expect(
      taskInputSchema.safeParse({
        title: 'Desain poster seminar',
        description: 'Buat poster ukuran A3 lengkap dengan jadwal dan QR registrasi.',
        assigneeWebId: 'https://budi.pod.example/profile/card#me',
        dueAt: '2026-08-10',
      }).success
    ).toBe(true)

    expect(
      taskInputSchema.safeParse({
        title: 'ab',
        description: 'pendek',
        assigneeWebId: 'not-a-webid',
      }).success
    ).toBe(false)
  })

  it('D3: strictly validates remote schema:Review before linking to a contribution', async () => {
    const targetContribUri = 'https://nara.pod.example/trace/contributions/c-1.ttl#it'
    const validAtt: Attestation = {
      id: 'att-valid',
      uri: 'https://budi.pod.example/trace/attestations/att-valid.ttl',
      thingUri: 'https://budi.pod.example/trace/attestations/att-valid.ttl#it',
      contributionUri: targetContribUri,
      attesterWebId: 'https://budi.pod.example/profile/card#me',
      response: 'confirmed',
      scopeDescription: 'Saya meninjau langsung hasil kerja di repositori tim.',
      createdAt: '2026-08-15T10:00:00.000Z',
      schemaVersion: SCHEMA_VERSION,
    }

    const validTurtle = await solidDatasetAsTurtle(attestationToDataset(validAtt))
    const verified = await validateAttestationForContribution(
      validAtt.uri,
      targetContribUri,
      makeMockTurtleFetch(validTurtle, validAtt.uri)
    )
    expect(verified.id).toBe('att-valid')
    expect(verified.response).toBe('confirmed')

    // Rejects when itemReviewed points to a different contribution
    await expect(
      validateAttestationForContribution(
        validAtt.uri,
        'https://nara.pod.example/trace/contributions/c-OTHER.ttl#it',
        makeMockTurtleFetch(validTurtle, validAtt.uri)
      )
    ).rejects.toThrow(/itemReviewed/i)

    // Rejects when resource is not a schema:Review (e.g., a schema:Action task)
    const taskTurtle = await solidDatasetAsTurtle(
      taskToDataset({
        id: 'fake-task',
        uri: 'https://budi.pod.example/trace/tasks/fake.ttl',
        thingUri: 'https://budi.pod.example/trace/tasks/fake.ttl#it',
        projectUri: 'https://nara.pod.example/trace/projects/p-1.ttl#it',
        title: 'Bukan review',
        description: 'Ini adalah tugas, bukan review.',
        assignerWebId: 'https://budi.pod.example/profile/card#me',
        assigneeWebId: 'https://nara.pod.example/profile/card#me',
        status: 'pending',
        assignedAt: '2026-08-01T00:00:00.000Z',
      })
    )
    await expect(
      validateAttestationForContribution(
        'https://budi.pod.example/trace/tasks/fake.ttl',
        targetContribUri,
        makeMockTurtleFetch(taskTurtle, 'https://budi.pod.example/trace/tasks/fake.ttl')
      )
    ).rejects.toThrow(/schema:Review/i)
  })

  it('D4: preserves shared contribution ACLs when revoking one of two overlapping public portfolios', () => {
    const pfA: Portfolio = {
      id: 'pf-a',
      uri: 'https://nara.pod.example/trace/portfolios/pf-a.ttl',
      thingUri: 'https://nara.pod.example/trace/portfolios/pf-a.ttl#it',
      title: 'Portofolio Beasiswa',
      description: 'Untuk beasiswa',
      ownerWebId: 'https://nara.pod.example/profile/card#me',
      contributionUris: [
        'https://nara.pod.example/trace/contributions/c-shared.ttl#it',
        'https://nara.pod.example/trace/contributions/c-only-a.ttl#it',
      ],
      visibility: 'public',
      createdAt: '2026-09-01T00:00:00.000Z',
      updatedAt: '2026-09-01T00:00:00.000Z',
      schemaVersion: SCHEMA_VERSION,
    }

    const pfB: Portfolio = {
      id: 'pf-b',
      uri: 'https://nara.pod.example/trace/portfolios/pf-b.ttl',
      thingUri: 'https://nara.pod.example/trace/portfolios/pf-b.ttl#it',
      title: 'Portofolio Magang',
      description: 'Untuk magang',
      ownerWebId: 'https://nara.pod.example/profile/card#me',
      contributionUris: [
        'https://nara.pod.example/trace/contributions/c-shared.ttl#it',
      ],
      visibility: 'public',
      createdAt: '2026-09-02T00:00:00.000Z',
      updatedAt: '2026-09-02T00:00:00.000Z',
      schemaVersion: SCHEMA_VERSION,
    }

    const pfPrivate: Portfolio = {
      ...pfB,
      id: 'pf-priv',
      uri: 'https://nara.pod.example/trace/portfolios/pf-priv.ttl',
      thingUri: 'https://nara.pod.example/trace/portfolios/pf-priv.ttl#it',
      contributionUris: ['https://nara.pod.example/trace/contributions/c-only-a.ttl#it'],
      visibility: 'private',
    }

    const safeToRevoke = computeSafeRevokeContributionUris(pfA, [pfA, pfB, pfPrivate])
    expect(safeToRevoke).toEqual([
      'https://nara.pod.example/trace/contributions/c-only-a.ttl#it',
    ])
  })

  it('D5: computes SHA-256 hex digest and round-trips MediaObject contentSize & sha256', async () => {
    const bytes = new TextEncoder().encode('TRACE-evidence-check')
    const digest = await computeSha256Hex(bytes)
    expect(digest).toMatch(/^[0-9a-f]{64}$/)

    const fileEvidence: Evidence = {
      id: 'ev-hash-1',
      uri: 'https://nara.pod.example/trace/evidence/ev-hash-1.ttl',
      thingUri: 'https://nara.pod.example/trace/evidence/ev-hash-1.ttl#it',
      kind: 'file',
      contributionUri: 'https://nara.pod.example/trace/contributions/c-1.ttl#it',
      resourceUri: 'https://nara.pod.example/trace/evidence/files/ev-hash-1-report.pdf',
      name: 'report.pdf',
      mediaType: 'application/pdf',
      contentSize: '20 B',
      sha256: digest,
      description: 'Laporan akhir dengan integritas SHA-256.',
      uploadedAt: '2026-08-20T10:00:00.000Z',
      visibility: 'private',
    }

    const ds = evidenceToDataset(fileEvidence)
    assertPureSchemaOrgDataset(ds)
    const turtle = await solidDatasetAsTurtle(ds)
    expect(turtle).toContain('schema:contentSize')
    expect(turtle).toContain('schema:sha256')
    expect(datasetToEvidence(ds, fileEvidence.uri)).toEqual(fileEvidence)

    const jsonld = evidenceToJsonLd(fileEvidence)
    expect(jsonld['@type']).toBe('MediaObject')
    expect('contentSize' in jsonld ? jsonld.contentSize : undefined).toBe('20 B')
    expect('sha256' in jsonld ? jsonld.sha256 : undefined).toBe(digest)
  })
})
