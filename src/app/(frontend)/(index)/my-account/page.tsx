'use client'

import { useEffect, useState, Suspense } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  LayoutDashboard,
  CalendarCheck,
  Heart,
  MapPin,
  User as UserIcon,
  LogOut,
  Loader2,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Clock,
  XCircle,
} from 'lucide-react'

import { useAuthStore } from '@/store/auth-store'
import { axios } from '@/lib/axios'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Card } from '@/components/ui/card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Textarea } from '@/components/ui/textarea'
import { GoogleConnectionCard } from '@/features/auth/components/google-connection-card'
import type { Booking, Room } from '@/payload-types'

type TabType = 'dashboard' | 'bookings' | 'saved' | 'addresses' | 'account'

function MyAccountContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const activeTabParam = (searchParams.get('tab') as TabType) || 'dashboard'

  const { user, isAuthenticated, isLoading: authLoading, hasCheckedAuth, fetchMe, logout, updateProfile } = useAuthStore()

  const [activeTab, setActiveTab] = useState<TabType>(activeTabParam)
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loadingBookings, setLoadingBookings] = useState(false)
  const [savedRooms, setSavedRooms] = useState<Room[]>([])
  const [loadingSaved, setLoadingSaved] = useState(false)

  // Status message state
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [saving, setSaving] = useState(false)

  // Account details form
  const [accountForm, setAccountForm] = useState({
    name: '',
    email: '',
    phone: '',
    bio: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })

  // Address forms
  const [billing, setBilling] = useState<Record<string, string>>({})
  const [shipping, setShipping] = useState<Record<string, string>>({})
  const [shippingSameAsBilling, setShippingSameAsBilling] = useState(false)

  useEffect(() => {
    fetchMe()
  }, [fetchMe])

  useEffect(() => {
    if (user) {
      setAccountForm({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        bio: user.bio || '',
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      })
      setBilling((user.billing as any) || {})
      setShipping((user.shipping as any) || {})
    }
  }, [user])

  // Sync tab with URL
  useEffect(() => {
    if (activeTabParam && activeTabParam !== activeTab) {
      setActiveTab(activeTabParam)
    }
  }, [activeTabParam])

  const changeTab = (tab: TabType) => {
    setActiveTab(tab)
    setMsg(null)
    router.push(`/my-account?tab=${tab}`, { scroll: false })
  }

  // Fetch Bookings for Customer
  const loadBookings = async () => {
    if (!user?.id) return
    setLoadingBookings(true)
    try {
      const res = await axios.get(`/api/bookings?where[user][equals]=${user.id}&depth=2&sort=-createdAt`)
      setBookings(res.data?.docs || [])
    } catch {
      // ignore
    } finally {
      setLoadingBookings(false)
    }
  }

  // Fetch Saved Rooms
  const loadSavedRooms = async () => {
    if (!user?.id) return
    setLoadingSaved(true)
    try {
      const res = await axios.get(`/api/users/${user.id}?depth=2`)
      const fetchedUser = res.data?.doc || res.data
      if (fetchedUser?.savedRooms) {
        setSavedRooms(fetchedUser.savedRooms)
      }
    } catch {
      // ignore
    } finally {
      setLoadingSaved(false)
    }
  }

  useEffect(() => {
    if (!hasCheckedAuth || !isAuthenticated || !user?.id) return
    if (activeTab === 'bookings') {
      loadBookings()
    } else if (activeTab === 'saved') {
      loadSavedRooms()
    }
  }, [activeTab, user, hasCheckedAuth, isAuthenticated])

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault()
    setMsg(null)
    setSaving(true)

    try {
      if (accountForm.newPassword) {
        if (accountForm.newPassword !== accountForm.confirmPassword) {
          throw new Error('New passwords do not match.')
        }
        if (accountForm.newPassword.length < 6) {
          throw new Error('Password must be at least 6 characters.')
        }
      }

      const updateData: any = {
        name: accountForm.name,
        phone: accountForm.phone,
        bio: accountForm.bio,
      }

      if (accountForm.newPassword) {
        updateData.password = accountForm.newPassword
      }

      await updateProfile(updateData)
      setMsg({ type: 'success', text: 'Account details updated successfully.' })
      setAccountForm((prev) => ({ ...prev, newPassword: '', confirmPassword: '', currentPassword: '' }))
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message || 'Failed to update account details.' })
    } finally {
      setSaving(false)
    }
  }

  const handleSaveAddresses = async (e: React.FormEvent) => {
    e.preventDefault()
    setMsg(null)
    setSaving(true)

    try {
      const finalShipping = shippingSameAsBilling ? { ...billing } : shipping
      await updateProfile({
        billing: billing as any,
        shipping: finalShipping as any,
      })
      setMsg({ type: 'success', text: 'Addresses saved successfully.' })
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message || 'Failed to save addresses.' })
    } finally {
      setSaving(false)
    }
  }

  const handleRemoveSaved = async (roomId: string) => {
    if (!user?.id) return
    try {
      const updatedSaved = savedRooms.filter((r) => r.id !== roomId)
      setSavedRooms(updatedSaved)
      await updateProfile({
        savedRooms: updatedSaved.map((r) => r.id) as any,
      })
      setMsg({ type: 'success', text: 'Room removed from saved list.' })
    } catch (err: any) {
      setMsg({ type: 'error', text: 'Failed to remove saved room.' })
    }
  }

  const handleLogout = async () => {
    await logout()
    router.push('/auth?action=login')
  }

  if (!hasCheckedAuth || (authLoading && !isAuthenticated)) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <Card className="p-8 shadow-sm">
          <UserIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">My Account</h1>
          <p className="text-gray-600 mb-6 max-w-md mx-auto">
            Please sign in to access your customer dashboard, manage your bookings, and view saved rooms.
          </p>
          <div className="flex gap-4 justify-center">
            <Link
              href="/auth?action=login&redirect_to=/my-account"
              className="bg-primary text-primary-foreground px-6 py-2.5 rounded-lg font-medium hover:bg-primary/90 transition"
            >
              Sign In
            </Link>
            <Link
              href="/auth?action=register&role=customer&redirect_to=/my-account"
              className="bg-gray-100 text-gray-800 px-6 py-2.5 rounded-lg font-medium hover:bg-gray-200 transition"
            >
              Create Account
            </Link>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      {/* Breadcrumb Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">My Account</h1>
        <p className="text-sm text-gray-500 mt-1">
          Welcome back, <span className="font-semibold text-gray-800">{user.name || user.username}</span>!
        </p>
      </div>

      {msg && (
        <Alert className="mb-6" variant={msg.type === 'error' ? 'destructive' : 'default'}>
          <AlertTitle>{msg.type === 'error' ? 'Error' : 'Success'}</AlertTitle>
          <AlertDescription>{msg.text}</AlertDescription>
        </Alert>
      )}

      {/* WooCommerce Classic 2-Column Layout */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Navigation Sidebar */}
        <aside className="md:col-span-1">
          <Card className="p-3 shadow-sm border rounded-xl overflow-hidden sticky top-24">
            <div className="p-3 border-b bg-gray-50/70 rounded-lg mb-2 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm">
                {user.name?.charAt(0) || 'C'}
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-semibold text-gray-900 truncate">{user.name || 'Customer'}</p>
                <p className="text-xs text-gray-500 truncate">{user.email}</p>
              </div>
            </div>

            <nav className="flex flex-col gap-1">
              <button
                onClick={() => changeTab('dashboard')}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition text-left ${
                  activeTab === 'dashboard'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </button>

              <button
                onClick={() => changeTab('bookings')}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition text-left ${
                  activeTab === 'bookings'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <CalendarCheck className="w-4 h-4" />
                Bookings & Orders
              </button>

              <button
                onClick={() => changeTab('saved')}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition text-left ${
                  activeTab === 'saved'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Heart className="w-4 h-4" />
                Saved Rooms
              </button>

              <button
                onClick={() => changeTab('addresses')}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition text-left ${
                  activeTab === 'addresses'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <MapPin className="w-4 h-4" />
                Addresses
              </button>

              <button
                onClick={() => changeTab('account')}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition text-left ${
                  activeTab === 'account'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <UserIcon className="w-4 h-4" />
                Account Details
              </button>

              <div className="border-t my-2" />

              <button
                onClick={handleLogout}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition text-left"
              >
                <LogOut className="w-4 h-4" />
                Log out
              </button>
            </nav>
          </Card>
        </aside>

        {/* Content Area */}
        <main className="md:col-span-3">
          {/* ========== TAB: DASHBOARD ========== */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <Card className="p-6 shadow-sm border">
                <h2 className="text-xl font-bold text-gray-900 mb-2">Hello, {user.name || user.username}</h2>
                <p className="text-gray-600 text-sm leading-relaxed mb-6">
                  From your account dashboard you can view your{' '}
                  <button onClick={() => changeTab('bookings')} className="text-primary underline font-medium">
                    recent bookings
                  </button>
                  , manage your{' '}
                  <button onClick={() => changeTab('addresses')} className="text-primary underline font-medium">
                    billing and shipping addresses
                  </button>
                  , and{' '}
                  <button onClick={() => changeTab('account')} className="text-primary underline font-medium">
                    edit your password and account details
                  </button>
                  .
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div
                    onClick={() => changeTab('bookings')}
                    className="p-4 border rounded-xl hover:border-primary transition cursor-pointer bg-gray-50/50 hover:bg-accent/50"
                  >
                    <CalendarCheck className="w-6 h-6 text-primary mb-2" />
                    <h3 className="font-semibold text-gray-900">My Bookings</h3>
                    <p className="text-xs text-gray-500 mt-1">Track booking statuses and rent schedules</p>
                  </div>

                  <div
                    onClick={() => changeTab('saved')}
                    className="p-4 border rounded-xl hover:border-primary transition cursor-pointer bg-gray-50/50 hover:bg-accent/50"
                  >
                    <Heart className="w-6 h-6 text-red-500 mb-2" />
                    <h3 className="font-semibold text-gray-900">Saved Rooms</h3>
                    <p className="text-xs text-gray-500 mt-1">View shortlisted properties and rentals</p>
                  </div>

                  <div
                    onClick={() => changeTab('addresses')}
                    className="p-4 border rounded-xl hover:border-primary transition cursor-pointer bg-gray-50/50 hover:bg-accent/50"
                  >
                    <MapPin className="w-6 h-6 text-emerald-600 mb-2" />
                    <h3 className="font-semibold text-gray-900">Addresses</h3>
                    <p className="text-xs text-gray-500 mt-1">Update billing and contact information</p>
                  </div>
                </div>
              </Card>

              {/* Browse Rooms CTA */}
              <Card className="p-6 bg-gradient-to-r from-blue-900 to-indigo-800 text-white rounded-xl shadow-sm">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-bold text-white">Looking for your next home?</h3>
                    <p className="text-blue-100 text-sm mt-1">
                      Explore verified 1 RK, 1 BHK, 2 BHK, and PG listings in top cities.
                    </p>
                  </div>
                  <Link
                    href="/rooms"
                    className="bg-amber-400 text-gray-900 px-5 py-2.5 rounded-lg font-semibold text-sm hover:bg-amber-300 transition whitespace-nowrap shadow"
                  >
                    Browse Rooms
                  </Link>
                </div>
              </Card>
            </div>
          )}

          {/* ========== TAB: BOOKINGS ========== */}
          {activeTab === 'bookings' && (
            <Card className="p-6 shadow-sm border">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">Your Bookings</h2>
                {loadingBookings && <Loader2 className="w-4 h-4 animate-spin text-gray-500" />}
              </div>
              <Separator className="mb-6" />

              {loadingBookings ? (
                <div className="py-12 text-center text-gray-500">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-primary" />
                  Loading your bookings...
                </div>
              ) : bookings.length === 0 ? (
                <div className="py-12 text-center">
                  <CalendarCheck className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-600 font-medium">No bookings found</p>
                  <p className="text-xs text-gray-400 mt-1 mb-4">You haven&apos;t booked any rooms yet.</p>
                  <Link
                    href="/rooms"
                    className="bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 transition inline-block"
                  >
                    Find a Room
                  </Link>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b bg-gray-50 text-gray-600 font-medium">
                        <th className="py-3 px-3">Booking Code</th>
                        <th className="py-3 px-3">Room</th>
                        <th className="py-3 px-3">Dates</th>
                        <th className="py-3 px-3">Total</th>
                        <th className="py-3 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {bookings.map((b) => {
                        const firstItem = b.items?.[0]
                        const roomTitle = typeof firstItem?.room === 'object' ? firstItem.room?.title : 'Room'
                        const roomId = typeof firstItem?.room === 'object' ? firstItem.room?.id : firstItem?.room

                        return (
                          <tr key={b.id} className="hover:bg-gray-50/50">
                            <td className="py-3 px-3 font-mono font-medium text-gray-900">
                              <div>{b.bookingCode || b.id}</div>
                              {b.order && (
                                <div className="text-[11px] text-gray-400 font-sans">
                                  Order: {typeof b.order === 'object' ? b.order.id : b.order}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-3">
                              {roomId ? (
                                <Link href={`/rooms/${roomId}`} className="text-primary hover:underline font-medium">
                                  {roomTitle}
                                </Link>
                              ) : (
                                <span>{roomTitle}</span>
                              )}
                            </td>
                            <td className="py-3 px-3 text-gray-600 text-xs">
                              {firstItem?.checkInDate
                                ? `${new Date(firstItem.checkInDate).toLocaleDateString()} - ${
                                    firstItem.checkOutDate
                                      ? new Date(firstItem.checkOutDate).toLocaleDateString()
                                      : 'N/A'
                                  }`
                                : 'Flexible'}
                            </td>
                            <td className="py-3 px-3 font-semibold text-gray-900">₹{b.totalAmount || 0}</td>
                            <td className="py-3 px-3">
                              <span
                                className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full font-medium capitalize ${
                                  b.status === 'confirmed'
                                    ? 'bg-green-100 text-green-700'
                                    : b.status === 'cancelled'
                                    ? 'bg-red-100 text-red-700'
                                    : b.status === 'completed'
                                    ? 'bg-blue-100 text-blue-700'
                                    : 'bg-yellow-100 text-yellow-800'
                                }`}
                              >
                                {b.status === 'confirmed' && <CheckCircle2 className="w-3 h-3" />}
                                {b.status === 'pending' && <Clock className="w-3 h-3" />}
                                {b.status === 'cancelled' && <XCircle className="w-3 h-3" />}
                                {b.status || 'pending'}
                              </span>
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

          {/* ========== TAB: SAVED ROOMS ========== */}
          {activeTab === 'saved' && (
            <Card className="p-6 shadow-sm border">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">Saved Rooms (Wishlist)</h2>
                {loadingSaved && <Loader2 className="w-4 h-4 animate-spin text-gray-500" />}
              </div>
              <Separator className="mb-6" />

              {savedRooms.length === 0 ? (
                <div className="py-12 text-center">
                  <Heart className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-600 font-medium">No saved rooms yet</p>
                  <p className="text-xs text-gray-400 mt-1 mb-4">Save properties you like to view them easily later.</p>
                  <Link
                    href="/rooms"
                    className="bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 transition inline-block"
                  >
                    Browse Catalog
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {savedRooms.map((room) => (
                    <Card key={room.id} className="p-4 border rounded-xl overflow-hidden flex flex-col justify-between">
                      <div>
                        <div className="relative aspect-[16/9] w-full rounded-lg overflow-hidden bg-gray-100 mb-3">
                          <Image
                            src={(room.featuredImage as any)?.url || '/images/placeholder.avif'}
                            alt={room.title}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <h3 className="font-bold text-gray-900 line-clamp-1">{room.title}</h3>
                        <p className="text-xs text-gray-500 mt-1">
                          {room.city} • {room.type}
                        </p>
                        <p className="text-primary font-bold mt-2">₹{room.pricePerMonth} / month</p>
                      </div>

                      <div className="flex gap-2 mt-4">
                        <Link
                          href={`/rooms/${room.id}`}
                          className="flex-1 bg-primary text-primary-foreground text-center py-2 rounded-lg text-xs font-medium hover:bg-primary/90 transition"
                        >
                          View Details
                        </Link>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRemoveSaved(room.id)}
                          className="text-red-600 hover:bg-red-50 text-xs"
                        >
                          Remove
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </Card>
          )}

          {/* ========== TAB: ADDRESSES ========== */}
          {activeTab === 'addresses' && (
            <Card className="p-6 shadow-sm border">
              <h2 className="text-xl font-bold text-gray-900 mb-2">Addresses</h2>
              <p className="text-sm text-gray-500 mb-6">
                The following addresses will be used on the checkout page by default.
              </p>

              <form onSubmit={handleSaveAddresses} className="space-y-8">
                {/* Billing Address */}
                <div>
                  <h3 className="font-semibold text-gray-900 text-base mb-3 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-primary" />
                    Billing Address
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="billingFirstName">First Name</Label>
                      <Input
                        id="billingFirstName"
                        value={billing.billingFirstName || ''}
                        onChange={(e) => setBilling({ ...billing, billingFirstName: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="billingLastName">Last Name</Label>
                      <Input
                        id="billingLastName"
                        value={billing.billingLastName || ''}
                        onChange={(e) => setBilling({ ...billing, billingLastName: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="billingPhone">Phone Number</Label>
                      <Input
                        id="billingPhone"
                        value={billing.billingPhone || ''}
                        onChange={(e) => setBilling({ ...billing, billingPhone: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="billingEmail">Billing Email</Label>
                      <Input
                        id="billingEmail"
                        type="email"
                        value={billing.billingEmail || ''}
                        onChange={(e) => setBilling({ ...billing, billingEmail: e.target.value })}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <Label htmlFor="billingAddress1">Street Address</Label>
                      <Input
                        id="billingAddress1"
                        value={billing.billingAddress1 || ''}
                        onChange={(e) => setBilling({ ...billing, billingAddress1: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="billingCity">Town / City</Label>
                      <Input
                        id="billingCity"
                        value={billing.billingCity || ''}
                        onChange={(e) => setBilling({ ...billing, billingCity: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="billingState">State</Label>
                      <Input
                        id="billingState"
                        value={billing.billingState || ''}
                        onChange={(e) => setBilling({ ...billing, billingState: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="billingPostcode">PIN Code / Postal Code</Label>
                      <Input
                        id="billingPostcode"
                        value={billing.billingPostcode || ''}
                        onChange={(e) => setBilling({ ...billing, billingPostcode: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="billingCountry">Country</Label>
                      <Input
                        id="billingCountry"
                        value={billing.billingCountry || 'India'}
                        onChange={(e) => setBilling({ ...billing, billingCountry: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Shipping Address */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-gray-900 text-base flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-emerald-600" />
                      Shipping / Current Address
                    </h3>
                    <label className="text-xs text-gray-600 flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={shippingSameAsBilling}
                        onChange={(e) => setShippingSameAsBilling(e.target.checked)}
                        className="rounded text-primary accent-primary"
                      />
                      Same as Billing
                    </label>
                  </div>

                  {!shippingSameAsBilling && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="shippingFirstName">First Name</Label>
                        <Input
                          id="shippingFirstName"
                          value={shipping.shippingFirstName || ''}
                          onChange={(e) => setShipping({ ...shipping, shippingFirstName: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="shippingLastName">Last Name</Label>
                        <Input
                          id="shippingLastName"
                          value={shipping.shippingLastName || ''}
                          onChange={(e) => setShipping({ ...shipping, shippingLastName: e.target.value })}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <Label htmlFor="shippingAddress1">Street Address</Label>
                        <Input
                          id="shippingAddress1"
                          value={shipping.shippingAddress1 || ''}
                          onChange={(e) => setShipping({ ...shipping, shippingAddress1: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="shippingCity">Town / City</Label>
                        <Input
                          id="shippingCity"
                          value={shipping.shippingCity || ''}
                          onChange={(e) => setShipping({ ...shipping, shippingCity: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="shippingState">State</Label>
                        <Input
                          id="shippingState"
                          value={shipping.shippingState || ''}
                          onChange={(e) => setShipping({ ...shipping, shippingState: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="shippingPostcode">PIN Code / Postal Code</Label>
                        <Input
                          id="shippingPostcode"
                          value={shipping.shippingPostcode || ''}
                          onChange={(e) => setShipping({ ...shipping, shippingPostcode: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="shippingCountry">Country</Label>
                        <Input
                          id="shippingCountry"
                          value={shipping.shippingCountry || 'India'}
                          onChange={(e) => setShipping({ ...shipping, shippingCountry: e.target.value })}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <Button type="submit" disabled={saving}>
                  {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Save Addresses'}
                </Button>
              </form>
            </Card>
          )}

          {/* ========== TAB: ACCOUNT DETAILS ========== */}
          {activeTab === 'account' && (
            <div className="space-y-6">
              <GoogleConnectionCard
                redirectTo="/my-account?tab=account"
                onMessage={setMsg}
              />

              <Card className="p-6 shadow-sm border">
                <h2 className="text-xl font-bold text-gray-900 mb-2">Account Details</h2>
                <p className="text-sm text-gray-500 mb-6">Manage your profile details and change your password.</p>

                <form onSubmit={handleSaveAccount} className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="name">Full Name</Label>
                      <Input
                        id="name"
                        value={accountForm.name}
                        onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="phone">Phone Number</Label>
                      <Input
                        id="phone"
                        value={accountForm.phone}
                        onChange={(e) => setAccountForm({ ...accountForm, phone: e.target.value })}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <Label htmlFor="email">Email Address</Label>
                      <Input id="email" value={accountForm.email} disabled className="bg-gray-50 text-gray-500" />
                      <p className="text-[11px] text-gray-400 mt-1">Email cannot be changed directly.</p>
                    </div>
                    <div className="sm:col-span-2">
                      <Label htmlFor="bio">Bio / Notes</Label>
                      <Textarea
                        id="bio"
                        value={accountForm.bio}
                        onChange={(e) => setAccountForm({ ...accountForm, bio: e.target.value })}
                        placeholder="Brief note about yourself"
                      />
                    </div>
                  </div>

                  <Separator />

                  <div>
                    <h3 className="font-semibold text-gray-900 text-base mb-3">Password Change</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="newPassword">New Password (leave blank to leave unchanged)</Label>
                        <Input
                          id="newPassword"
                          type="password"
                          placeholder="••••••••"
                          value={accountForm.newPassword}
                          onChange={(e) => setAccountForm({ ...accountForm, newPassword: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="confirmPassword">Confirm New Password</Label>
                        <Input
                          id="confirmPassword"
                          type="password"
                          placeholder="••••••••"
                          value={accountForm.confirmPassword}
                          onChange={(e) => setAccountForm({ ...accountForm, confirmPassword: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>

                  <Button type="submit" disabled={saving}>
                    {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Save Changes'}
                  </Button>
                </form>
              </Card>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}

export default function MyAccountPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      }
    >
      <MyAccountContent />
    </Suspense>
  )
}
