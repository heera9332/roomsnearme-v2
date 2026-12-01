'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useAppStore } from '@/store/app-store'
import { useAuthStore } from '@/store/auth-store'
import { useSearchParams, useRouter, usePathname } from 'next/navigation'
import { Room } from '@/payload-types'
import { Loader2 } from 'lucide-react'
import { RoomsAuthGuard } from '@/components/rooms-auth-guard'
import { RoomFiltersSidebar, type RoomFilterValues } from '@/components/room-filters-sidebar'
import { RoomCard } from '@/components/room-card'
import { resolveRoomReviewStats, useRoomReviewStats } from '@/lib/review-stats'

interface RoomsListProps {
  showSearch?: boolean
  showPagination?: boolean
}

export default function RoomsList({ showSearch = false, showPagination = false }: RoomsListProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const { isAuthenticated, fetchMe, isLoading: authLoading, hasCheckedAuth } = useAuthStore()

  const rooms = useAppStore((s) => s.rooms)
  const loadRooms = useAppStore((s) => s.loadRooms)
  const loading = useAppStore((s) => s.loadingRooms)
  const totalRoomsFromStore = useAppStore((s) => s.totalRooms)
  const reviewStatsMap = useRoomReviewStats(rooms)

  // show skeleton before first fetch completes
  const [hasFetched, setHasFetched] = useState(false)
  const prevLoading = useRef(false)

  useEffect(() => {
    fetchMe()
  }, [fetchMe])

  useEffect(() => {
    if (prevLoading.current && !loading) setHasFetched(true)
    if (!prevLoading.current && loading && !hasFetched) prevLoading.current = true
    if (!loading) prevLoading.current = false
  }, [loading, hasFetched])

  // URL-synced filter state
  const [filters, setFilters] = useState<RoomFilterValues>({
    s: searchParams.get('s') || '',
    city: searchParams.get('city') || '',
    type: searchParams.get('type') || '',
    furnishing: searchParams.get('furnishing') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
  })

  useEffect(() => {
    setFilters({
      s: searchParams.get('s') || '',
      city: searchParams.get('city') || '',
      type: searchParams.get('type') || '',
      furnishing: searchParams.get('furnishing') || '',
      minPrice: searchParams.get('minPrice') || '',
      maxPrice: searchParams.get('maxPrice') || '',
    })
  }, [searchParams])

  const page = Number(searchParams.get('page')) || 1
  const limit = Number(searchParams.get('limit')) || 12

  const updateParams = (params: Record<string, string | number | undefined>) => {
    const sp = new URLSearchParams(searchParams.toString())
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && !(typeof v === 'number' && Number.isNaN(v))) {
        sp.set(k, String(v))
      } else {
        sp.delete(k)
      }
    })
    const queryString = sp.toString()
    router.push(queryString ? `/rooms?${queryString}` : '/rooms')
  }

  // fetch on param change only when session is verified as authenticated
  useEffect(() => {
    if (hasCheckedAuth && isAuthenticated) {
      const minP = Number(searchParams.get('minPrice'))
      const maxP = Number(searchParams.get('maxPrice'))
      loadRooms({
        s: searchParams.get('s') || '',
        page: Number(searchParams.get('page')) || 1,
        limit: Number(searchParams.get('limit')) || 12,
        city: searchParams.get('city') || '',
        type: searchParams.get('type') || '',
        furnishing: searchParams.get('furnishing') || '',
        minPrice: Number.isFinite(minP) && minP > 0 ? minP : undefined,
        maxPrice: Number.isFinite(maxP) && maxP > 0 ? maxP : undefined,
      })
    }
  }, [searchParams, loadRooms, isAuthenticated, hasCheckedAuth])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    updateParams({
      s: filters.s.trim(),
      city: filters.city.trim(),
      type: filters.type,
      furnishing: filters.furnishing,
      minPrice: filters.minPrice.trim(),
      maxPrice: filters.maxPrice.trim(),
      page: 1,
      limit,
    })
  }

  const handleResetFilters = () => {
    setFilters({ s: '', city: '', type: '', furnishing: '', minPrice: '', maxPrice: '' })
    router.push('/rooms')
  }

  const handlePageChange = (newPage: number) => updateParams({ page: newPage })

  const totalRooms = useMemo(
    () => totalRoomsFromStore ?? rooms?.length ?? 0,
    [totalRoomsFromStore, rooms],
  )
  const totalPages = Math.max(1, Math.ceil((totalRooms || 0) / limit))

  const showSkeletons = !hasFetched || loading
  const showEmpty = hasFetched && !loading && (!rooms || rooms.length === 0)

  const hasActiveFilters = Boolean(
    searchParams.get('s') ||
      searchParams.get('city') ||
      searchParams.get('type') ||
      searchParams.get('furnishing') ||
      searchParams.get('minPrice') ||
      searchParams.get('maxPrice'),
  )

  const qs = searchParams.toString()
  const redirectTarget =
    pathname && pathname !== '/' ? `${pathname}${qs ? `?${qs}` : ''}` : '/rooms'

  // Wait for server session check before exposing room UI
  if (!hasCheckedAuth || (authLoading && !isAuthenticated)) {
    return (
      <div className="py-16 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  // If user is not authenticated: Show Login Protection Screen
  if (!isAuthenticated) {
    return <RoomsAuthGuard redirectTo={redirectTarget} showPreviewSkeletons />
  }

  const gridClassName = showSearch
    ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6'
    : 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6'

  const catalogContent = (
    <div className="min-w-0">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-0">Available Rooms</h2>
        {totalRooms > 0 && (
          <span className="text-xs text-gray-500 font-medium">{totalRooms} properties found</span>
        )}
      </div>

      <div className={gridClassName}>
        {showSkeletons &&
          Array.from({ length: showSearch ? 6 : 8 }).map((_, i) => (
            <div key={`sk-${i}`} className="bg-white shadow-md rounded-xl overflow-hidden border">
              <Skeleton className="w-full h-48" />
              <div className="p-4">
                <Skeleton className="h-5 w-3/4 mb-2" />
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-2/3 mb-4" />
                <Skeleton className="h-9 w-24" />
              </div>
            </div>
          ))}

        {!showSkeletons &&
          rooms &&
          rooms.length > 0 &&
          rooms.map((room: Room) => (
            <RoomCard
              key={room.id}
              room={room}
              reviewStats={resolveRoomReviewStats(room, reviewStatsMap)}
              imageSizes={
                showSearch
                  ? '(min-width:1280px) 25vw, (min-width:640px) 50vw, 100vw'
                  : '(min-width:1024px) 25vw, (min-width:768px) 33vw, (min-width:640px) 50vw, 100vw'
              }
            />
          ))}

        {showEmpty && (
          <div className="col-span-full text-center py-12 bg-white rounded-xl border p-8 space-y-3">
            <p className="text-gray-500 font-medium">No rooms found matching your search.</p>
            <p className="text-xs text-gray-400">
              Try changing your search keywords, room type, or city filter.
            </p>
            {hasActiveFilters && (
              <Button variant="outline" size="sm" onClick={handleResetFilters} className="cursor-pointer">
                Reset Filters
              </Button>
            )}
          </div>
        )}
      </div>

      {showPagination && !showSkeletons && rooms?.length ? (
        <div className="flex justify-center items-center gap-2 mt-8 flex-wrap">
          <Button className="px-3 py-1" onClick={() => handlePageChange(page - 1)} disabled={page <= 1}>
            Prev
          </Button>
          {Array.from({ length: totalPages }, (_, i) => (
            <Button
              key={i}
              variant={page === i + 1 ? 'default' : 'outline'}
              className="px-3 py-1"
              onClick={() => handlePageChange(i + 1)}
            >
              {i + 1}
            </Button>
          ))}
          <Button
            className="px-3 py-1"
            onClick={() => handlePageChange(page + 1)}
            disabled={page >= totalPages}
          >
            Next
          </Button>
        </div>
      ) : null}
    </div>
  )

  if (showSearch) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
        <RoomFiltersSidebar
          values={filters}
          onChange={(next) => setFilters((prev) => ({ ...prev, ...next }))}
          onSubmit={handleSearch}
          onReset={handleResetFilters}
          hasActiveFilters={hasActiveFilters}
        />
        <div className="lg:col-span-3 min-w-0">{catalogContent}</div>
      </div>
    )
  }

  return catalogContent
}
