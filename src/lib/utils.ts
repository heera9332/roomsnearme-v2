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
