# Project Rules: Payload CMS 3.x & Next.js 15

This codebase is a full-stack real estate and rental management platform built with **Payload CMS 3.x (v3.40+)**, **Next.js 15 (App Router)**, **React 19**, **MongoDB (Mongoose Adapter)**, **Lexical RichText**, **S3 Storage**, and **Tailwind CSS v4**.

All AI assistants and agents working in this repository must strictly adhere to the rules and conventions documented below.

---

## 1. Core Architecture & Stack

- **Payload CMS**: Version `3.40.0` (native Next.js App Router integration)
- **Framework**: Next.js `15.3.0` with App Router (`src/app`)
- **React**: `19.1.0`
- **Database**: MongoDB via `@payloadcms/db-mongodb` (`mongooseAdapter`)
- **RichText Editor**: `@payloadcms/richtext-lexical` (`lexicalEditor`)
- **Media Storage**: S3 via `@payloadcms/storage-s3` (`s3Storage`)
- **Email**: Nodemailer via `@payloadcms/email-nodemailer` (`nodemailerAdapter`)
- **Plugins**: `@payloadcms/plugin-form-builder`, `@payloadcms/payload-cloud`
- **Styling**: Tailwind CSS v4 (`@tailwindcss/postcss`, `tw-animate-css`)
- **State Management**: Zustand (`src/store/app-store.ts`)
- **TypeScript**: Strict mode enabled; generated types in `src/payload-types.ts`

---

## 2. Payload 3.x Local API & Server Operations

### 2.1 Accessing Payload on the Server
Always obtain the Payload instance using `getPayload`:

```typescript
import { getPayload } from 'payload'
import config from '@payload-config' // or import config from '@/payload.config'

const payload = await getPayload({ config })
```

- **NEVER** use deprecated singleton imports (`import payload from 'payload'`).
- **NEVER** import `@payload-config` or `payload` in Client Components (`'use client'`). Client components must fetch through Route Handlers (`src/app/api/...`), Server Actions, or REST/GraphQL endpoints.
- In Server Actions and Server Components, always await `getPayload({ config })`.

### 2.2 Local API Operations
Use strongly typed Local API methods:
- `payload.find({ collection: 'rooms', where: { ... }, depth: 1, limit: 10, user, overrideAccess })`
- `payload.findByID({ collection: 'rooms', id, depth: 1, user, overrideAccess })`
- `payload.create({ collection: 'rooms', data: { ... }, user, overrideAccess })`
- `payload.update({ collection: 'rooms', id, data: { ... }, where: { ... }, user, overrideAccess })`
- `payload.delete({ collection: 'rooms', id, where: { ... }, user, overrideAccess })`
- `payload.findGlobal({ slug: 'settings', depth: 1 })`
- `payload.updateGlobal({ slug: 'settings', data: { ... } })`

### 2.3 Query & Depth Optimization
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

## 3. Collections & Globals

### 3.1 Collection Structure & Conventions
- Collections live in `src/collections/[CollectionName].ts`.
- Export a named `CollectionConfig`:
  ```typescript
  import type { CollectionConfig } from 'payload'

  export const Rooms: CollectionConfig = {
    slug: 'rooms',
    admin: {
      useAsTitle: 'title',
      defaultColumns: ['title', 'city', 'type', 'pricePerMonth', 'status'],
    },
    access: { ... },
    fields: [ ... ],
    hooks: { ... },
    timestamps: true,
  }
  ```
- Always register new collections in `src/payload.config.ts` under the `collections` array.
- Run type generation whenever collection fields change:
  ```bash
  npm run generate:types
  npm run generate:importmap
  ```

### 3.2 Field Guidelines
- Use appropriate field types: `text`, `textarea`, `number`, `select`, `relationship`, `upload`, `array`, `group`, `blocks`, `richText`, `date`, `checkbox`, `point`, `json`.
- Add `required: true` and descriptive `label` / `admin.description` for user-facing fields.
- Index frequently filtered fields with `index: true` (e.g. `city`, `slug`, `vendor`, `status`).
- Relationship fields:
  - Single: `{ name: 'vendor', type: 'relationship', relationTo: 'users', required: true }`
  - Multiple: `{ name: 'amenities', type: 'relationship', relationTo: 'amenities', hasMany: true }`
