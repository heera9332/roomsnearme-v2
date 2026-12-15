'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  LayoutDashboard,
  Home,
  PlusCircle,
  CalendarCheck,
  CreditCard,
  User,
  LogOut,
  Loader2,
  ExternalLink,
  CheckCircle2,
  Clock,
  XCircle,
  Building,
  DollarSign,
  TrendingUp,
  MapPin,
  Save,
  ArrowLeft,
} from 'lucide-react'

import { useAuthStore } from '@/store/auth-store'
import { axios } from '@/lib/axios'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { GoogleConnectionCard } from '@/features/auth/components/google-connection-card'
import type { Booking, Room } from '@/payload-types'

const ROOM_STATUS_OPTIONS = [
  { value: 'active', label: 'Active (Available)' },
  { value: 'booked', label: 'Booked (Occupied)' },
  { value: 'inactive', label: 'Inactive (Hidden)' },
] as const

const CITY_OPTIONS = [
  { value: 'bhopal', label: 'Bhopal' },
  { value: 'indore', label: 'Indore' },
  { value: 'sagar', label: 'Sagar' },
  { value: 'damoh', label: 'Damoh' },
  { value: 'jabalpur', label: 'Jabalpur' },
  { value: 'bina', label: 'Bina' },
] as const

const ROOM_TYPE_OPTIONS = [
  { value: '1rk', label: '1 RK' },
  { value: '1bhk', label: '1 BHK' },
  { value: '2bhk', label: '2 BHK' },
  { value: '3bhk', label: '3 BHK' },
  { value: 'pg_male', label: 'PG (Male)' },
  { value: 'pg_female', label: 'PG (Female)' },
  { value: 'hostel', label: 'Hostel' },
  { value: 'shared', label: 'Shared Room' },
  { value: 'other', label: 'Other' },
] as const

const FURNISHING_OPTIONS = [
  { value: 'unfurnished', label: 'Unfurnished' },
  { value: 'semi', label: 'Semi-Furnished' },
  { value: 'furnished', label: 'Fully Furnished' },
] as const

type VendorTab = 'overview' | 'rooms' | 'add-room' | 'bookings' | 'payout' | 'account'

function VendorDashboardContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const activeTabParam = (searchParams.get('tab') as VendorTab) || 'overview'
  const { user, isAuthenticated, isLoading: authLoading, hasCheckedAuth, fetchMe, logout, updateProfile } = useAuthStore()

  const [tab, setTab] = useState<VendorTab>(activeTabParam)
  const [rooms, setRooms] = useState<Room[]>([])
  const [loadingRooms, setLoadingRooms] = useState(false)
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loadingBookings, setLoadingBookings] = useState(false)

  // Status message state
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [saving, setSaving] = useState(false)

  // Payout / UPI Form
  const [payoutUpi, setPayoutUpi] = useState('')
  const [payoutPhone, setPayoutPhone] = useState('')

  // New Room Form
  const [newRoom, setNewRoom] = useState({
    title: '',
    city: 'bhopal',
    state: 'mp',
    area: '',
    type: '1bhk',
    pricePerMonth: 5000,
    furnishing: 'semi',
    maxAllowedMembers: 2,
    googleMapLink: '',
    amenities: 'WiFi, RO Water, Parking',
    status: 'active',
  })

  useEffect(() => {
    if (activeTabParam && activeTabParam !== tab) {
      setTab(activeTabParam)
    }
  }, [activeTabParam])

  const changeTab = (nextTab: VendorTab) => {
    setTab(nextTab)
    setMsg(null)
    router.push(`/dashboard?tab=${nextTab}`, { scroll: false })
  }

  useEffect(() => {
    fetchMe()
  }, [fetchMe])

  useEffect(() => {
    if (user) {
      setPayoutUpi(user.upi || '')
      setPayoutPhone(user.phone || '')
    }
  }, [user])

  const roles = (user?.roles as string[]) || []
  const isVendorOrAdmin = roles.includes('vendor') || roles.includes('admin')

  // Load Vendor's Rooms
  const loadVendorRooms = async () => {
    if (!user?.id) return
    setLoadingRooms(true)
    try {
      // If admin, can see all; if vendor, sees own rooms
      const query = roles.includes('admin')
        ? '/api/rooms?depth=1&sort=-createdAt'
        : `/api/rooms?where[vendor][equals]=${user.id}&depth=1&sort=-createdAt`

      const res = await axios.get(query)
      setRooms(res.data?.docs || [])
    } catch {
      // ignore
    } finally {
      setLoadingRooms(false)
    }
  }

  // Load Bookings for Vendor's Rooms
  const loadVendorBookings = async () => {
    if (!user?.id) return
    setLoadingBookings(true)
    try {
      const query = roles.includes('admin')
        ? '/api/bookings?depth=2&sort=-createdAt'
        : `/api/bookings?where[vendor][equals]=${user.id}&depth=2&sort=-createdAt`

      const res = await axios.get(query)
      setBookings(res.data?.docs || [])
    } catch {
      // ignore
    } finally {
      setLoadingBookings(false)
    }
  }

  useEffect(() => {
    if (hasCheckedAuth && isAuthenticated && user && isVendorOrAdmin) {
      loadVendorRooms()
      loadVendorBookings()
    }
  }, [user, isVendorOrAdmin, hasCheckedAuth, isAuthenticated])

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault()
    setMsg(null)
    setSaving(true)

    try {
      const amenitiesArray = newRoom.amenities
        .split(',')
        .map((a) => ({ amenity: a.trim() }))
        .filter((a) => a.amenity.length > 0)

      const payload = {
        title: newRoom.title.trim(),
        city: newRoom.city,
        state: newRoom.state,
        area: newRoom.area.trim(),
        type: newRoom.type,
        pricePerMonth: Number(newRoom.pricePerMonth),
        furnishing: newRoom.furnishing,
        maxAllowedMembers: Number(newRoom.maxAllowedMembers),
        googleMapLink: newRoom.googleMapLink.trim(),
        amenities: amenitiesArray,
        status: newRoom.status,
        vendor: user?.id,
      }

      await axios.post('/api/rooms', payload)
      setMsg({ type: 'success', text: 'Room listing published successfully!' })
      setNewRoom({
        title: '',
        city: 'bhopal',
        state: 'mp',
        area: '',
        type: '1bhk',
        pricePerMonth: 5000,
        furnishing: 'semi',
        maxAllowedMembers: 2,
        googleMapLink: '',
        amenities: 'WiFi, RO Water, Parking',
        status: 'active',
      })
      loadVendorRooms()
      setTab('rooms')
    } catch (err: any) {
      setMsg({ type: 'error', text: err?.response?.data?.message || 'Failed to create room.' })
    } finally {
      setSaving(false)
    }
  }

  const handleUpdateRoomStatus = async (roomId: string, newStatus: string) => {
    try {
      await axios.patch(`/api/rooms/${roomId}`, { status: newStatus })
      setRooms((prev) => prev.map((r) => (r.id === roomId ? { ...r, status: newStatus as any } : r)))
      setMsg({ type: 'success', text: `Room status updated to ${newStatus}.` })
    } catch (err: any) {
      setMsg({ type: 'error', text: 'Failed to update status.' })
    }
  }

  const handleUpdateBookingStatus = async (bookingId: string, newStatus: string) => {
    try {
      await axios.patch(`/api/bookings/${bookingId}`, { status: newStatus })
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? { ...b, status: newStatus as any } : b)))
      setMsg({ type: 'success', text: `Booking marked as ${newStatus}.` })
    } catch (err: any) {
      setMsg({ type: 'error', text: 'Failed to update booking status.' })
    }
  }

  const handleSavePayout = async (e: React.FormEvent) => {
    e.preventDefault()
    setMsg(null)
    setSaving(true)

    try {
      await updateProfile({
        upi: payoutUpi.trim(),
        phone: payoutPhone.trim(),
      })
      setMsg({ type: 'success', text: 'Payout settings saved successfully.' })
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message || 'Failed to update payout settings.' })
    } finally {
      setSaving(false)
    }
  }

  const handleLogout = async () => {
    await logout()
    router.push('/auth?action=login')
  }

  if (!hasCheckedAuth || (authLoading && !isAuthenticated)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
        <Card className="max-w-md w-full p-8 text-center shadow-md">
          <Building className="w-16 h-16 text-primary mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Vendor Portal</h1>
          <p className="text-gray-600 mb-6 text-sm">
            Sign in with your vendor account to manage your property listings, bookings, and inquiries.
          </p>
          <div className="flex flex-col gap-3">
            <Link
              href="/auth?action=login&role=vendor&redirect_to=/dashboard"
              className="w-full bg-primary text-primary-foreground py-2.5 rounded-lg font-medium hover:bg-primary/90 transition"
            >
              Sign In as Vendor
            </Link>
            <Link
              href="/auth?action=register&role=vendor&redirect_to=/dashboard"
              className="w-full bg-gray-100 text-gray-800 py-2.5 rounded-lg font-medium hover:bg-gray-200 transition"
            >
              Become a Vendor
            </Link>
          </div>
        </Card>
      </div>
    )
  }

  if (!isVendorOrAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
        <Card className="max-w-md w-full p-8 text-center shadow-md">
          <Building className="w-16 h-16 text-amber-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Vendor Access Required</h1>
          <p className="text-gray-600 mb-6 text-sm">
            You are logged in as a <strong>Customer</strong>. To list properties and access the vendor dashboard, register or switch to a Vendor account.
          </p>
          <div className="flex flex-col gap-3">
            <Link
              href="/my-account"
              className="w-full bg-gray-100 text-gray-800 py-2.5 rounded-lg font-medium hover:bg-gray-200 transition"
            >
              Go to Customer Account
            </Link>
            <Link
              href="/auth?action=register&role=vendor&redirect_to=/dashboard"
              className="w-full bg-primary text-primary-foreground py-2.5 rounded-lg font-medium hover:bg-primary/90 transition"
            >
              Create Vendor Account
            </Link>
          </div>
        </Card>
      </div>
    )
  }

  // Summary Metrics
  const activeRoomsCount = rooms.filter((r) => r.status === 'active').length
  const bookedRoomsCount = rooms.filter((r) => r.status === 'booked').length
  const totalBookingsCount = bookings.length
  const pendingBookingsCount = bookings.filter((b) => b.status === 'pending').length
  const totalRevenue = bookings
    .filter((b) => b.status === 'confirmed' || b.status === 'completed')
    .reduce((sum, b) => sum + (b.totalAmount || 0), 0)

  return (
    <div className="min-h-screen flex flex-col">
      {/* Vendor Top Bar */}
      <header className="bg-white border-b sticky top-0 z-40 px-4 md:px-8 py-3.5 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="/images/logo.png"
              alt="roomsnearme"
              width={38}
              height={38}
              className="w-[38px] object-contain"
            />
            <span className="font-bold text-gray-900 hidden sm:inline text-lg">Vendor Portal</span>
          </Link>
          <span className="text-xs bg-blue-100 text-blue-700 font-semibold px-2 py-0.5 rounded-full uppercase">
            {roles.includes('admin') ? 'Admin Mode' : 'Vendor'}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="hidden md:flex items-center gap-1 text-xs text-gray-600 hover:text-primary font-medium"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Website
          </Link>
          <Separator orientation="vertical" className="h-6 hidden md:block" />
          <div className="flex items-center gap-2 text-sm">
            <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-xs">
              {user.name?.charAt(0) || 'V'}
            </div>
            <span className="font-medium text-gray-800 hidden sm:inline">{user.name || user.username}</span>
          </div>
          <Button variant="ghost" size="sm" onClick={handleLogout} className="text-red-600 hover:bg-red-50 text-xs">
            <LogOut className="w-4 h-4 mr-1" /> Sign Out
          </Button>
        </div>
      </header>

      {/* Main Vendor Dashboard Layout */}
      <div className="flex-1 flex flex-col md:flex-row max-w-7xl w-full mx-auto p-4 md:p-6 gap-6">
        {/* Vendor Sidebar */}
        <aside className="w-full md:w-64 shrink-0">
          <Card className="p-3 shadow-sm border rounded-xl sticky top-20">
            <nav className="flex flex-row md:flex-col gap-1 overflow-x-auto">
              <button
                onClick={() => changeTab('overview')}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition text-left whitespace-nowrap ${
                  tab === 'overview' ? 'bg-primary text-primary-foreground' : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <LayoutDashboard className="w-4 h-4 shrink-0" />
                Overview
              </button>

              <button
                onClick={() => changeTab('rooms')}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition text-left whitespace-nowrap ${
                  tab === 'rooms' ? 'bg-primary text-primary-foreground' : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Home className="w-4 h-4 shrink-0" />
                My Listings ({rooms.length})
              </button>

              <button
                onClick={() => changeTab('add-room')}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition text-left whitespace-nowrap ${
                  tab === 'add-room' ? 'bg-primary text-primary-foreground' : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <PlusCircle className="w-4 h-4 shrink-0" />
                Add New Room
              </button>

              <button
                onClick={() => changeTab('bookings')}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition text-left whitespace-nowrap ${
                  tab === 'bookings' ? 'bg-primary text-primary-foreground' : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <CalendarCheck className="w-4 h-4 shrink-0" />
                Bookings & Inquiries
                {pendingBookingsCount > 0 && (
                  <span className="ml-auto bg-amber-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">
                    {pendingBookingsCount}
                  </span>
                )}
              </button>

              <button
                onClick={() => changeTab('payout')}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition text-left whitespace-nowrap ${
                  tab === 'payout' ? 'bg-primary text-primary-foreground' : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <CreditCard className="w-4 h-4 shrink-0" />
                Payout (UPI)
              </button>

              <button
                onClick={() => changeTab('account')}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition text-left whitespace-nowrap ${
                  tab === 'account' ? 'bg-primary text-primary-foreground' : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <User className="w-4 h-4 shrink-0" />
                Account & Google
              </button>

              {roles.includes('admin') && (
                <>
                  <div className="border-t my-1 hidden md:block" />
                  <Link
                    href="/admin"
                    prefetch={false}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-purple-700 hover:bg-purple-50 transition text-left"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Payload CMS Admin
                  </Link>
                </>
              )}
            </nav>
          </Card>
        </aside>

        {/* Vendor Content Area */}
        <main className="flex-1 min-w-0">
          {msg && (
            <Alert className="mb-6" variant={msg.type === 'error' ? 'destructive' : 'default'}>
              <AlertTitle>{msg.type === 'error' ? 'Error' : 'Success'}</AlertTitle>
              <AlertDescription>{msg.text}</AlertDescription>
            </Alert>
          )}

          {/* ========== TAB: OVERVIEW ========== */}
          {tab === 'overview' && (
            <div className="space-y-6">
              {/* Metric Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="p-5 border shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Listings</p>
                      <p className="text-2xl font-bold text-gray-900 mt-1">{rooms.length}</p>
                      <p className="text-xs text-green-600 mt-1">{activeRoomsCount} active</p>
                    </div>
                    <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                      <Home className="w-5 h-5" />
                    </div>
                  </div>
                </Card>

                <Card className="p-5 border shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Booked Units</p>
                      <p className="text-2xl font-bold text-gray-900 mt-1">{bookedRoomsCount}</p>
                      <p className="text-xs text-gray-500 mt-1">Currently occupied</p>
                    </div>
                    <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                  </div>
                </Card>

                <Card className="p-5 border shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Bookings</p>
                      <p className="text-2xl font-bold text-gray-900 mt-1">{totalBookingsCount}</p>
                      <p className="text-xs text-amber-600 mt-1">{pendingBookingsCount} pending review</p>
                    </div>
                    <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                      <CalendarCheck className="w-5 h-5" />
                    </div>
                  </div>
                </Card>

                <Card className="p-5 border shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Revenue</p>
                      <p className="text-2xl font-bold text-gray-900 mt-1">₹{totalRevenue}</p>
                      <p className="text-xs text-gray-500 mt-1">From confirmed stays</p>
                    </div>
                    <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                      <DollarSign className="w-5 h-5" />
                    </div>
                  </div>
                </Card>
              </div>

              {/* Quick Actions & Recent Bookings */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="p-6 border shadow-sm lg:col-span-2">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-gray-900 text-lg">Recent Booking Inquiries</h3>
                    <Button variant="ghost" size="sm" onClick={() => setTab('bookings')} className="text-xs text-primary">
                      View All
                    </Button>
                  </div>
                  {bookings.length === 0 ? (
                    <p className="text-sm text-gray-500 py-6 text-center">No bookings received yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {bookings.slice(0, 4).map((b) => (
                        <div
                          key={b.id}
                          className="flex items-center justify-between p-3 rounded-lg border bg-gray-50/50 text-sm"
                        >
                          <div>
                            <p className="font-semibold text-gray-900">{b.bookingCode || b.id}</p>
                            <p className="text-xs text-gray-500">
                              ₹{b.totalAmount || 0} •{' '}
                              <span className="capitalize">{b.status}</span>
                            </p>
                          </div>
                          <div className="flex gap-2">
                            {b.status === 'pending' && (
                              <Button
                                size="sm"
                                onClick={() => handleUpdateBookingStatus(b.id, 'confirmed')}
                                className="h-8 bg-green-600 hover:bg-green-700 text-white text-xs"
                              >
                                Confirm
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>

                {/* Quick Add CTA */}
                <Card className="p-6 border shadow-sm flex flex-col justify-between bg-gradient-to-br from-blue-900 to-indigo-900 text-white">
                  <div>
                    <h3 className="font-bold text-lg mb-2">Have a New Room?</h3>
                    <p className="text-blue-200 text-sm leading-relaxed">
                      List your room, PG, or flat today. Get direct inquiries from verified tenants in your city.
                    </p>
                  </div>
                  <Button
                    onClick={() => setTab('add-room')}
                    className="mt-6 bg-amber-400 text-gray-900 font-semibold hover:bg-amber-300 transition w-full"
                  >
                    <PlusCircle className="w-4 h-4 mr-2" /> Add New Listing
                  </Button>
                </Card>
              </div>
            </div>
          )}

          {/* ========== TAB: ROOMS LIST ========== */}
          {tab === 'rooms' && (
            <Card className="p-6 shadow-sm border">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">My Room Listings</h2>
                  <p className="text-xs text-gray-500 mt-1">Manage status, prices, and details of your properties.</p>
                </div>
                <Button onClick={() => setTab('add-room')} className="text-xs">
                  <PlusCircle className="w-4 h-4 mr-1" /> Add Listing
                </Button>
              </div>
              <Separator className="mb-6" />

              {loadingRooms ? (
                <div className="py-12 text-center text-gray-500">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-primary" />
                  Loading your properties...
                </div>
              ) : rooms.length === 0 ? (
                <div className="py-12 text-center">
                  <Home className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-600 font-medium">No room listings yet</p>
                  <p className="text-xs text-gray-400 mt-1 mb-4">Click below to publish your first property.</p>
                  <Button onClick={() => setTab('add-room')} className="text-sm">
                    Add Room Listing
                  </Button>
                </div>
              ) : (
                <div className="divide-y">
                  {rooms.map((room) => (
                    <div key={room.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex gap-4 items-center">
                        <div className="relative w-20 h-16 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                          <Image
                            src={(room.featuredImage as any)?.url || '/images/placeholder.avif'}
                            alt={room.title}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <div>
                          <h3 className="font-bold text-gray-900 text-sm">{room.title}</h3>
                          <p className="text-xs text-gray-500">
                            {room.city?.toUpperCase()} • {room.type?.toUpperCase()} • {room.furnishing}
                          </p>
                          <p className="text-sm font-semibold text-primary mt-1">₹{room.pricePerMonth} / month</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        <Select
                          value={room.status || 'active'}
                          onValueChange={(value) => handleUpdateRoomStatus(room.id, value)}
                        >
                          <SelectTrigger
                            className={`h-8 w-auto min-w-[155px] text-xs font-semibold px-2.5 py-1.5 rounded-lg cursor-pointer ${
                              room.status === 'active'
                                ? 'bg-green-50 text-green-700 border-green-200'
                                : room.status === 'booked'
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                          <SelectContent>
                            {ROOM_STATUS_OPTIONS.map((opt) => (
                              <SelectItem key={opt.value} value={opt.value} className="text-xs">
                                {opt.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>

                        <Link
                          href={`/rooms/${room.id}`}
                          target="_blank"
                          className="text-xs text-gray-600 hover:text-primary border px-3 py-1.5 rounded-lg flex items-center gap-1"
                        >
                          <ExternalLink className="w-3 h-3" /> View Live
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {/* ========== TAB: ADD NEW ROOM ========== */}
          {tab === 'add-room' && (
            <Card className="p-6 shadow-sm border">
              <h2 className="text-xl font-bold text-gray-900 mb-2">Create Room Listing</h2>
              <p className="text-xs text-gray-500 mb-6">Enter room information to publish on the RoomsNearMe catalog.</p>

              <form onSubmit={handleCreateRoom} className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <Label htmlFor="title">Room Title</Label>
                    <Input
                      id="title"
                      placeholder="e.g. Spacious 1 BHK near MP Nagar"
                      value={newRoom.title}
                      onChange={(e) => setNewRoom({ ...newRoom, title: e.target.value })}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="city">City</Label>
                    <Select
                      value={newRoom.city}
                      onValueChange={(value) => setNewRoom({ ...newRoom, city: value })}
                    >
                      <SelectTrigger id="city" className="bg-white cursor-pointer">
                        <SelectValue placeholder="Select city" />
                      </SelectTrigger>
                      <SelectContent>
                        {CITY_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="area">Locality / Area</Label>
                    <Input
                      id="area"
                      placeholder="e.g. MP Nagar Zone 2"
                      value={newRoom.area}
                      onChange={(e) => setNewRoom({ ...newRoom, area: e.target.value })}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="type">Room Type</Label>
                    <Select
                      value={newRoom.type}
                      onValueChange={(value) => setNewRoom({ ...newRoom, type: value })}
                    >
                      <SelectTrigger id="type" className="bg-white cursor-pointer">
                        <SelectValue placeholder="Select room type" />
                      </SelectTrigger>
                      <SelectContent>
                        {ROOM_TYPE_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="pricePerMonth">Rent per Month (₹)</Label>
                    <Input
                      id="pricePerMonth"
                      type="number"
                      min={500}
                      value={newRoom.pricePerMonth}
                      onChange={(e) => setNewRoom({ ...newRoom, pricePerMonth: Number(e.target.value) })}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="furnishing">Furnishing</Label>
                    <Select
                      value={newRoom.furnishing}
                      onValueChange={(value) => setNewRoom({ ...newRoom, furnishing: value })}
                    >
                      <SelectTrigger id="furnishing" className="bg-white cursor-pointer">
                        <SelectValue placeholder="Select furnishing" />
                      </SelectTrigger>
                      <SelectContent>
                        {FURNISHING_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="maxAllowedMembers">Max Allowed Occupants</Label>
                    <Input
                      id="maxAllowedMembers"
                      type="number"
                      min={1}
                      value={newRoom.maxAllowedMembers}
                      onChange={(e) => setNewRoom({ ...newRoom, maxAllowedMembers: Number(e.target.value) })}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <Label htmlFor="amenities">Amenities (comma-separated)</Label>
                    <Input
                      id="amenities"
                      placeholder="e.g. WiFi, RO Water, Attached Bathroom, Geyser, Parking"
                      value={newRoom.amenities}
                      onChange={(e) => setNewRoom({ ...newRoom, amenities: e.target.value })}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <Label htmlFor="googleMapLink">Google Maps Link</Label>
                    <Input
                      id="googleMapLink"
                      placeholder="https://maps.app.goo.gl/..."
                      value={newRoom.googleMapLink}
                      onChange={(e) => setNewRoom({ ...newRoom, googleMapLink: e.target.value })}
                    />
                  </div>
                </div>

                <Button type="submit" disabled={saving}>
                  {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Publish Room Listing'}
                </Button>
              </form>
            </Card>
          )}

          {/* ========== TAB: BOOKINGS ========== */}
          {tab === 'bookings' && (
            <Card className="p-6 shadow-sm border">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Tenant Bookings & Inquiries</h2>
                  <p className="text-xs text-gray-500 mt-1">Review incoming booking requests and manage reservations.</p>
                </div>
                {loadingBookings && <Loader2 className="w-4 h-4 animate-spin text-gray-500" />}
              </div>
              <Separator className="mb-6" />

              {bookings.length === 0 ? (
                <div className="py-12 text-center">
                  <CalendarCheck className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-600 font-medium">No bookings yet</p>
                  <p className="text-xs text-gray-400 mt-1">When tenants book your rooms, they will appear here.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b bg-gray-50 text-gray-600 font-medium">
                        <th className="py-3 px-3">Booking Code</th>
                        <th className="py-3 px-3">Tenant Details</th>
                        <th className="py-3 px-3">Dates</th>
                        <th className="py-3 px-3">Amount</th>
                        <th className="py-3 px-3">Status</th>
                        <th className="py-3 px-3">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {bookings.map((b) => {
                        const billing = b.billing as any
                        const tenantName = billing?.first_name
                          ? `${billing.first_name} ${billing.last_name || ''}`.trim()
                          : 'Tenant'
                        const tenantPhone = billing?.phone || 'N/A'

                        return (
                          <tr key={b.id} className="hover:bg-gray-50/50">
                            <td className="py-3 px-3 font-mono font-medium">{b.bookingCode || b.id}</td>
                            <td className="py-3 px-3">
                              <p className="font-semibold text-gray-900">{tenantName}</p>
                              <p className="text-xs text-gray-500">{tenantPhone}</p>
                            </td>
                            <td className="py-3 px-3 text-xs text-gray-600">
                              {b.items?.[0]?.checkInDate
                                ? `${new Date(b.items[0].checkInDate).toLocaleDateString()} - ${
                                    b.items[0].checkOutDate
                                      ? new Date(b.items[0].checkOutDate).toLocaleDateString()
                                      : 'N/A'
                                  }`
                                : 'Flexible'}
                            </td>
                            <td className="py-3 px-3 font-semibold text-gray-900">₹{b.totalAmount || 0}</td>
                            <td className="py-3 px-3">
                              <span
                                className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${
                                  b.status === 'confirmed'
                                    ? 'bg-green-100 text-green-700'
                                    : b.status === 'cancelled'
                                    ? 'bg-red-100 text-red-700'
                                    : b.status === 'completed'
                                    ? 'bg-blue-100 text-blue-700'
                                    : 'bg-yellow-100 text-yellow-800'
                                }`}
                              >
                                {b.status || 'pending'}
                              </span>
                            </td>
                            <td className="py-3 px-3">
                              <div className="flex gap-1.5">
                                {b.status !== 'confirmed' && (
                                  <Button
                                    size="sm"
                                    onClick={() => handleUpdateBookingStatus(b.id, 'confirmed')}
                                    className="h-7 text-xs bg-green-600 hover:bg-green-700 text-white"
                                  >
                                    Confirm
                                  </Button>
                                )}
                                {b.status !== 'cancelled' && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleUpdateBookingStatus(b.id, 'cancelled')}
                                    className="h-7 text-xs text-red-600 hover:bg-red-50"
                                  >
                                    Cancel
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}

          {/* ========== TAB: PAYOUT / UPI ========== */}
          {tab === 'payout' && (
            <Card className="p-6 shadow-sm border">
              <h2 className="text-xl font-bold text-gray-900 mb-2">Payout & Settlement Settings</h2>
              <p className="text-xs text-gray-500 mb-6">
                Enter your UPI ID to receive direct tenant payouts and rental deposits.
              </p>

              <form onSubmit={handleSavePayout} className="space-y-6 max-w-lg">
                <div>
                  <Label htmlFor="upi">UPI ID</Label>
                  <Input
                    id="upi"
                    placeholder="e.g. mobile@okaxis or name@upi"
                    value={payoutUpi}
                    onChange={(e) => setPayoutUpi(e.target.value)}
                    required
                  />
                  <p className="text-[11px] text-gray-400 mt-1">Tenant bookings can pay directly to this UPI address.</p>
                </div>

                <div>
                  <Label htmlFor="phone">Contact Phone for Payment Confirmations</Label>
                  <Input
                    id="phone"
                    placeholder="e.g. 98XXXXXXXX"
                    value={payoutPhone}
                    onChange={(e) => setPayoutPhone(e.target.value)}
                  />
                </div>

                <Button type="submit" disabled={saving}>
                  {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Save Payout Details'}
                </Button>
              </form>
            </Card>
          )}

          {/* ========== TAB: ACCOUNT & GOOGLE ========== */}
          {tab === 'account' && (
            <div className="space-y-6">
              <GoogleConnectionCard
                redirectTo="/dashboard?tab=account"
                onMessage={setMsg}
              />

              <Card className="p-6 shadow-sm border">
                <h2 className="text-xl font-bold text-gray-900 mb-2">Vendor Account Info</h2>
                <p className="text-xs text-gray-500 mb-4">
                  Manage your connected Google account above or open your full customer/account profile.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-xs text-gray-500">Name</p>
                    <p className="font-medium text-gray-900">{user.name || 'Not set'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Email</p>
                    <p className="font-medium text-gray-900">{user.email}</p>
                  </div>
                </div>
              </Card>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}

export default function VendorDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      }
    >
      <VendorDashboardContent />
    </Suspense>
  )
}
