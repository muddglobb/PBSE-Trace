import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Merges Tailwind CSS class names with conflict resolution.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}

/**
 * Formats an ISO 8601 date or datetime string to a human-readable locale string.
 */
export function formatDate(isoString: string, locale = 'id-ID'): string {
  if (!isoString) return '-'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return isoString
  return date.toLocaleDateString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: /^\d{4}-\d{2}-\d{2}$/.test(isoString) ? 'UTC' : undefined,
  })
}

/**
 * Formats a date range (startedAt - endedAt) for display.
 */
export function formatDateRange(startedAt: string, endedAt?: string, locale = 'id-ID'): string {
  const start = formatDate(startedAt, locale)
  if (!endedAt) return `${start} – ${locale.startsWith('en') ? 'Present' : 'Sekarang'}`
  if (startedAt === endedAt) return start
  return `${start} – ${formatDate(endedAt, locale)}`
}

/**
 * Generates a URL-safe UUID v4.
 */
export function generateId(): string {
  return crypto.randomUUID()
}

/**
 * Truncates text to a given length and appends an ellipsis.
 */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength).trimEnd() + '…'
}

/**
 * Encodes a start/end date pair into an ISO 8601 interval for schema:temporalCoverage.
 * Example: "2026-08-01/2026-08-12" or "2026-08-01/.." when ongoing.
 */
export function buildTemporalCoverage(startedAt: string, endedAt?: string): string {
  const cleanStart = startedAt.trim()
  const cleanEnd = endedAt?.trim()
  return cleanEnd ? `${cleanStart}/${cleanEnd}` : `${cleanStart}/..`
}

/**
 * Parses an ISO 8601 interval string from schema:temporalCoverage.
 */
export function parseTemporalCoverage(coverage: string | null | undefined): {
  startedAt: string
  endedAt?: string
} {
  if (!coverage) {
    return { startedAt: new Date().toISOString().slice(0, 10) }
  }
  const [rawStart, rawEnd] = coverage.split('/')
  const startedAt = rawStart?.trim() || new Date().toISOString().slice(0, 10)
  const endedAt = rawEnd && rawEnd.trim() !== '..' && rawEnd.trim() !== '' ? rawEnd.trim() : undefined
  return { startedAt, endedAt }
}

/**
 * Strips any fragment (#it, #doc, etc.) from a Thing URI to get the Solid resource URL.
 */
export function toResourceUrl(uri: string): string {
  const hashIndex = uri.indexOf('#')
  return hashIndex >= 0 ? uri.slice(0, hashIndex) : uri
}

/**
 * Accepts either a raw Solid Pod resource URI (e.g. https://pod/trace/projects/id.ttl)
 * OR a full TRACE share/invite link containing a `?uri=` query parameter
 * (e.g. http://localhost:5173/projects/join?uri=https%3A%2F%2F...),
 * and returns the clean Solid Pod resource URI.
 */
export function unwrapResourceUri(rawInput: string): string {
  const trimmed = rawInput.trim()
  if (!trimmed) return ''
  try {
    const parsed = new URL(trimmed)
    const nestedUri = parsed.searchParams.get('uri')
    if (nestedUri && (nestedUri.startsWith('http://') || nestedUri.startsWith('https://'))) {
      return nestedUri.trim()
    }
  } catch {
    // Keep original string for downstream validation
  }
  return trimmed
}

/**
 * Appends a fragment (default `#it`) to a Solid resource URL.
 */
export function toThingUrl(resourceUrl: string, fragment = 'it'): string {
  return `${toResourceUrl(resourceUrl)}#${fragment}`
}

/**
 * Produces a URL-safe filename segment for Solid Pod binary uploads.
 */
export function sanitizeFileName(fileName: string): string {
  return fileName
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 100) || 'evidence-file'
}

/**
 * Extracts hostname from an external URL for safe display (never hide destination).
 */
export function extractHostname(url: string): string {
  try {
    return new URL(url).hostname
  } catch {
    return url
  }
}

/**
 * Verifies that a URL uses an explicit http: or https: scheme before rendering
 * external hrefs from untrusted cross-Pod RDF resources.
 */
export function isSafeHttpUrl(url: string | null | undefined): boolean {
  if (!url) return false
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

/**
 * Verifies that a post-login return path is a clean same-origin route path
 * and rejects protocol-relative, backslash, or control-character open redirects.
 */
export function isSafeInternalPath(path: string | null | undefined): boolean {
  if (!path) return false
  return (
    path.startsWith('/') &&
    !path.startsWith('//') &&
    !path.includes('\\') &&
    !/[\r\n\t]/.test(path)
  )
}

/**
 * Formats byte count into a human-readable file size.
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/**
 * Derives a fallback display name from a Solid WebID when profile name is unavailable.
 */
export function fallbackNameFromWebId(webId: string | null | undefined): string {
  if (!webId) return 'Pengguna'
  try {
    const parsed = new URL(webId)
    const hostParts = parsed.hostname.split('.')
    if (hostParts.length >= 3 && hostParts[0] !== 'www') {
      return hostParts[0]
    }
    const pathSegment = parsed.pathname
      .split('/')
      .filter((s) => s && s !== 'profile' && s !== 'card')
      .pop()
    return pathSegment || parsed.hostname
  } catch {
    return 'Pengguna'
  }
}
