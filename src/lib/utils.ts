import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { Media } from '@/payload-types'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Utility to ensure unique photos by id
export function getUniquePhotos(photos: (Media | string | null | undefined | any)[]) {
  const seen = new Set<string>()
  return (photos || []).filter((photo): photo is Media => {
    if (!photo) return false
    const id = typeof photo === 'object' ? photo?.id : photo
    if (!id || seen.has(String(id))) return false
    seen.add(String(id))
    return true
  })
}

export function getSafeMediaUrl(media: unknown, fallback = ''): string {
  if (!media || typeof media !== 'object') return fallback
  const url = (media as { url?: unknown }).url
  if (typeof url !== 'string') return fallback
  const trimmed = url.trim()
  if (!trimmed) return fallback
  if (trimmed.startsWith('/') || trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed
  }
  return fallback
}

export function toAbsoluteSiteUrl(pathOrUrl: string, siteUrl = 'https://roomsnearme.in'): string {
  if (pathOrUrl.startsWith('https://') || pathOrUrl.startsWith('http://')) {
    return pathOrUrl
  }
  const base = siteUrl.replace(/\/+$/, '')
  const path = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`
  return `${base}${path}`
}
