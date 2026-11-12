import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Merges Tailwind CSS class names with conflict resolution.
 * Uses clsx for conditional class joining and tailwind-merge to deduplicate
 * conflicting Tailwind utilities (e.g., `p-2` vs `p-4`).
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}

/**
 * Formats an ISO 8601 date string to a human-readable locale string.
 */
export function formatDate(isoString: string, locale = 'id-ID'): string {
  return new Date(isoString).toLocaleDateString(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

/**
 * Generates a URL-safe unique ID (pseudo-UUID v4).
 */
export function generateId(): string {
  return crypto.randomUUID()
}

/**
 * Truncates a string to a given length and appends an ellipsis.
 */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength).trimEnd() + '…'
}
