'use client'

import { useEffect, useMemo, useState } from 'react'
import { axios } from '@/lib/axios'

export interface RoomReviewStats {
  averageRating: number
  reviewCount: number
}

interface ReviewStatDoc {
  room?: string | { id?: string } | null
  rating?: number | null
}

function getRoomIdFromReview(room: ReviewStatDoc['room']): string | null {
  if (typeof room === 'string' && room) return room
  if (typeof room === 'object' && room !== null && typeof room.id === 'string' && room.id) {
    return room.id
  }
  return null
}

/**
 * Fetches and aggregates average rating and review count for a list of room IDs.
 */
export async function fetchReviewStatsByRoomIds(
  roomIds: string[],
): Promise<Record<string, RoomReviewStats>> {
  const uniqueIds = Array.from(new Set(roomIds.filter(Boolean)))
  if (uniqueIds.length === 0) return {}

  const res = await axios.get<{ docs?: ReviewStatDoc[] }>('/api/reviews', {
    params: {
      'where[room][in]': uniqueIds.join(','),
      depth: 0,
      limit: 1000,
      'select[room]': true,
      'select[rating]': true,
    },
  })

  const totals: Record<string, { sum: number; count: number }> = {}
  for (const doc of res.data?.docs || []) {
    const rid = getRoomIdFromReview(doc.room)
    if (!rid) continue
    const rating = Number(doc.rating)
    if (!Number.isFinite(rating) || rating <= 0) continue

    if (!totals[rid]) totals[rid] = { sum: 0, count: 0 }
    totals[rid].sum += rating
    totals[rid].count += 1
  }

  const stats: Record<string, RoomReviewStats> = {}
  for (const [rid, { sum, count }] of Object.entries(totals)) {
    stats[rid] = {
      averageRating: Number((sum / count).toFixed(1)),
      reviewCount: count,
    }
  }
  return stats
}

/**
 * React hook that loads aggregated review stats for the currently visible rooms.
 */
export function useRoomReviewStats(rooms: Array<{ id: string }>) {
  const [statsMap, setStatsMap] = useState<Record<string, RoomReviewStats>>({})

  const roomIdsKey = useMemo(
    () =>
      rooms
        .map((r) => r.id)
        .filter(Boolean)
        .join(','),
    [rooms],
  )

  useEffect(() => {
    if (!roomIdsKey) {
      setStatsMap({})
      return
    }
    let active = true
    fetchReviewStatsByRoomIds(roomIdsKey.split(','))
      .then((stats) => {
        if (active) setStatsMap(stats)
      })
      .catch(() => {
        // Fall back silently to stored averageRating/reviewCount on room docs
      })

    return () => {
      active = false
    }
  }, [roomIdsKey])

  return statsMap
}

export function resolveRoomReviewStats(
  room: { id: string; averageRating?: number | null; reviewCount?: number | null },
  statsMap: Record<string, RoomReviewStats>,
): RoomReviewStats {
  const liveStats = statsMap[room.id]
  if (liveStats) return liveStats
  return {
    averageRating: Number(room.averageRating) || 0,
    reviewCount: Number(room.reviewCount) || 0,
  }
}
