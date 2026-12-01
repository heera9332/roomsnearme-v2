'use client'

import React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { MapPin, Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { RoomReviewStats } from '@/lib/review-stats'

export interface RoomCardData {
  id: string
  title: string
  pricePerMonth: number
  type?: string | null
  area?: string | null
  city?: string | null
  featuredImage?: string | { url?: string | null } | null
  averageRating?: number | null
  reviewCount?: number | null
}

interface RoomCardProps {
  room: RoomCardData
  reviewStats?: RoomReviewStats
  imageSizes?: string
  className?: string
}

/**
 * Shared property card displaying room media, location, average review score, and monthly rent.
 */
export function RoomCard({ room, reviewStats, imageSizes, className = '' }: RoomCardProps) {
  const imageUrl =
    (typeof room.featuredImage === 'object' ? room.featuredImage?.url : '') ||
    '/images/placeholder.avif'

  const avgRating = reviewStats?.averageRating ?? Number(room.averageRating) ?? 0
  const reviewCount = reviewStats?.reviewCount ?? Number(room.reviewCount) ?? 0
  const locationText = room.area ? `${room.area}, ${room.city || ''}` : room.city || ''

  return (
    <div
      className={`bg-white shadow-sm hover:shadow-md transition rounded-xl overflow-hidden border flex flex-col ${className}`}
    >
      <Link href={`/rooms/${room.id}`} className="flex flex-col flex-1">
        <div className="relative aspect-[4/3] bg-gray-100 shrink-0">
          <Image
            src={imageUrl}
            alt={room.title || 'Room'}
            fill
            sizes={
              imageSizes ||
              '(min-width:1024px) 25vw, (min-width:768px) 33vw, (min-width:640px) 50vw, 100vw'
            }
            className="object-cover"
            priority={false}
          />
          {room.type && (
            <span className="absolute top-2 left-2 bg-primary/90 text-primary-foreground text-[11px] font-semibold px-2 py-0.5 rounded uppercase">
              {room.type}
            </span>
          )}
        </div>

        <div className="p-4 flex flex-col flex-1">
          <h3 className="text-base font-bold text-gray-900 line-clamp-1 mb-0" title={room.title}>
            {room.title}
          </h3>

          {locationText && (
            <div className="text-gray-500 text-xs mt-1.5 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
              <span className="truncate">{locationText}</span>
            </div>
          )}

          {/* Average Review Rating */}
          <div className="mt-2 flex items-center gap-1.5 text-xs">
            <Star
              className={`w-3.5 h-3.5 shrink-0 ${
                reviewCount > 0
                  ? 'fill-yellow-400 text-yellow-500'
                  : 'fill-transparent text-gray-300'
              }`}
            />
            {reviewCount > 0 ? (
              <>
                <span className="font-semibold text-gray-900">{avgRating.toFixed(1)}</span>
                <span className="text-gray-500">
                  ({reviewCount} {reviewCount === 1 ? 'review' : 'reviews'})
                </span>
              </>
            ) : (
              <span className="text-gray-400">No reviews yet</span>
            )}
          </div>

          <div className="mt-auto pt-3">
            <p className="text-primary font-bold text-base">
              ₹{room.pricePerMonth}{' '}
              <span className="text-xs font-normal text-gray-500">/ month</span>
            </p>
            <Button className="w-full cursor-pointer mt-3 py-2 rounded-lg text-xs font-medium">
              View Details
            </Button>
          </div>
        </div>
      </Link>
    </div>
  )
}
