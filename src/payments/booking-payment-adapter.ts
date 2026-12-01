import type { PaymentAdapter } from '@payloadcms/plugin-ecommerce/types'
import type { GroupField, PayloadRequest } from 'payload'

type AddressLike = {
  firstName?: string | null
  lastName?: string | null
  company?: string | null
  addressLine1?: string | null
  addressLine2?: string | null
  city?: string | null
  state?: string | null
  postalCode?: string | null
  country?: string | null
  phone?: string | null
  email?: string | null
}

type PaymentMethodKey = 'upi' | 'cod'

function toBookingAddress(addr?: AddressLike | null, email?: string) {
  return {
    first_name: addr?.firstName || '',
    last_name: addr?.lastName || '',
    company: addr?.company || '',
    address_1: addr?.addressLine1 || '',
    address_2: addr?.addressLine2 || '',
    city: addr?.city || '',
    state: addr?.state || '',
    postcode: addr?.postalCode || '',
    country: addr?.country || 'IN',
    ...(email !== undefined ? { email: addr?.email || email } : {}),
    ...(addr?.phone ? { phone: addr.phone } : {}),
  }
}

async function assertPaymentMethodEnabled(req: PayloadRequest, method: PaymentMethodKey) {
  const settings = await req.payload.findGlobal({
    slug: 'payment-settings',
    depth: 0,
    overrideAccess: true,
  })

  if (method === 'cod') {
    if (settings?.enableCOD === false) {
      throw new Error('Cash on Delivery (COD) is currently disabled.')
    }
    return {
      title: settings?.codLabel || 'Cash on Delivery (Pay at Property)',
    }
  }

  if (settings?.enableUPI === false) {
    throw new Error('UPI payment is currently disabled.')
  }
  return {
    title: 'UPI Payment',
  }
}

/**
 * Shared Payload Ecommerce PaymentAdapter factory for room bookings.
 */
