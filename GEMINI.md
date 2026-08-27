# Antigravity & Gemini Rules: Payload CMS 3.x & Next.js 15

## Roles & Portals Architecture
- **`admin` -> Payload Admin (`/admin`)**: Full platform control and CRUD over all collections.
- **`vendor` -> Vendor Dashboard (`/dashboard`)**: Dedicated portal for property owners to manage their room listings, bookings, and payout UPI.
- **`customer` -> WooCommerce-Style Account (`/my-account`)**: Dedicated portal for renters to manage bookings/orders, saved rooms (wishlist), addresses, and account details.

## Room Data Visibility (Login-Gated)
- **Room data is ONLY visible after login**.
- Unauthenticated visitors on `/rooms` and `/rooms/[id]` must be presented with an authentication guard prompting login/registration.
- In `src/collections/Rooms.ts`, `read: ({ req }) => Boolean(req.user)`.

## Payload 3.x Local API Guidelines
- Server-only initialization:
  ```typescript
  import { getPayload } from 'payload'
  import config from '@payload-config'
  const payload = await getPayload({ config })
  ```
- Explicit `depth`: Always pass `depth: 0` or `depth: 1` to prevent query overfetching.
- Never import `getPayload` in Client Components (`'use client'`).

## Collections & Access Control
- Reusable access helpers reside in `src/access/index.ts`.
- Hooks: Always return modified `data` in `beforeChange` and `beforeValidate`. Use `context: { skipHooks: true }` in `afterChange` to avoid infinite loops.
- Next.js 15: `params` and `searchParams` in server components are Promises and must be awaited.
