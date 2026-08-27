'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { Skeleton } from '@/components/ui/skeleton'
import { useAppStore } from '@/store/app-store'
import { useAuthStore } from '@/store/auth-store'
import { useSearchParams, useRouter } from 'next/navigation'
import { Room } from '@/payload-types'
import { Search, MapPin, IndianRupee, Lock, LogIn, UserPlus, ShieldCheck } from 'lucide-react'

interface RoomsListProps {
  showSearch?: boolean
  showPagination?: boolean
}

export default function RoomsList({ showSearch = false, showPagination = false }: RoomsListProps) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const { isAuthenticated, user, fetchMe, isLoading: authLoading } = useAuthStore()

  const rooms = useAppStore((s) => s.rooms)
  const loadRooms = useAppStore((s) => s.loadRooms)
  const loading = useAppStore((s) => s.loadingRooms)
  const totalRoomsFromStore = useAppStore((s) => s.totalRooms)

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

  // URL-synced state
  const [search, setSearch] = useState(searchParams.get('s') || '')
  const [city, setCity] = useState(searchParams.get('city') || '')
  const [minPrice, setMinPrice] = useState(Number(searchParams.get('minPrice')) || 0)
  const [maxPrice, setMaxPrice] = useState(Number(searchParams.get('maxPrice')) || 9999999)
  const page = Number(searchParams.get('page')) || 1
  const limit = Number(searchParams.get('limit')) || 12

  const updateParams = (params: Record<string, any>) => {
    const sp = new URLSearchParams(searchParams.toString())
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && !(typeof v === 'number' && Number.isNaN(v))) {
        sp.set(k, String(v))
      } else {
        sp.delete(k)
      }
    })
    router.push(`/rooms?${sp.toString()}`)
  }

  // fetch on param change only when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      loadRooms({
        s: searchParams.get('s') || '',
        page: Number(searchParams.get('page')) || 1,
        limit: Number(searchParams.get('limit')) || 12,
        city: searchParams.get('city') || '',
        minPrice: Number(searchParams.get('minPrice')) || 0,
        maxPrice: Number(searchParams.get('maxPrice')) || 99999,
      })
    }
  }, [searchParams, loadRooms, isAuthenticated])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    updateParams({ s: search.trim(), city: city.trim(), minPrice, maxPrice, page: 1, limit })
  }

  const handlePageChange = (newPage: number) => updateParams({ page: newPage })

  const totalRooms = useMemo(
    () => totalRoomsFromStore ?? rooms?.length ?? 0,
    [totalRoomsFromStore, rooms]
  )
  const totalPages = Math.max(1, Math.ceil((totalRooms || 0) / limit))

  const showSkeletons = !hasFetched || loading
  const showEmpty = hasFetched && !loading && (!rooms || rooms.length === 0)

  // If user is not authenticated: Show Login Protection Screen
  if (!isAuthenticated && !authLoading) {
    return (
      <div className="py-8">
        <div className="bg-gradient-to-br from-blue-50 via-white to-indigo-50 border border-blue-100 rounded-2xl p-8 md:p-12 text-center max-w-3xl mx-auto shadow-sm">
          <div className="w-16 h-16 bg-[#003b95]/10 text-[#003b95] rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Lock className="w-8 h-8" />
          </div>
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">
            Room Listings are Protected
          </h2>
          <p className="text-gray-600 max-w-lg mx-auto mb-6 text-sm md:text-base leading-relaxed">
            To ensure verified listings, genuine tenant inquiries, and privacy, full room data, pricing details, and owner contact info are visible exclusively to logged-in members.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center max-w-md mx-auto">
            <Link
              href="/auth?action=login&redirect_to=/rooms"
              className="flex items-center justify-center gap-2 bg-[#003b95] text-white px-6 py-3 rounded-xl font-semibold hover:bg-blue-800 transition shadow-sm text-sm"
            >
              <LogIn className="w-4 h-4" /> Sign In to View Rooms
            </Link>
            <Link
              href="/auth?action=register&role=customer&redirect_to=/rooms"
              className="flex items-center justify-center gap-2 bg-white text-gray-800 border border-gray-300 px-6 py-3 rounded-xl font-semibold hover:bg-gray-50 transition text-sm"
            >
              <UserPlus className="w-4 h-4" /> Create Free Account
            </Link>
          </div>

          <div className="mt-8 pt-6 border-t flex items-center justify-center gap-6 text-xs text-gray-500">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-green-600" /> 100% Verified Properties
            </span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-green-600" /> No Fake Listings
            </span>
          </div>
        </div>

        {/* Blurred preview placeholders */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 mt-10 opacity-40 blur-[2px] pointer-events-none select-none">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-white shadow rounded-lg overflow-hidden border">
              <div className="w-full h-44 bg-gray-200" />
              <div className="p-4 space-y-2">
                <div className="h-4 bg-gray-300 rounded w-3/4" />
                <div className="h-3 bg-gray-200 rounded w-1/2" />
                <div className="h-4 bg-gray-300 rounded w-1/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div>
      {showSearch && (
        <form className="mb-6 bg-gray-50 border rounded-xl p-4 md:p-6 space-y-4 shadow-sm" onSubmit={handleSearch}>
          <div className="flex flex-col justify-center md:flex-row gap-3">
            <label className="flex items-center border rounded-lg px-3 bg-white w-full md:w-1/3 shadow-sm">
              <Search className="h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by title or locality..."
                className="flex-1 bg-transparent px-2 py-2 outline-none text-sm"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>

            <label className="flex items-center border rounded-lg px-3 bg-white w-full md:w-1/3 shadow-sm">
              <MapPin className="h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="City (e.g. Bhopal, Indore, Sagar)"
                className="flex-1 bg-transparent px-2 py-2 outline-none text-sm"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </label>

            <Button type="submit" className="bg-[#003b95] text-white px-6 py-2 h-10 rounded-lg w-full md:w-auto font-medium cursor-pointer hover:bg-blue-800">
              Search
            </Button>
          </div>

          <div className="border-t my-2" />

          <div className="flex flex-col justify-center md:flex-row gap-3 mt-4">
            <label className="flex items-center border rounded-lg px-3 bg-white w-full md:w-1/6 shadow-sm">
              <IndianRupee className="h-4 w-4 text-gray-400" />
              <input
                type="number"
                placeholder="Min Price"
                className="flex-1 bg-transparent px-2 py-2 outline-none text-sm"
                value={minPrice}
                onChange={(e) => setMinPrice(Number(e.target.value) || 0)}
                min={0}
              />
            </label>

            <label className="flex items-center border rounded-lg px-3 bg-white w-full md:w-1/6 shadow-sm">
              <IndianRupee className="h-4 w-4 text-gray-400" />
              <input
                type="number"
                placeholder="Max Price"
                className="flex-1 bg-transparent px-2 py-2 outline-none text-sm"
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value) || 99999)}
                min={0}
              />
            </label>
          </div>
        </form>
      )}

      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Available Rooms</h2>
        {totalRooms > 0 && (
          <span className="text-xs text-gray-500 font-medium">{totalRooms} properties found</span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
        {showSkeletons &&
          Array.from({ length: 8 }).map((_, i) => (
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

        {!showSkeletons && rooms && rooms.length > 0 &&
          rooms.map((room: Room) => (
            <div key={room.id} className="bg-white shadow-sm hover:shadow-md transition rounded-xl overflow-hidden border flex flex-col justify-between">
              <Link href={`/rooms/${room.id}`}>
                <div className="relative aspect-[4/3] bg-gray-100">
                  <Image
                    src={(room.featuredImage as any)?.url || '/images/placeholder.avif'}
                    alt={room?.title || 'Room'}
                    fill
                    sizes="(min-width:1024px) 25vw, (min-width:768px) 33vw, (min-width:640px) 50vw, 100vw"
                    className="object-cover"
                    priority={false}
                  />
                  {room.type && (
                    <span className="absolute top-2 left-2 bg-[#003b95]/90 text-white text-[11px] font-semibold px-2 py-0.5 rounded uppercase">
                      {room.type}
                    </span>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="text-base font-bold text-gray-900 line-clamp-1" title={room?.title}>
                    {room?.title}
                  </h3>
                  <div className="text-gray-500 text-xs mt-1.5 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span className="truncate">{room.area ? `${room.area}, ${room.city}` : room.city}</span>
                  </div>
                  <p className="text-[#003b95] mt-3 font-bold text-base">₹{room?.pricePerMonth} <span className="text-xs font-normal text-gray-500">/ month</span></p>
                  <Button className="w-full cursor-pointer bg-[#003b95] text-white mt-3 py-2 rounded-lg hover:bg-blue-800 text-xs font-medium">
                    View Details
                  </Button>
                </div>
              </Link>
            </div>
          ))}

        {showEmpty && (
          <div className="col-span-full text-center py-12 bg-white rounded-xl border p-8">
            <p className="text-gray-500 font-medium">No rooms found matching your search.</p>
            <p className="text-xs text-gray-400 mt-1">Try changing your search keywords or city filter.</p>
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
}
