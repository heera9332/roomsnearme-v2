'use client'

import { useState, useEffect, use } from 'react'
import { axios } from '@/lib/axios'
import Link from 'next/link'
import Image from 'next/image'
import { Card } from '@/components/ui/card'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
  CalendarIcon,
  CalendarPlus,
  MessageCircleQuestion,
  MapPin,
  CheckCircle,
  Phone,
  ArrowLeft,
} from 'lucide-react'
import { format, differenceInCalendarDays } from 'date-fns'
import type { DateRange } from 'react-day-picker'
import { cn, getUniquePhotos } from '@/lib/utils'
import { useCartStore } from '@/store/cart-store'
import { useAuthStore } from '@/store/auth-store'
import { useRouter } from 'next/navigation'
import { Room } from '@/payload-types'
import RoomGallery from '@/components/room-gallary'
import Content from '@/components/content'
import { RoomReviews } from '@/components/room-reviews'
import { WriteReview } from '@/components/room-review-form'
import RelatedRooms from '@/components/related-rooms'
import { RoomPageSkeleton } from '@/components/skeleton/single-room'
import { RoomsAuthGuard } from '@/components/rooms-auth-guard'

// --- utils ---
function formatDate(dateStr?: string | null) {
  if (!dateStr) return 'N/A'
  const options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long', day: 'numeric' }
  return new Date(dateStr).toLocaleDateString('en-US', options)
}

interface Args {
  params: Promise<{ id: string }>
  searchParams?: Promise<Record<string, string | string[] | undefined>>
}

