import configPromise from '@payload-config'
import { getPayload, Where } from 'payload'
import { draftMode } from 'next/headers'
import { cache } from 'react'
import type { Category, Post } from '@/payload-types'

export interface QueryPostsParams {
  q?: string
  category?: string
  limit?: number
  page?: number
}

export interface PaginatedPostsResult {
  docs: Post[]
  totalDocs: number
  totalPages: number
  page: number
  limit: number
  hasNextPage: boolean
  hasPrevPage: boolean
}

/**
 * Fetch all published post slugs for static generation (no request-scoped APIs)
 */
export async function queryAllPostSlugs(): Promise<Array<{ slug: string }>> {
  try {
    const payload = await getPayload({ config: configPromise })
    const result = await payload.find({
      collection: 'posts',
      draft: false,
      limit: 1000,
      pagination: false,
      depth: 0,
      select: {
        slug: true,
      },
    })
    return result.docs
      .map((doc) => doc.slug || doc.id)
      .filter((slug): slug is string => Boolean(slug))
      .map((slug) => ({ slug: String(slug) }))
  } catch (error) {
    console.error('Error fetching post slugs for static params:', error)
    return []
  }
}

/**
 * Fetch a single blog post by its slug (Cached for SSR/SSG)
 */
export const queryPostBySlug = cache(async ({ slug }: { slug: string }): Promise<Post | null> => {
  try {
    const { isEnabled: draft } = await draftMode()
    const payload = await getPayload({ config: configPromise })

    const result = await payload.find({
      collection: 'posts',
      draft,
      limit: 1,
      pagination: false,
      overrideAccess: draft,
      depth: 2,
      where: {
        slug: {
          equals: slug,
        },
      },
    })
    return result.docs?.[0] || null
  } catch (error) {
    console.error('Error fetching post by slug:', error)
    return null
  }
})

/**
 * Fetch paginated blog posts with optional search query and category filtering (Cached for SSR)
 */
export const queryPosts = cache(
  async ({
    q = '',
    category = '',
    limit = 9,
    page = 1,
  }: QueryPostsParams): Promise<PaginatedPostsResult> => {
    try {
      const { isEnabled: draft } = await draftMode()
      const payload = await getPayload({ config: configPromise })

      const andConditions: Where[] = []

      // Keyword search filter on title or excerpt
      if (q && q.trim()) {
        andConditions.push({
          or: [
            {
              title: {
                like: q.trim(),
              },
            },
            {
              excerpt: {
                like: q.trim(),
              },
            },
          ],
        })
      }

      // Category filter
      if (category && category.trim()) {
        // Find category by name
        const catRes = await payload.find({
          collection: 'categories',
          where: {
            name: {
              like: category.trim(),
            },
          },
          limit: 1,
        })
        const catDoc = catRes.docs?.[0]
        if (catDoc?.posts && Array.isArray(catDoc.posts) && catDoc.posts.length > 0) {
          const postIds = catDoc.posts.map((p) => (typeof p === 'object' ? p.id : p))
          andConditions.push({
            id: {
              in: postIds,
            },
          })
        }
      }

      const whereQuery: Where = andConditions.length > 0 ? { and: andConditions } : {}

      const result = await payload.find({
        collection: 'posts',
        draft,
        limit,
        pagination: true,
        overrideAccess: draft,
        page,
        sort: '-publishedDate',
        depth: 1,
        where: whereQuery,
      })

      return {
        docs: result.docs as Post[],
        totalDocs: result.totalDocs,
        totalPages: result.totalPages,
        page: result.page || 1,
        limit: result.limit,
        hasNextPage: result.hasNextPage,
        hasPrevPage: result.hasPrevPage,
      }
    } catch (error) {
      console.error('Error fetching paginated posts:', error)
      return {
        docs: [],
        totalDocs: 0,
        totalPages: 1,
        page: 1,
        limit,
        hasNextPage: false,
        hasPrevPage: false,
      }
    }
  },
)

/**
 * Fetch all categories for blog sidebar (Cached for SSR)
 */
export const queryCategories = cache(async (): Promise<Category[]> => {
  try {
    const payload = await getPayload({ config: configPromise })
    const result = await payload.find({
      collection: 'categories',
      limit: 50,
      depth: 0,
    })
    return result.docs as Category[]
  } catch (error) {
    console.error('Error fetching categories:', error)
    return []
  }
})

/**
 * Fetch recent / related blog posts excluding current post
 */
export const queryRecentPosts = cache(
  async ({
    excludeId,
    limit = 3,
  }: {
    excludeId?: string
    limit?: number
  }): Promise<Post[]> => {
    try {
      const payload = await getPayload({ config: configPromise })
      const where: Where = excludeId
        ? {
            id: {
              not_equals: excludeId,
            },
          }
        : {}

      const result = await payload.find({
        collection: 'posts',
        limit,
        sort: '-publishedDate',
        depth: 1,
        where,
      })
      return result.docs as Post[]
    } catch (error) {
      console.error('Error fetching recent posts:', error)
      return []
    }
  },
)
