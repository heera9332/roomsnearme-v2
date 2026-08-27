# Antigravity & Gemini Rules: Payload CMS 3.x & Next.js 15

## General Overview
This project is built using:
- **Payload CMS 3.40+** (App Router native)
- **Next.js 15.3.0** (React 19, TypeScript, Tailwind CSS v4)
- **MongoDB** (`@payloadcms/db-mongodb` with Mongoose adapter)
- **RichText**: `@payloadcms/richtext-lexical`
- **Storage**: S3 (`@payloadcms/storage-s3`)
- **Email**: Nodemailer (`@payloadcms/email-nodemailer`)

---

## Key Payload 3.x Guidelines

### 1. Local API Usage
- Server-only initialization:
  ```typescript
  import { getPayload } from 'payload'
  import config from '@payload-config'
  const payload = await getPayload({ config })
  ```
- Always explicitly set `depth` (use `depth: 0` or `depth: 1` unless deeper nested relations are needed).
- Never import `getPayload` or `@payload-config` inside `'use client'` files.

### 2. Collections & Globals
- Define collections in `src/collections/[CollectionName].ts`.
- Register in `src/payload.config.ts`.
- After modifying collection schemas, regenerate types with `npm run generate:types`.
- Use generated types from `@/payload-types` (`Room`, `Booking`, `User`, `Media`, etc.).

### 3. Access Control & Security
- Place reusable access control helpers in `src/access/index.ts`.
- Check `req.user` for authentication and roles (`admin`, `vendor`, `customer`).
- Field-level access must protect role management and private data.
- Pass `{ user: req.user, overrideAccess: false }` when executing queries on behalf of users.

### 4. Hooks
- Use `req.payload` within collection/field hooks for nested queries.
- Return modified `data` in `beforeChange` and `beforeValidate` hooks.
- Pass `context: { skipHooks: true }` in `afterChange` updates to prevent infinite loops.

### 5. Next.js 15 App Router Conventions
- Dynamic route parameters (`params` and `searchParams`) in `page.tsx` and `layout.tsx` are **Promises** in Next.js 15. Always `await params` and `await searchParams`.