- Upload fields: Always relate to `'media'` (`relationTo: 'media'`).
- RichText fields: Always use `@payloadcms/richtext-lexical`.

---

## 4. Access Control (`src/access/`)

- Keep reusable access logic in `src/access/index.ts`.
- Access functions receive `{ req, data, id, doc }`.
- Return `boolean` (`true` to allow, `false` to deny) or a `Where` constraint object for row-level security on `read`, `update`, and `delete`.
- Always check for `req.user` when validating authenticated actions.
- Role-based permissions:
  - `isAdmin({ req })`: Full access to all resources.
  - `isVendor({ req })`: Manage own rooms, view own bookings.
  - `isCustomer({ req })`: View published rooms, manage own bookings and reviews.
  - Public `read: () => true` only for public content (published rooms, posts, media).
- Enforce field-level access on sensitive properties (e.g., `roles`, payment details, internal remarks):
  ```typescript
  {
    name: 'roles',
    type: 'select',
    access: {
      update: ({ req }) => req.user?.roles?.includes('admin') || false,
    },
  }
  ```

---

## 5. Hooks & Business Logic

- Collection hooks: `beforeValidate`, `beforeChange`, `afterChange`, `beforeRead`, `afterRead`, `beforeDelete`, `afterDelete`, `afterOperation`.
- **`beforeChange` / `beforeValidate`**: Always return modified `data`.
- **Use `req.payload`**: Always use `req.payload` within hooks for secondary operations instead of importing global payload.
- **Prevent Infinite Loops in `afterChange`**:
  ```typescript
  afterChange: [
    async ({ doc, req, context }) => {
      if (context.skipHooks) return
      await req.payload.update({
        collection: 'users',
        id: doc.vendor,
        data: { lastActive: new Date().toISOString() },
        context: { skipHooks: true },
      })
    },
  ]
  ```
- **Error Handling**: Throw standard Payload errors (`APIError`, `ValidationError`) for expected validation failures to ensure proper HTTP status codes.

---

## 6. Next.js 15 & React 19 Integration

### 6.1 Server Components (Data Fetching)
```typescript
import { getPayload } from 'payload'
import config from '@payload-config'
import { notFound } from 'next/navigation'

export default async function RoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const payload = await getPayload({ config })
  
  const room = await payload.findByID({
    collection: 'rooms',
    id,
    depth: 1,
  })

  if (!room) notFound()

  return <RoomDetails room={room} />
}
```
*Note: In Next.js 15, `params` and `searchParams` in Page and Layout components are Promises and must be awaited.*

### 6.2 Frontend Architecture
- Place client UI in `src/components/`.
- Use `'use client'` only when state, effects, or browser APIs are required.
- Image optimization: Use Next.js `<Image>` component. Handle Payload `Media` objects safely (fallback to placeholder if `url` is null).
- Handle typed entities by importing generated types from `@/payload-types` (e.g. `Room`, `User`, `Booking`, `Media`, `Post`, `Category`, `Review`).

---

## 7. Security & Safety Best Practices

1. **Environment Variables**:
   - `PAYLOAD_SECRET`, `DATABASE_URI`, `S3_SECRET_ACCESS_KEY`, and `SMTP_PASS` must NEVER be exposed to the client or prefixed with `NEXT_PUBLIC_`.
2. **Access Overrides**:
   - In public Route Handlers or user-initiated Server Actions, do not set `overrideAccess: true` unless you explicitly intend to bypass all permissions.
   - Pass `{ req, user: req.user, overrideAccess: false }` to respect collection-level access rules.
3. **Data Validation**:
   - Validate form submissions using `zod` and React Hook Form on the frontend.
   - Use Payload field validations / `beforeValidate` hooks on the backend.

---

## 8. Development & Maintenance Commands

- `npm run dev`: Start Next.js + Payload development server
- `npm run build`: Build Next.js and Payload for production
- `npm run generate:types`: Regenerate TypeScript types in `src/payload-types.ts`
- `npm run generate:importmap`: Regenerate admin UI import map
- `npm run lint`: Run ESLint checks