function createBookingPaymentAdapter({
  name,
  label,
}: {
  name: PaymentMethodKey
  label: string
}): PaymentAdapter {
  const group: GroupField = {
    name,
    type: 'group',
    admin: {
      condition: (data) => data?.paymentMethod === name,
    },
    fields: [
      {
        name: 'bookingCode',
        type: 'text',
        label: 'Booking Code',
      },
      {
        name: 'referenceId',
        type: 'text',
        label: name === 'cod' ? 'Collection Note' : 'UPI Reference ID',
      },
    ],
  }

  return {
    name,
    label,
    group,
    initiatePayment: async ({ data, req, transactionsSlug }) => {
      await assertPaymentMethodEnabled(req, name)

      const { payload } = req
      const { billingAddress, cart, currency, customerEmail } = data

      if (!cart || !Array.isArray(cart.items) || cart.items.length === 0) {
        throw new Error('Cart is empty or not provided.')
      }
      if (!customerEmail || typeof customerEmail !== 'string') {
        throw new Error('A valid customer email is required to initiate booking.')
      }

      const amount = Number(cart.subtotal)
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error('A valid booking amount is required.')
      }

      const bookingCode = `BK-${Date.now()}`
      const flattenedItems = cart.items.map((item) => {
        const rawItem = item as typeof item & {
          checkInDate?: string | null
          checkOutDate?: string | null
        }
        return {
          product: typeof rawItem.product === 'object' ? rawItem.product.id : rawItem.product,
          quantity: rawItem.quantity || 1,
          ...(rawItem.checkInDate ? { checkInDate: rawItem.checkInDate } : {}),
          ...(rawItem.checkOutDate ? { checkOutDate: rawItem.checkOutDate } : {}),
        }
      })

      const transaction = await payload.create({
        collection: transactionsSlug as 'transactions',
        data: {
          ...(req.user ? { customer: req.user.id } : {}),
          customerEmail,
          amount,
          billingAddress,
          cart: cart.id,
          currency: currency.toUpperCase() as 'INR' | 'USD',
          items: flattenedItems,
          paymentMethod: name,
          status: 'pending',
          [name]: {
            bookingCode,
          },
        },
        overrideAccess: true,
      })

      return {
        message: 'Payment initiated successfully',
        transactionID: transaction.id,
        bookingCode,
        amount,
        currency: currency.toUpperCase(),
      }
    },

    confirmOrder: async ({
      cartsSlug = 'carts',
      data,
      ordersSlug = 'orders',
      req,
      transactionsSlug = 'transactions',
    }) => {
      const { title: methodTitle } = await assertPaymentMethodEnabled(req, name)

      const { payload } = req
      const customerEmail = data.customerEmail || req.user?.email || ''
      const transactionID = data.transactionID as string | undefined

      if (!transactionID) {
        throw new Error('Transaction ID is required to confirm booking order.')
      }

      const transaction = await payload.findByID({
        collection: transactionsSlug as 'transactions',
        id: transactionID,
        depth: 0,
        overrideAccess: true,
      })

      if (!transaction) {
        throw new Error(`Transaction ${transactionID} not found.`)
      }

      const items = Array.isArray(transaction.items) ? transaction.items : []
      if (items.length === 0) {
        throw new Error('No room items found on transaction.')
      }

      const firstRoomId =
        typeof items[0].product === 'object' ? items[0].product?.id : items[0].product
      if (!firstRoomId) {
        throw new Error('Room reference is missing on transaction item.')
      }

      const roomDocs = await Promise.all(
        items.map((item) => {
          const rid = typeof item.product === 'object' ? item.product?.id : item.product
          return payload.findByID({
            collection: 'rooms',
            id: String(rid),
            depth: 0,
            overrideAccess: true,
          })
        }),
      )

      const primaryRoom = roomDocs[0]
      const vendorId =
        typeof primaryRoom?.vendor === 'object' ? primaryRoom.vendor?.id : primaryRoom?.vendor
      if (!vendorId) {
        throw new Error('Vendor is missing on the selected room.')
      }

      const methodMeta = transaction[name]
      const bookingCode = methodMeta?.bookingCode || `BK-${Date.now()}`
      const shippingAddress = (data.shippingAddress ||
        transaction.billingAddress) as AddressLike | undefined
      const billingAddress = (data.billingAddress ||
        transaction.billingAddress) as AddressLike | undefined
      const customerId = req.user?.id || (transaction.customer as string | undefined)

      // 1. Create standard Payload Ecommerce Order
      const order = await payload.create({
        collection: ordersSlug as 'orders',
        data: {
          amount: transaction.amount,
          currency: transaction.currency,
          ...(customerId ? { customer: customerId } : {}),
          customerEmail,
          items: items.map((item) => {
            const rawItem = item as typeof item & {
              checkInDate?: string | null
              checkOutDate?: string | null
            }
            return {
              product:
                typeof rawItem.product === 'object' ? rawItem.product?.id : rawItem.product,
              quantity: rawItem.quantity || 1,
              ...(rawItem.checkInDate ? { checkInDate: rawItem.checkInDate } : {}),
              ...(rawItem.checkOutDate ? { checkOutDate: rawItem.checkOutDate } : {}),
            }
          }),
          shippingAddress: shippingAddress as never,
          bookingCode,
          status: 'processing',
          transactions: [transaction.id],
        },
        overrideAccess: true,
      })

      // 2. Create linked Booking record for customer & vendor portals
      const booking = await payload.create({
        collection: 'bookings',
        data: {
          bookingCode,
          order: order.id,
          ...(customerId ? { user: customerId } : {}),
          vendor: vendorId,
          items: items.map((item, idx) => {
            const rawItem = item as typeof item & {
              checkInDate?: string | null
              checkOutDate?: string | null
            }
            const roomDoc = roomDocs[idx]
            const roomId =
              typeof rawItem.product === 'object' ? rawItem.product?.id : rawItem.product
            return {
              room: String(roomId || firstRoomId),
              quantity: rawItem.quantity || 1,
              checkInDate: rawItem.checkInDate || new Date().toISOString(),
              checkOutDate: rawItem.checkOutDate || new Date().toISOString(),
              price: roomDoc?.pricePerMonth || 1,
            }
          }),
          billing: toBookingAddress(billingAddress, customerEmail),
          shipping: toBookingAddress(shippingAddress),
          status: 'pending',
          taxAmount: 0,
          totalAmount: transaction.amount || 0,
          paymentMethod: name,
          paymentMethodTitle: methodTitle,
          paymentStatus: 'unpaid',
        },
        context: { skipHooks: true },
        overrideAccess: true,
      })

      // 3. Link booking back onto Order, mark Cart purchased, and finalize Transaction
      await payload.update({
        collection: ordersSlug as 'orders',
        id: order.id,
        data: {
          booking: booking.id,
        },
        context: { skipHooks: true },
        overrideAccess: true,
      })

      if (transaction.cart) {
        const cartId =
          typeof transaction.cart === 'object' ? transaction.cart.id : transaction.cart
        await payload.update({
          collection: cartsSlug as 'carts',
          id: cartId,
          data: {
            purchasedAt: new Date().toISOString(),
          },
          context: { skipHooks: true },
          overrideAccess: true,
        })
      }

      await payload.update({
        collection: transactionsSlug as 'transactions',
        id: transaction.id,
        data: {
          order: order.id,
          status: 'succeeded',
          [name]: {
            bookingCode,
            ...(data.referenceId ? { referenceId: String(data.referenceId) } : {}),
          },
        },
        context: { skipHooks: true },
        overrideAccess: true,
      })

      return {
        message: 'Order confirmed successfully',
        orderID: order.id,
        transactionID: transaction.id,
        bookingID: booking.id,
        bookingCode,
      }
    },
  }
}

export function bookingPaymentAdapter(): PaymentAdapter {
  return createBookingPaymentAdapter({
    name: 'upi',
    label: 'UPI Payment',
  })
}

export function codPaymentAdapter(): PaymentAdapter {
  return createBookingPaymentAdapter({
    name: 'cod',
    label: 'Cash on Delivery (COD)',
  })
}
