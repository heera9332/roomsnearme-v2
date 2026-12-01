'use client'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Navigation, Pagination } from 'swiper/modules'
import toast from 'react-hot-toast'
import { axios } from '@/lib/axios'

import 'swiper/css'
import 'swiper/css/pagination'
import 'swiper/css/navigation'
import { Skeleton } from './ui/skeleton'
import { useAuthStore } from '@/store/auth-store'
import { RoomCard, type RoomCardData } from '@/components/room-card'
import { resolveRoomReviewStats, useRoomReviewStats } from '@/lib/review-stats'

interface Room {
  id: string
  title: string
  pricePerMonth: number
  featuredImage?: { url: string }
  area?: string
  city?: string
}

export default function RelatedRooms({ room }: { room: Room }) {
  const city = room.city
  const { isAuthenticated, hasCheckedAuth } = useAuthStore()
  const prevRef = useRef<HTMLDivElement | null>(null)
  const nextRef = useRef<HTMLDivElement | null>(null)
  const [nav, setNav] = useState<{ prev: HTMLDivElement | null; next: HTMLDivElement | null }>({
    prev: null,
    next: null,
  })
  const [rooms, setRooms] = useState<RoomCardData[]>([])
  const [loading, setLoading] = useState(false)
  const reviewStatsMap = useRoomReviewStats(rooms)

  // Bind refs after mount so Swiper sees real DOM elements
  useEffect(() => {
    setNav({ prev: prevRef.current, next: nextRef.current })
  }, [])

  useEffect(() => {
    if (!city || !hasCheckedAuth || !isAuthenticated) {
      setRooms([])
      return
    }
    setLoading(true)
    axios
      .get('/api/rooms', {
        params: {
          'where[city][equals]': city,
          sort: '-createdAt',
          limit: 10,
        },
      })
      .then((res) => setRooms(res.data.docs))
      .catch((err) => {
        console.error(err)
        toast.error('Failed to load rooms')
      })
      .finally(() => setLoading(false))
  }, [city, hasCheckedAuth, isAuthenticated])

  const slides = useMemo(() => {
    if (loading) {
      return Array.from({ length: 4 }).map((_, i) => (
        <SwiperSlide key={`sk-${i}`} className="py-4 !h-auto !flex">
          <div className="bg-white shadow-md rounded-lg overflow-hidden flex flex-col w-full">
            <Skeleton className="w-full h-48 shrink-0" />
            <div className="p-4 flex flex-col flex-1">
              <Skeleton className="h-6 w-3/4 mb-2" />
              <Skeleton className="h-4 w-full mb-2" />
              <Skeleton className="h-4 w-2/3 mb-4" />
              <Skeleton className="h-10 w-24 mt-auto" />
            </div>
          </div>
        </SwiperSlide>
      ))
    }
    return rooms.map((rm) => (
      <SwiperSlide key={rm.id} className="py-4 !h-auto !flex">
        <RoomCard
          room={rm}
          reviewStats={resolveRoomReviewStats(rm, reviewStatsMap)}
          className="w-full"
          imageSizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
        />
      </SwiperSlide>
    ))
  }, [loading, rooms, reviewStatsMap])

  if (!hasCheckedAuth || !isAuthenticated) {
    return null
  }

  return (
    <div className="w-full relative">
      <h2 className="text-2xl font-semibold my-4">Rooms in {city}</h2>

      {/* Nav buttons */}
      <div
        ref={prevRef}
        className="absolute -left-5 top-1/2 -translate-y-1/2 z-10 cursor-pointer p-2 bg-white rounded-full shadow-md hover:bg-gray-100 hidden sm:flex items-center justify-center"
        aria-label="Previous"
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-6 h-6">
          <path fill="currentColor" d="M15 19L8 12l7-7" />
        </svg>
      </div>
      <div
        ref={nextRef}
        className="absolute -right-5 top-1/2 -translate-y-1/2 z-10 cursor-pointer p-2 bg-white rounded-full shadow-md hover:bg-gray-100 hidden sm:flex items-center justify-center"
        aria-label="Next"
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-6 h-6">
          <path fill="currentColor" d="M9 5l7 7-7 7" />
        </svg>
      </div>

      <Swiper
        className="py-4 [&_.swiper-wrapper]:!items-stretch"
        loop
        freeMode
        slidesPerView={1}
        spaceBetween={10}
        modules={[Navigation, Pagination]} // <-- IMPORTANT
        navigation={{
          prevEl: nav.prev,
          nextEl: nav.next,
        }}
        onInit={(swiper) => {
          // ensure refs are bound even if they were null at first render
          // @ts-ignore
          swiper.params.navigation.prevEl = nav.prev
          // @ts-ignore
          swiper.params.navigation.nextEl = nav.next
          swiper.navigation.init()
          swiper.navigation.update()
        }}
        breakpoints={{
          640: { slidesPerView: 2, spaceBetween: 20 },
          768: { slidesPerView: 3, spaceBetween: 30 },
          1024: { slidesPerView: 3, spaceBetween: 30 },
        }}
      >
        {slides}
      </Swiper>
    </div>
  )
}
