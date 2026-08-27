# Project Rules: Payload CMS 3.x & Next.js 15

This codebase is a full-stack real estate and rental management platform built with **Payload CMS 3.x (v3.40+)**, **Next.js 15 (App Router)**, **React 19**, **MongoDB (Mongoose Adapter)**, **Lexical RichText**, **S3 Storage**, and **Tailwind CSS v4**.

All AI assistants and agents working in this repository must strictly adhere to the rules, roles architecture, and workflow conventions documented below.

---

## 1. Roles & Portals Architecture

The system is structured around three primary roles and dedicated portals:

| Role | Portal / Workspace | Route | Capabilities & Permissions |
| :--- | :--- | :--- | :--- |
| **`admin`** | **Payload CMS Admin Panel** | `/admin` | Full system control over all collections (Users, Rooms, Bookings, Media, Posts, Categories, Tags, Reviews, Settings). System-wide overrides, access control management, and payouts. Restricted via `Users.access.admin`. |
| **`vendor`** | **Vendor Dashboard** | `/dashboard` | Property owners / room listers. Create and manage own room listings (`vendor: req.user.id`), view incoming booking inquiries for own rooms, toggle room availability status (`active`, `inactive`, `booked`), update UPI payout details. |
| **`customer`** | **WooCommerce-Style Account** | `/my-account` | Renters and guests. Explore and book rooms, view booking history, maintain saved rooms (wishlist), update billing and shipping/current addresses, and manage account credentials. |

---

## 2. Room Data Visibility Rule (Login-Gated)

> [!IMPORTANT]
> **Room data is ONLY visible after login.**
> Unauthenticated users cannot view full room listings, pricing details, amenities, or owner contacts.

### 2.1 Backend Enforcement (`src/collections/Rooms.ts`)
- The `rooms` collection access rules strictly require authentication:
  ```typescript
  access: {
    // Only logged-in users can read room listings
    read: ({ req }) => Boolean(req.user),
    create: ({ req }) => isAdmin({ req }) || isVendor({ req }),
    update: ({ req }) => {
      if (isAdmin({ req })) return true
      if (isVendor({ req }) && req.user?.id) {
        return { vendor: { equals: req.user.id } }
      }
      return false
    },
    delete: ({ req }) => {
      if (isAdmin({ req })) return true
      if (isVendor({ req }) && req.user?.id) {
        return { vendor: { equals: req.user.id } }
      }
      return false
    },
  }
  ```

### 2.2 Frontend UX & Protection
- `/rooms` and `/rooms/[id]` must verify authentication using `useAuthStore`.
- Unauthenticated visitors are presented with an authentication guard and prompt with direct calls-to-action to **Sign In** or **Register**, preserving their target URL with `redirect_to`.

---

## 3. Authentication & Workflow Redirection

When users sign in or register through `/auth`, the system routes them to their corresponding workspace:

1. **`admin`**: Redirected to `/admin`
2. **`vendor`**: Redirected to `/dashboard`
3. **`customer`**: Redirected to `redirect_to` param or `/my-account`

---

## 4. Payload 3.x Local API & Server Operations

### 4.1 Accessing Payload on the Server
Always obtain the Payload instance using `getPayload`:

```typescript
import { getPayload } from 'payload'
import config from '@payload-config' // or import config from '@/payload.config'

const payload = await getPayload({ config })
```

- **NEVER** use deprecated singleton imports (`import payload from 'payload'`).
- **NEVER** import `@payload-config` or `payload` in Client Components (`'use client'`). Client components must fetch through Route Handlers (`src/app/api/...`), Server Actions, or Zustand stores.
- In Server Actions and Server Components, always await `getPayload({ config })`.

### 4.2 Query & Depth Optimization
- Always explicitly specify `depth` (default is 2). Use `depth: 0` (IDs only) or `depth: 1` (direct relations) to avoid expensive database joins and payload bloat.
- When querying fields, use standard Payload `Where` query syntax:
  ```typescript
  where: {
    and: [
      { status: { equals: 'active' } },
      { city: { equals: 'bhopal' } },
      { pricePerMonth: { less_than_equal: 10000 } },
    ],
  }
  ```

---

## 5. Collections & Field Guidelines

- Collections live in `src/collections/[CollectionName].ts`.
- Export a named `CollectionConfig` and register in `src/payload.config.ts`.
- Run type generation whenever collection fields change:
  ```bash
  npm run generate:types
  npm run generate:importmap
  ```
- Upload fields: Always relate to `'media'` (`relationTo: 'media'`).
- RichText fields: Always use `@payloadcms/richtext-lexical`.

---

## 6. Access Control (`src/access/`)

- Reusable access helpers reside in `src/access/index.ts`:
  - `isAdmin({ req })`: Full platform access.
  - `isVendor({ req })`: Vendor-specific permissions.
  - `isCustomer({ req })`: Customer permissions.
  - `isLoggedIn({ req })`: Authenticated user check.
  - `canReadRooms({ req })`: Login-gated room viewing.
  - `canReadOwnBooking({ req })`: Scoped to booking owner (customer or room vendor).

---

## 7. Hooks & Business Logic

- **`beforeChange` / `beforeValidate`**: Always return modified `data`.
- **Use `req.payload`**: Always use `req.payload` within hooks for secondary operations instead of importing global payload.
- **Prevent Infinite Loops in `afterChange`**: Pass `context: { skipHooks: true }` when performing secondary updates.

---

## 8. Next.js 15 & React 19 Integration

### 8.1 Server Components (Data Fetching)
- Dynamic route parameters (`params` and `searchParams`) in Page and Layout components are Promises in Next.js 15 and must be awaited:
  ```typescript
  export default async function Page({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    // ...
  }
  ```

### 8.2 Client State
- Store authentication in `src/store/auth-store.ts` (`useAuthStore`).
- Store cart/checkout in `src/store/cart-store.ts` (`useCartStore`).
- Store room filters and listings in `src/store/app-store.ts` (`useAppStore`).
