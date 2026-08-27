---
description: Comprehensive guidelines, patterns, and best practices for Payload CMS 3.x with Next.js 15
globs: ["src/**/*", "payload.config.ts", "package.json"]
---

# Payload CMS 3.x Development Rules & Best Practices

## 1. Architecture & Core Dependencies
- Payload CMS 3.x runs directly inside Next.js 15 App Router without an external Express server.
- Database: `@payloadcms/db-mongodb` (Mongoose adapter).
- RichText: `@payloadcms/richtext-lexical`.
- Storage: `@payloadcms/storage-s3`.
- Types: Automatically generated into `src/payload-types.ts`.

## 2. Server-Side Data Fetching (Local API)
- Import `getPayload` and config via:
  ```typescript
  import { getPayload } from 'payload'
  import config from '@payload-config'

  const payload = await getPayload({ config })
  ```
- Do not import `getPayload` in client components (`'use client'`).
- Always pass explicit `depth` (e.g., `depth: 0` for IDs or `depth: 1` for 1-level relations) to avoid expensive database population.
- Pass `user` and `overrideAccess: false` when queries should respect access control rules.

## 3. Collections & Fields
- Each collection should be defined in its own file under `src/collections/` and typed as `CollectionConfig`.
- Export collection objects and register them in `src/payload.config.ts`.
- Field types: `text`, `textarea`, `number`, `select`, `relationship`, `upload`, `array`, `group`, `blocks`, `richText`, `date`, `checkbox`, `point`, `json`.
- Upload relations: Set `relationTo: 'media'`.
- Indexing: Ensure unique or heavily queried fields have `index: true` or `unique: true`.
- Run `npm run generate:types` and `npm run generate:importmap` whenever collections or fields are added or updated.

## 4. Access Control (`src/access/`)
- Define modular access handlers in `src/access/index.ts`.
- Access handlers receive `{ req, id, data, doc }`.
- Return `boolean` or a `Where` filter object.
- Access checks should look for `req.user` and user roles (`admin`, `vendor`, `customer`).

## 5. Hooks
- Use `beforeValidate`, `beforeChange`, `afterChange`, `beforeRead`, `afterRead`, `beforeDelete`, `afterDelete`.
- In `beforeChange` and `beforeValidate`, always return the modified `data` object.
- Inside hooks, execute database calls using `req.payload` rather than importing payload.
- Prevent recursive update loops in `afterChange` by setting `context: { skipHooks: true }`.

## 6. Next.js 15 Specifics
- In Next.js 15, `params` and `searchParams` in server components (pages, layouts) are **Promises**:
  ```typescript
  export default async function Page({
    params,
    searchParams,
  }: {
    params: Promise<{ slug: string }>
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
  }) {
    const { slug } = await params
    const { s } = await searchParams
    // ...
  }
  ```
