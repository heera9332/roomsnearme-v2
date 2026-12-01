import { isAdmin, isLoggedIn } from '@/access'
import type { CollectionConfig, PayloadRequest } from 'payload'

function extractRoomId(roomValue: unknown): string | null {
  if (typeof roomValue === 'string' && roomValue) return roomValue
  if (typeof roomValue === 'object' && roomValue !== null && 'id' in roomValue) {
    const id = (roomValue as { id?: unknown }).id
    return typeof id === 'string' && id ? id : null
  }
  return null
}

async function syncRoomReviewStats(req: PayloadRequest, roomValue: unknown) {
  const roomId = extractRoomId(roomValue)
  if (!roomId) return

  try {
    const reviewsRes = await req.payload.find({
      collection: 'reviews',
      where: {
        room: { equals: roomId },
      },
      depth: 0,
      limit: 1000,
    })

    const docs = reviewsRes.docs || []
    const reviewCount = docs.length
    const averageRating =
      reviewCount > 0
        ? Number(
            (docs.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / reviewCount).toFixed(1),
          )
        : 0

    await req.payload.update({
      collection: 'rooms',
      id: roomId,
      data: {
        averageRating,
        reviewCount,
      },
      context: { skipHooks: true },
      overrideAccess: true,
    })
  } catch (err) {
    req.payload.logger.error({ err, roomId }, 'Failed to sync room review stats')
  }
}

export const Reviews: CollectionConfig = {
  slug: 'reviews',
  labels: {
    singular: 'Review',
    plural: 'Reviews',
  },
  admin: {
    useAsTitle: 'reviewText',
    defaultColumns: ['room', 'user', 'rating', 'createdAt'],
  },
  access: {
    read: () => true,
    create: ({ req }) => isLoggedIn({ req }),
    update: ({ req }) => isAdmin({ req }),
    delete: ({ req }) => isAdmin({ req }),
  },
  hooks: {
    beforeChange: [
      async ({ req, data, operation }) => {
        if (operation === 'create') {
          // for create operations, set the `user` relationship to the authenticated user
          data.user = req?.user?.id
        }
        return data
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, req, context }) => {
        if (context?.skipHooks) return doc
        const currentRoomId = extractRoomId(doc?.room)
        const previousRoomId = extractRoomId(previousDoc?.room)
        await syncRoomReviewStats(req, currentRoomId)
        if (previousRoomId && previousRoomId !== currentRoomId) {
          await syncRoomReviewStats(req, previousRoomId)
        }
        return doc
      },
    ],
    afterDelete: [
      async ({ doc, req, context }) => {
        if (context?.skipHooks) return doc
        await syncRoomReviewStats(req, doc?.room)
        return doc
      },
    ],
  },
  fields: [
    {
      name: 'room',
      type: 'relationship',
      relationTo: 'rooms',
      required: true,
      label: 'Reviewed Room',
    },
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      label: 'Reviewer',
    },
    {
      name: 'rating',
      type: 'number',
      min: 1,
      max: 5,
      required: true,
      label: 'Rating (1-5)',
    },
    {
      name: 'reviewText',
      type: 'textarea',
      required: true,
      label: 'Your Review',
    },
    {
      name: 'photos',
      type: 'upload',
      relationTo: 'media',
      hasMany: true,
      label: 'Review Images (optional)',
    },
    {
      name: 'likes',
      type: 'array',
      label: 'Likes',
      admin: { readOnly: true },
      fields: [
        {
          name: 'user',
          type: 'relationship',
          relationTo: 'users',
          required: true,
        },
        {
          name: 'likedAt',
          type: 'date',
          defaultValue: () => new Date().toISOString(),
        },
      ],
    },
    {
      name: 'comments',
      type: 'array',
      label: 'Comments on Review',
      fields: [
        {
          name: 'user',
          type: 'relationship',
          relationTo: 'users',
          required: true,
        },
        {
          name: 'comment',
          type: 'textarea',
          required: true,
        },
        {
          name: 'createdAt',
          type: 'date',
          defaultValue: () => new Date().toISOString(),
          admin: { readOnly: true },
        },
      ],
    },
  ],
  versions: {
    drafts: true,
  },
  timestamps: true,
}
