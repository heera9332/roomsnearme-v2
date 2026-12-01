import { Access, FieldAccess, PayloadRequest, Where } from 'payload'

export type Role = 'customer' | 'admin' | 'vendor'

/**
 * Check if the request user possesses a specific role
 */
export const hasRole = (req: PayloadRequest, role: Role): boolean => {
  const roles = req?.user?.roles
  if (!Array.isArray(roles)) return false
  return roles.some((r) => String(r).toLowerCase() === role.toLowerCase())
}

/**
 * Admin check - Full platform control
 */
export const isAdmin = ({ req }: { req: PayloadRequest }): boolean => {
  return hasRole(req, 'admin')
}

/**
 * Vendor check - Property managers / Room listers
 */
export const isVendor = ({ req }: { req: PayloadRequest }): boolean => {
  return hasRole(req, 'vendor')
}

/**
 * Customer check - Renters / Booking customers
 */
export const isCustomer = ({ req }: { req: PayloadRequest }): boolean => {
  return hasRole(req, 'customer')
}

/**
 * Checks if user is authenticated
 */
export const isLoggedIn = ({ req }: { req: PayloadRequest }): boolean => {
  return Boolean(req.user)
}

/**
 * Room Data Visibility:
 * Room data is only visible to logged-in users (Admins, Vendors, Customers).
 */
export const canReadRooms = ({ req }: { req: PayloadRequest }): boolean => {
  return Boolean(req.user)
}

/**
 * Room Management:
 * Admins can manage all rooms; Vendors can only create and manage their own rooms.
 */
export const canManageRooms: Access = ({ req }: { req: PayloadRequest }) => {
  if (isAdmin({ req })) return true
  if (isVendor({ req }) && req.user?.id) {
    return {
      vendor: {
        equals: req.user.id,
      },
    }
  }
  return false
}

/**
 * Bookings Read Access:
 * - Admin can read all bookings.
 * - Customer can read their own bookings.
 * - Vendor can read bookings for their listed rooms.
 */
export const canReadOwnBooking: Access = async ({ req }: { req: PayloadRequest }) => {
  const userId = req?.user?.id
  if (!userId) return false
  if (isAdmin({ req })) return true

  const whereConstraint: Where = {
    or: [
      { user: { equals: userId } },
      { vendor: { equals: userId } },
    ],
  }
  return whereConstraint
}

/**
 * Bookings Update Access:
 * Admins and Vendors associated with the booking can update status.
 */
export const canUpdateBooking: Access = async ({ req }: { req: PayloadRequest }) => {
  const userId = req?.user?.id
  if (!userId) return false
  if (isAdmin({ req })) return true
  if (isVendor({ req })) {
    const whereConstraint: Where = {
      vendor: {
        equals: userId,
      },
    }
    return whereConstraint
  }
  return false
}

/**
 * Ecommerce plugin access helpers
 */
export const adminOnly: Access = ({ req }) => isAdmin({ req })

export const adminOnlyFieldAccess: FieldAccess = ({ req }) => isAdmin({ req })

export const adminOrCustomerOwner: Access = ({ req }) => {
  if (isAdmin({ req })) return true
  if (req.user?.id) {
    return {
      customer: {
        equals: req.user.id,
      },
    }
  }
  return false
}

export const adminOrPublishedStatus: Access = ({ req }) => {
  if (isAdmin({ req })) return true
  return {
    _status: {
      equals: 'published',
    },
  }
}

export const customerOnlyFieldAccess: FieldAccess = ({ req }) => {
  return Boolean(req.user) && !isAdmin({ req })
}

export const isPlatformAdmin = ({ req }: { req: PayloadRequest }) =>
  Boolean(req.user?.roles?.includes('admin'))

export const userTenantIds = (req: PayloadRequest): string[] =>
  Array.isArray((req.user as any)?.memberships)
    ? (req.user as any).memberships.map((m: any) => String(m.tenant))
    : []

export const isTenantMember = (req: PayloadRequest, tenantId: string) =>
  userTenantIds(req).includes(String(tenantId))

export const hasTenantRole = (
  req: PayloadRequest,
  tenantId: string,
  role: 'tenant_admin' | 'vendor' | 'customer',
) => {
  const m = ((req.user as any)?.memberships || []).find(
    (x: any) => String(x.tenant) === String(tenantId),
  )
  return m?.roles?.includes(role)
}
