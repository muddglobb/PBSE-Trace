import type { Session } from '@inrupt/solid-client-authn-browser'
import { getResourceAccessSummary } from '@/lib/solid'
import { listContributions } from '@/services/contributionService'
import { listAllPodEvidences } from '@/services/evidenceService'
import { listPortfolios } from '@/services/portfolioService'
import { listProjects } from '@/services/projectService'

interface AuditCandidate {
  kind: 'Proyek' | 'Kontribusi' | 'Bukti' | 'Portofolio'
  title: string
  uri: string
  binaryUri?: string
}

export interface AuditedResource extends AuditCandidate {
  isPublicRead: boolean
  agentReadWebIds: string[]
}

export async function auditPodAccess(session: Session, podUrl: string) {
  const unreadable = new Set<string>()
  const markUnreadable = (uri: string) => unreadable.add(uri)
  const results = await Promise.allSettled([
    listProjects(session, podUrl, markUnreadable).then((items) =>
      items.map((item): AuditCandidate => ({ kind: 'Proyek', title: item.title, uri: item.uri }))),
    listContributions(session, podUrl, markUnreadable).then((items) =>
      items.map((item): AuditCandidate => ({ kind: 'Kontribusi', title: item.title, uri: item.uri }))),
    listAllPodEvidences(session, podUrl, markUnreadable).then((items) =>
      items.map((item): AuditCandidate => ({
        kind: 'Bukti',
        title: item.name,
        uri: item.uri,
        binaryUri: item.kind === 'file' ? item.resourceUri : undefined,
      }))),
    listPortfolios(session, podUrl, markUnreadable).then((items) =>
      items.map((item): AuditCandidate => ({ kind: 'Portofolio', title: item.title, uri: item.uri }))),
  ])
  const unreadableLists = results.filter((result) => result.status === 'rejected').length
  const candidates = results.flatMap((result) => result.status === 'fulfilled' ? result.value : [])
  const checks = await Promise.all(candidates.map(async (item): Promise<AuditedResource> => {
    const urls = item.binaryUri ? [item.uri, item.binaryUri] : [item.uri]
    const policies = await Promise.allSettled(urls.map((uri) => getResourceAccessSummary(session, uri)))
    const readable = policies.flatMap((result, index) => {
      if (result.status === 'rejected') {
        unreadable.add(urls[index])
        return []
      }
      if (!result.value.isComplete) unreadable.add(urls[index])
      return [result.value]
    })
    return {
      ...item,
      isPublicRead: readable.some((summary) => summary.isPublicRead),
      agentReadWebIds: [...new Set(readable.flatMap((summary) => summary.agentReadWebIds))],
    }
  }))

  return {
    items: checks.filter((item) => item.isPublicRead || item.agentReadWebIds.length > 0),
    isComplete: unreadableLists === 0 && unreadable.size === 0,
  }
}
