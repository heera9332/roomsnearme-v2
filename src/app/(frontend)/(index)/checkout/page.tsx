/* eslint-disable @typescript-eslint/ban-ts-comment */
'use client'

import './page.css'
import { useCartStore } from '@/store/cart-store'
import { useAuthStore } from '@/store/auth-store'
import { RoomsAuthGuard } from '@/components/rooms-auth-guard'
import { Loader2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import Image from 'next/image'
import { axios } from '@/lib/axios'
import { useRouter } from 'next/navigation'
import { calculateRoomLineTotal } from '@/lib/booking-pricing'

function normalizeCountryCode(raw?: string): string {
  const val = (raw || '').trim()
  if (!val) return 'IN'
  if (val.toLowerCase() === 'india') return 'IN'
  if (val.length === 2) return val.toUpperCase()
  return 'IN'
}

const emptyBilling = {
  first_name: '',
  last_name: '',
  company: '',
  address_1: '',
  address_2: '',
  city: '',
  state: '',
  postcode: '',
  country: 'IN',
  email: '',
  phone: '',
}
const emptyShipping = {
  first_name: '',
  last_name: '',
  company: '',
  address_1: '',
  address_2: '',
  city: '',
  state: '',
  postcode: '',
  country: 'IN',
}

export default function CheckoutPage() {
  const { user, isAuthenticated, isLoading: authLoading, hasCheckedAuth, fetchMe } = useAuthStore()
  const items = useCartStore((s) => s.items)
  const clearCart = useCartStore((s) => s.clearCart)
  const router = useRouter()

  useEffect(() => {
    fetchMe()
  }, [fetchMe])

  // Main email, name, role for the user
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')

  // Address info
  const [billing, setBilling] = useState({ ...emptyBilling })
  const [shipping, setShipping] = useState({ ...emptyShipping })
  const [shippingSame, setShippingSame] = useState(true)

  // Pre-fill user details from authenticated profile
  useEffect(() => {
    if (!user) return
    setEmail((prev) => prev || user.email || '')
    setName((prev) => prev || user.name || '')
    setUsername((prev) => prev || user.username || user.phone || '')
    setBilling((prev) => ({
      ...prev,
      first_name: prev.first_name || user.billing?.billingFirstName || user.name?.split(' ')[0] || '',
      last_name:
        prev.last_name ||
        user.billing?.billingLastName ||
        user.name?.split(' ').slice(1).join(' ') ||
        '',
      company: prev.company || user.billing?.billingCompany || '',
      address_1: prev.address_1 || user.billing?.billingAddress1 || '',
      address_2: prev.address_2 || user.billing?.billingAddress2 || '',
      city: prev.city || user.billing?.billingCity || '',
      state: prev.state || user.billing?.billingState || '',
      postcode: prev.postcode || user.billing?.billingPostcode || '',
      country: prev.country || user.billing?.billingCountry || 'IN',
      email: prev.email || user.billing?.billingEmail || user.email || '',
      phone: prev.phone || user.billing?.billingPhone || user.phone || '',
    }))
  }, [user])

  function calculateItemTotal(item: any) {
    return calculateRoomLineTotal({
      monthlyPrice: item.price,
      quantity: item.quantity,
      checkInDate: item.checkInDate,
      checkOutDate: item.checkOutDate,
    })
  }

  const total = items.reduce((sum, item) => sum + calculateItemTotal(item), 0)

  const taxAmount = 0

  function handleBillingChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target
    setBilling((prev) => ({ ...prev, [name]: value }))
  }

  function handleShippingChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target
    setShipping((prev) => ({ ...prev, [name]: value }))
  }

  async function handleOrder(e: React.FormEvent) {
    e.preventDefault()
    if (items.length === 0) {
      setErrorMsg('Your cart is empty.')
      return
    }

    setErrorMsg(null)
    const shippingData = shippingSame ? { ...billing } : shipping

    const billingAddress = {
      firstName: billing.first_name,
      lastName: billing.last_name,
      company: billing.company,
      addressLine1: billing.address_1,
      addressLine2: billing.address_2,
      city: billing.city,
      state: billing.state,
      postalCode: billing.postcode,
      country: normalizeCountryCode(billing.country),
      phone: billing.phone,
    }

    const shippingAddress = {
      firstName: shippingData.first_name,
      lastName: shippingData.last_name,
      company: shippingData.company,
      addressLine1: shippingData.address_1,
      addressLine2: shippingData.address_2,
      city: shippingData.city,
      state: shippingData.state,
      postalCode: shippingData.postcode,
      country: normalizeCountryCode(shippingData.country),
      phone: billing.phone,
    }

    try {
      setLoading(true)

      // 1. Create standard Payload Ecommerce Cart
      const cartRes = await axios.post('/api/carts', {
        ...(user?.id ? { customer: user.id } : {}),
        currency: 'INR',
        items: items.map((item) => ({
          product: item.id,
          quantity: item.quantity || 1,
          ...(item.checkInDate ? { checkInDate: item.checkInDate } : {}),
          ...(item.checkOutDate ? { checkOutDate: item.checkOutDate } : {}),
        })),
      })

      const cartID = cartRes.data?.doc?.id || cartRes.data?.id
      if (!cartID) {
        throw new Error('Failed to create cart.')
      }

      // 2. Initiate Payment via standard Payload Ecommerce endpoint
      const initRes = await axios.post('/api/payments/upi/initiate', {
        cartID,
        customerEmail: billing.email || email,
        billingAddress,
        shippingAddress,
      })

      const transactionID = initRes.data?.transactionID
      if (!transactionID) {
        throw new Error('Failed to initiate booking payment.')
      }

      // 3. Confirm Order (creates Payload Order + linked Booking + finalizes Transaction & Cart)
      const confirmRes = await axios.post('/api/payments/upi/confirm-order', {
        cartID,
        transactionID,
        customerEmail: billing.email || email,
        billingAddress,
        shippingAddress,
      })

      const { bookingCode, orderID } = confirmRes.data || {}
      clearCart()
      router.push(
        `/checkout/thank-you?booking-code=${encodeURIComponent(bookingCode || '')}&order-id=${encodeURIComponent(orderID || '')}`,
      )
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.message ||
          err?.response?.data?.errors?.[0]?.message ||
          err?.message ||
          'Booking checkout failed.',
      )
    } finally {
      setLoading(false)
    }
  }

  if (!hasCheckedAuth || (authLoading && !isAuthenticated)) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <RoomsAuthGuard
          title="Sign In to Checkout"
          description="Room bookings and checkout are only available to signed-in users."
          redirectTo="/checkout"
          signInLabel="Sign In to Checkout"
        />
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-4 grid grid-cols-1 md:grid-cols-2 gap-8">
      {/* Left: User, billing, shipping */}
      <form onSubmit={handleOrder} className="space-y-6">
        <h2 className="text-2xl font-semibold mb-2">Checkout</h2>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="flex gap-4">
          <div className="flex-1 space-y-2">
            <Label htmlFor="name">Full Name</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="flex-1 space-y-2">
            <Label htmlFor="username">Mobile Number</Label>
            <Input
              name="setUsername"
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Mobile number"
            />
          </div>
        </div>

        <fieldset className="border rounded p-4">
          <legend className="font-semibold px-1">Billing Address</legend>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <Label>First Name</Label>
              <Input
                name="first_name"
                value={billing.first_name}
                onChange={handleBillingChange}
                required
              />
            </div>
            <div>
              <Label>Last Name</Label>
              <Input
                name="last_name"
                value={billing.last_name}
                onChange={handleBillingChange}
                required
              />
            </div>
            <div>
              <Label>Company</Label>
              <Input name="company" value={billing.company} onChange={handleBillingChange} />
            </div>
            <div>
              <Label>Phone</Label>
              <Input name="phone" value={billing.phone} onChange={handleBillingChange} required />
            </div>
            <div className="md:col-span-2">
              <Label>Address 1</Label>
              <Input
                name="address_1"
                value={billing.address_1}
                onChange={handleBillingChange}
                required
              />
            </div>
            <div className="md:col-span-2">
              <Label>Address 2</Label>
              <Input name="address_2" value={billing.address_2} onChange={handleBillingChange} />
            </div>
            <div>
              <Label>City</Label>
              <Input name="city" value={billing.city} onChange={handleBillingChange} required />
            </div>
            <div>
              <Label>State</Label>
              <Input name="state" value={billing.state} onChange={handleBillingChange} required />
            </div>
            <div>
              <Label>Postcode</Label>
              <Input
                name="postcode"
                value={billing.postcode}
                onChange={handleBillingChange}
                required
              />
            </div>
            <div>
              <Label>Country</Label>
              <Input
                name="country"
                value={billing.country}
                onChange={handleBillingChange}
                required
              />
            </div>
            <div className="md:col-span-2">
              <Label>Email</Label>
              <Input
                name="email"
                type="email"
                value={billing.email}
                onChange={handleBillingChange}
                required
              />
            </div>
          </div>
        </fieldset>

        <div className="flex items-center gap-2">
          <Checkbox
            id="shipping-same"
            checked={shippingSame}
            onCheckedChange={(v) => setShippingSame(!!v)}
          />
          <Label htmlFor="shipping-same">Shipping address same as billing</Label>
        </div>

        {!shippingSame && (
          <fieldset className="border rounded p-4">
            <legend className="font-semibold px-1">Shipping Address</legend>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label>First Name</Label>
                <Input
                  name="first_name"
                  value={shipping.first_name}
                  onChange={handleShippingChange}
                  required
                />
              </div>
              <div>
                <Label>Last Name</Label>
                <Input
                  name="last_name"
                  value={shipping.last_name}
                  onChange={handleShippingChange}
                  required
                />
              </div>
              <div>
                <Label>Company</Label>
                <Input name="company" value={shipping.company} onChange={handleShippingChange} />
              </div>
              <div className="md:col-span-2">
                <Label>Address 1</Label>
                <Input
                  name="address_1"
                  value={shipping.address_1}
                  onChange={handleShippingChange}
                  required
                />
              </div>
              <div className="md:col-span-2">
                <Label>Address 2</Label>
                <Input
                  name="address_2"
                  value={shipping.address_2}
                  onChange={handleShippingChange}
                />
              </div>
              <div>
                <Label>City</Label>
                <Input name="city" value={shipping.city} onChange={handleShippingChange} required />
              </div>
              <div>
                <Label>State</Label>
                <Input
                  name="state"
                  value={shipping.state}
                  onChange={handleShippingChange}
                  required
                />
              </div>
              <div>
                <Label>Postcode</Label>
                <Input
                  name="postcode"
                  value={shipping.postcode}
                  onChange={handleShippingChange}
                  required
                />
              </div>
              <div>
                <Label>Country</Label>
                <Input
                  name="country"
                  value={shipping.country}
                  onChange={handleShippingChange}
                  required
                />
              </div>
            </div>
          </fieldset>
        )}

        {errorMsg && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {errorMsg}
          </div>
        )}

        <Button type="submit" className="w-full mt-4 text-lg cursor-pointer" disabled={loading || items.length === 0}>
          {loading ? 'Confirming Booking...' : 'Place Order'}
        </Button>
      </form>

      {/* Right: Order summary */}
      <div>
        <div className="border rounded-lg shadow-sm p-6 bg-gray-50 sticky top-[80px]">
          <h2 className="text-xl font-semibold mb-4">Order Summary</h2>
          <div className="space-y-4">
            {items.length === 0 && <div className="text-gray-500">Cart is empty.</div>}
            {items.map((item) => (
              <div key={item.id} className="flex items-center gap-4 border-b pb-4">
                <div>
                  <Image
                    src={
                      (typeof item.featuredImage === 'object'
                        ? (item.featuredImage as any)?.url
                        : item.featuredImage) || 'https://placehold.co/80'
                    }
                    alt={item.title}
                    width={80}
                    height={60}
                    className="rounded"
                  />
                </div>
                <div className="flex-1">
                  <div className="font-semibold">{item.title}</div>
                  <div className="text-sm text-gray-600">Qty: {item.quantity}</div>
                  {item.checkInDate && item.checkOutDate && (
                    <div className="text-xs text-gray-400">
                      {format(new Date(item.checkInDate), 'MMM dd, yyyy')} –{' '}
                      {format(new Date(item.checkOutDate), 'MMM dd, yyyy')}
                    </div>
                  )}
                </div>
                <div className="font-bold">₹{calculateItemTotal(item)}</div>
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-col gap-2 justify-between text-lg font-semibold">
            <div className="flex justify-between">
              <span>Tax Amount:</span>
              <span>+ ₹{taxAmount}</span>
            </div>
            <div className="flex justify-between">
              <span>Sub Total:</span>
              <span>+ ₹{total}</span>
            </div>
            <hr />
            <div className="flex justify-between">
              <span>Total:</span>
              <span>₹{total + taxAmount}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
