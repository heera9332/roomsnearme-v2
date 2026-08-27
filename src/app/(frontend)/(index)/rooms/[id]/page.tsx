'use client'

import { useState, useEffect, use } from 'react'
import { axios } from '@/lib/axios'
import Link from 'next/link'
import Image from 'next/image'
import { Card } from '@/components/ui/card'
import { Calendar } from '@/components/ui/calendar'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
  CalendarPlus,
  MessageCircleQuestion,
  MapPin,
  Lock,
  LogIn,
  UserPlus,
  ShieldCheck,
  CheckCircle,
  Phone,
  ArrowLeft,
} from 'lucide-react'
import { useCartStore } from '@/store/cart-store'
import { useAuthStore } from '@/store/auth-store'
import { useRouter } from 'next/navigation'
import { Room } from '@/payload-types'
import RoomGallery from '@/components/room-gallary'
import Content from '@/components/content'
import { getUniquePhotos } from '@/lib/utils'
import { RoomReviews } from '@/components/room-reviews'
import { WriteReview } from '@/components/room-review-form'
import RelatedRooms from '@/components/related-rooms'
import { RoomPageSkeleton } from '@/components/skeleton/single-room'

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

  const { isAuthenticated, isLoading: authLoading, fetchMe } = useAuthStore()

  const [room, setRoom] = useState<Room | null>(null)
  const [loading, setLoading] = useState(true)
  const [quantity, setQuantity] = useState(1)
  const [checkInDate, setCheckInDate] = useState<Date | null>(null)
  const [checkOutDate, setCheckOutDate] = useState<Date | null>(null)

  const addToCart = useCartStore((state) => state.addToCart)
  const router = useRouter()

  useEffect(() => {
    fetchMe()
  }, [fetchMe])

  useEffect(() => {
    let active = true
    async function fetchRoomById(rid: string) {
      if (!isAuthenticated) return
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
    if (id && isAuthenticated) {
      fetchRoomById(id)
    }
    return () => {
      active = false
    }
  }, [id, isAuthenticated])

  // Show Auth Guard if user is not logged in
  if (!isAuthenticated && !authLoading) {
    return (
      <div className="mt-20 p-4 max-w-3xl mx-auto">
        <div className="mb-4">
          <Link href="/rooms" className="text-sm text-gray-500 hover:text-[#003b95] flex items-center gap-1">
            <ArrowLeft className="w-4 h-4" /> Back to Rooms Catalog
          </Link>
        </div>

        <Card className="p-8 md:p-12 text-center bg-gradient-to-br from-blue-50 via-white to-indigo-50 border-blue-100 rounded-2xl shadow-sm">
          <div className="w-16 h-16 bg-[#003b95]/10 text-[#003b95] rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Lock className="w-8 h-8" />
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">
            Room Details are Login-Protected
          </h1>
          <p className="text-gray-600 max-w-md mx-auto mb-6 text-sm leading-relaxed">
            Please log in or create an account to view full photos, exact location, rent breakdown, owner contact, and proceed with booking.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center max-w-md mx-auto">
            <Link
              href={`/auth?action=login&redirect_to=/rooms/${id}`}
              className="flex items-center justify-center gap-2 bg-[#003b95] text-white px-6 py-3 rounded-xl font-semibold hover:bg-blue-800 transition text-sm shadow-sm"
            >
              <LogIn className="w-4 h-4" /> Sign In to View Details
            </Link>
            <Link
              href={`/auth?action=register&role=customer&redirect_to=/rooms/${id}`}
              className="flex items-center justify-center gap-2 bg-white text-gray-800 border border-gray-300 px-6 py-3 rounded-xl font-semibold hover:bg-gray-50 transition text-sm"
            >
              <UserPlus className="w-4 h-4" /> Create Free Account
            </Link>
          </div>

          <div className="mt-8 pt-6 border-t flex items-center justify-center gap-6 text-xs text-gray-500">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-green-600" /> Verified Owner Contacts
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4 text-blue-600" /> Direct Booking Support
            </span>
          </div>
        </Card>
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
          className="bg-[#003b95] text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-800 transition inline-block"
        >
          Browse Other Rooms
        </Link>
      </div>
    )
  }

  function handleAddToCart() {
    if (!room) return
    if (!checkInDate || !checkOutDate) {
      alert('Please select check-in and check-out dates.')
      return
    }
    addToCart({
      id: room.id,
      title: room.title,
      price: room.pricePerMonth,
      quantity,
      vendor: room.vendor as any,
      featuredImage: (room.featuredImage as any)?.url || '',
      checkInDate: checkInDate.toISOString(),
      checkOutDate: checkOutDate.toISOString(),
    })
    router.push('/checkout')
  }

  const mergedPhotos = getUniquePhotos([...(room.photos || []), room.featuredImage])

  return (
    <div className="mt-10 p-4 max-w-7xl mx-auto">
      <div className="mb-4">
        <Link href="/rooms" className="text-sm text-gray-500 hover:text-[#003b95] flex items-center gap-1">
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
          <p className="text-2xl font-bold text-[#003b95]">₹{room.pricePerMonth} <span className="text-sm font-normal text-gray-500">/ month</span></p>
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
                <MapPin className="text-[#003b95]" size={20} />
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
              <CalendarPlus className="text-[#003b95]" size={20} />
              <span>Reserve this Room</span>
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase">Check-in Date</label>
                <Calendar mode="single" selected={checkInDate || undefined} onSelect={(d) => setCheckInDate(d || null)} className="w-full border rounded-lg p-2" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase">Check-out Date</label>
                <Calendar mode="single" selected={checkOutDate || undefined} onSelect={(d) => setCheckOutDate(d || null)} className="w-full border rounded-lg p-2" />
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
                className="w-full bg-[#003b95] hover:bg-blue-800 text-white py-3 rounded-lg font-semibold text-sm cursor-pointer shadow"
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