export default function RoomSinglePage({ params }: Args) {
  const { id } = use(params)

  const { isAuthenticated, isLoading: authLoading, hasCheckedAuth, fetchMe } = useAuthStore()

  const [room, setRoom] = useState<Room | null>(null)
  const [loading, setLoading] = useState(true)
  const [quantity, setQuantity] = useState(1)
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined)
  const [dateError, setDateError] = useState<string | null>(null)

  const addToCart = useCartStore((state) => state.addToCart)
  const router = useRouter()

  useEffect(() => {
    fetchMe()
  }, [fetchMe])

  useEffect(() => {
    let active = true
    async function fetchRoomById(rid: string) {
      if (!hasCheckedAuth || !isAuthenticated) return
      setLoading(true)
      try {
        const res = await axios.get(`/api/rooms/${rid}`)
        if (!active) return
        setRoom(res.data)
      } catch {
        if (!active) return
        setRoom(null)
      } finally {
        if (active) setLoading(false)
      }
    }
    if (hasCheckedAuth && !isAuthenticated) {
      setRoom(null)
      setLoading(false)
    } else if (id && hasCheckedAuth && isAuthenticated) {
      fetchRoomById(id)
    }
    return () => {
      active = false
    }
  }, [id, isAuthenticated, hasCheckedAuth])

  // Wait for session verification before showing room data or guard
  if (!hasCheckedAuth || (authLoading && !isAuthenticated)) {
    return <RoomPageSkeleton />
  }

  // Show Auth Guard if user is not logged in
  if (!isAuthenticated) {
    return (
      <div className="mt-12 px-4">
        <RoomsAuthGuard
          title="Room Details are Login-Protected"
          description="Please log in or create an account to view full photos, exact location, rent breakdown, owner contact, and proceed with booking."
          redirectTo={`/rooms/${id}`}
          signInLabel="Sign In to View Details"
          backHref="/rooms"
          backLabel="Back to Rooms Catalog"
        />
      </div>
    )
  }

  // --- show skeleton during fallback or fetching ---
  if (!id || loading) {
    return <RoomPageSkeleton />
  }

  if (!room) {
    return (
      <div className="mt-16 p-4 max-w-3xl mx-auto text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Room not found</h1>
        <p className="text-gray-500 text-sm mb-6">This property listing might have been removed or is no longer available.</p>
        <Link
          href="/rooms"
          className="bg-primary text-primary-foreground px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-primary/90 transition inline-block"
        >
          Browse Other Rooms
        </Link>
      </div>
    )
  }

  function handleAddToCart() {
    if (!room) return
    if (!dateRange?.from || !dateRange?.to) {
      setDateError('Please select check-in and check-out dates.')
      return
    }
    setDateError(null)
    addToCart({
      id: room.id,
      title: room.title,
      price: room.pricePerMonth,
      quantity,
      vendor: room.vendor as any,
      featuredImage: (room.featuredImage as any)?.url || '',
      checkInDate: dateRange.from.toISOString(),
      checkOutDate: dateRange.to.toISOString(),
    })
    router.push('/checkout')
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const selectedDays =
    dateRange?.from && dateRange?.to
      ? Math.max(1, differenceInCalendarDays(dateRange.to, dateRange.from))
      : 0

  const mergedPhotos = getUniquePhotos([...(room.photos || []), room.featuredImage])

  return (
    <div className="mt-10 p-4 max-w-7xl mx-auto">
      <div className="mb-4">
        <Link href="/rooms" className="text-sm text-gray-500 hover:text-primary flex items-center gap-1">
          <ArrowLeft className="w-4 h-4" /> Back to Rooms
        </Link>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{room.title}</h1>
          <p className="text-gray-500 text-sm flex items-center gap-1.5 mt-1">
            <MapPin className="w-4 h-4 text-gray-400" />
            <span>{room.area ? `${room.area}, ${room.city}, ${room.state}` : `${room.city}, ${room.state}`}</span>
          </p>
        </div>
        <div className="text-left md:text-right">
          <p className="text-2xl font-bold text-primary">₹{room.pricePerMonth} <span className="text-sm font-normal text-gray-500">/ month</span></p>
          <span className="text-xs bg-green-100 text-green-700 font-semibold px-2 py-0.5 rounded-full capitalize">
            {room.status || 'Active'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Main content */}
        <div className="col-span-12 md:col-span-8">
          {!room.photos?.length && (
            <div className="relative w-full overflow-hidden shadow-sm rounded-xl mb-6 aspect-[16/10] bg-gray-100">
              <Image
                fill
                sizes="(min-width:1024px) 66vw, 100vw"
                src={(room.featuredImage as any)?.url || '/images/placeholder.avif'}
                alt={(room.featuredImage as any)?.alt || 'Room Image'}
                className="object-cover"
                priority
              />
            </div>
          )}
          {mergedPhotos.length > 1 && <RoomGallery photos={mergedPhotos} />}

          {/* Description */}
          <Card className="p-6 border rounded-xl shadow-sm mb-6">
            <h2 className="font-bold text-xl text-gray-900 mb-3">About this Property</h2>
            <Content {...room} />
          </Card>

          {/* Key Details Overview */}
          <Card className="p-6 border rounded-xl shadow-sm mb-6">
            <h2 className="font-bold text-xl text-gray-900 mb-4">Property Highlights</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
              <div className="p-3 bg-gray-50 rounded-lg">
                <span className="text-xs text-gray-500 block">Room Type</span>
                <strong className="text-gray-900 uppercase font-semibold">{room.type || 'N/A'}</strong>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <span className="text-xs text-gray-500 block">Furnishing</span>
                <strong className="text-gray-900 capitalize font-semibold">{room.furnishing || 'N/A'}</strong>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <span className="text-xs text-gray-500 block">Max Occupants</span>
                <strong className="text-gray-900 font-semibold">{room.maxAllowedMembers || 'Flexible'} Members</strong>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <span className="text-xs text-gray-500 block">Available From</span>
                <strong className="text-gray-900 font-semibold">{formatDate(room.availableFrom)}</strong>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <span className="text-xs text-gray-500 block">City</span>
                <strong className="text-gray-900 capitalize font-semibold">{room.city || 'N/A'}</strong>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <span className="text-xs text-gray-500 block">State</span>
                <strong className="text-gray-900 uppercase font-semibold">{room.state || 'N/A'}</strong>
              </div>
            </div>
          </Card>

          {/* Amenities */}
          <Card className="p-6 border rounded-xl shadow-sm mb-6">
            <h2 className="font-bold text-xl text-gray-900 mb-3">Amenities Included</h2>
            {room.amenities?.length ? (
              <div className="flex flex-wrap gap-2">
                {room.amenities.map((am) => (
                  <span
                    key={am.id}
                    className="text-sm font-medium text-emerald-800 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center gap-1.5"
                  >
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                    {am.amenity}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500">No specific amenities listed.</p>
            )}
          </Card>

          {/* Google Map */}
          {room.googleMapEmbed && (
            <Card className="p-6 border rounded-xl shadow-sm mb-6">
              <h2 className="flex gap-2 text-xl font-bold text-gray-900 mb-4 items-center">
                <MapPin className="text-primary" size={20} />
                <span>Location on Map</span>
              </h2>
              <div className="w-full overflow-hidden rounded-xl">
                <div className="relative aspect-[16/9] w-full">
                  <iframe
                    src={(room?.googleMapEmbed?.match(/src="([^"]+)"/) || [])[1] || ''}
                    className="absolute top-0 left-0 w-full h-full rounded-xl"
                    style={{ border: 0 }}
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              </div>
              {room.googleMapLink && (
                <p className="mt-3 text-sm">
                  <Link
                    href={room.googleMapLink}
                    className="text-blue-600 hover:underline font-medium"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open in Google Maps ↗
                  </Link>
                </p>
              )}
            </Card>
          )}

          <RoomReviews />
          <WriteReview />
          <RelatedRooms room={room as any} />
        </div>

        {/* Sidebar */}
        <div className="col-span-12 md:col-span-4 space-y-6">
          {/* Booking Card */}
          <Card className="p-6 border rounded-xl shadow-sm sticky top-24">
            <h2 className="text-lg font-bold text-gray-900 mb-4 flex gap-2 items-center">
              <CalendarPlus className="text-primary" size={20} />
              <span>Reserve this Room</span>
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase">
                  Check-in &amp; Check-out Dates
                </label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      id="stay-dates"
                      type="button"
                      variant="outline"
                      className={cn(
                        'w-full justify-start text-left font-normal h-auto py-2.5 px-3 cursor-pointer',
                        !dateRange?.from && 'text-muted-foreground',
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4 shrink-0 text-primary" />
                      <span className="truncate">
                        {dateRange?.from ? (
                          dateRange.to ? (
                            <>
                              {format(dateRange.from, 'LLL dd, y')} –{' '}
                              {format(dateRange.to, 'LLL dd, y')}
                            </>
                          ) : (
                            `${format(dateRange.from, 'LLL dd, y')} – Select check-out`
                          )
                        ) : (
                          'Pick check-in & check-out dates'
                        )}
                      </span>
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="end">
                    <Calendar
                      mode="range"
                      defaultMonth={dateRange?.from ?? today}
                      selected={dateRange}
                      onSelect={(range) => {
                        setDateRange(range)
                        if (range?.from && range?.to) setDateError(null)
                      }}
                      disabled={{ before: today }}
                      min={1}
                      numberOfMonths={2}
                      autoFocus
                    />
                  </PopoverContent>
                </Popover>

                {dateRange?.from && dateRange?.to && (
                  <div className="mt-2 grid grid-cols-2 gap-2 rounded-lg bg-gray-50 border p-2.5 text-xs">
                    <div>
                      <span className="text-gray-500 block">Check-in</span>
                      <span className="font-semibold text-gray-900">
                        {format(dateRange.from, 'dd MMM yyyy')}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">
                        Check-out ({selectedDays} {selectedDays === 1 ? 'night' : 'nights'})
                      </span>
                      <span className="font-semibold text-gray-900">
                        {format(dateRange.to, 'dd MMM yyyy')}
                      </span>
                    </div>
                  </div>
                )}

                {dateError && <p className="mt-1.5 text-xs text-red-600 font-medium">{dateError}</p>}
              </div>

              <div>
                <label htmlFor="quantity" className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase">
                  Occupants / Units
                </label>
                <input
                  id="quantity"
                  type="number"
                  min={1}
                  max={room.maxAllowedMembers || 10}
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <Button
                className="w-full py-3 rounded-lg font-semibold text-sm cursor-pointer shadow"
                onClick={handleAddToCart}
              >
                Proceed to Checkout
              </Button>
            </div>

            <Separator className="my-6" />

            {/* Help and Owner Contact info */}
            <div className="space-y-3">
              <h3 className="font-semibold text-gray-900 text-sm flex items-center gap-2">
                <MessageCircleQuestion className="w-4 h-4 text-emerald-600" />
                Need Assistance?
              </h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                Connect with our team directly for visit requests or queries.
              </p>
              <div className="flex flex-col gap-2">
                <Link
                  href={`https://wa.me/918085589371?text=${encodeURIComponent(
                    `Hi, I am inquiring about room: ${room.title} (ID: ${room.id}) on RoomsNearMe`,
                  )}`}
                  className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-lg text-xs font-medium transition"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  WhatsApp Inquiry
                </Link>
                <Link
                  href="tel:+918085589371"
                  className="flex items-center justify-center gap-2 border border-gray-300 hover:bg-gray-50 text-gray-800 py-2 rounded-lg text-xs font-medium transition"
                >
                  <Phone className="w-3.5 h-3.5 text-gray-500" /> Call +91 8085589371
                </Link>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
