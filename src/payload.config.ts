// storage-adapter-import-placeholder
import path from 'path'
import sharp from 'sharp'
import nodemailer from 'nodemailer'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { formBuilderPlugin } from '@payloadcms/plugin-form-builder'
import { seoPlugin } from '@payloadcms/plugin-seo'
import { ecommercePlugin, USD } from '@payloadcms/plugin-ecommerce'
import {
  adminOnly,
  adminOnlyFieldAccess,
  adminOrCustomerOwner,
  adminOrPublishedStatus,
  customerOnlyFieldAccess,
} from '@/access'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'

import { Users } from '@/collections/Users'
import { Media } from '@/collections/Media'
import { Posts } from '@/collections/Posts'
import { Tags } from '@/collections/Tags'
import { Comments } from '@/collections/Comments'
import { Categories } from '@/collections/Categories'
import { Bookings } from '@/collections/Bookings'
import { Rooms } from '@/collections/Rooms'
import { Reviews } from './collections/Reviews'

import { s3Storage } from '@payloadcms/storage-s3'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const emailTransport = nodemailerAdapter({
  defaultFromAddress: process.env.SMTP_FROM!,
  defaultFromName: 'Roomsnearme',
  transport: nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  }),
}) 

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },

  collections: [Users, Media, Posts, Categories, Tags, Comments, Rooms, Bookings, Reviews],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: mongooseAdapter({
    url: process.env.DATABASE_URI || '',
  }),
  sharp,

  email: emailTransport,

  plugins: [
    formBuilderPlugin({
      beforeEmail: (emails, ...rest) => {
        const submission = rest && rest[0] && rest[0].data ? rest[0].data : {}

        const fieldsHtml = Array.isArray(submission.submissionData)
          ? submission.submissionData
              .map((item) => `<p><strong>${item.field}:</strong> ${item.value}</p>`)
              .join('')
          : '<p><em>No submission data found</em></p>'

        // Extract user email from form data
        const userEmail = Array.isArray(submission.submissionData)
          ? submission.submissionData.find((item) => item.field === 'email')?.value
          : null

        // Email to admin (original recipients)
        const adminEmails = emails.map((email) => ({
          ...email,
          html: `
        <div>
          <p>New form submission received:</p>
          ${fieldsHtml}
        </div>
      `,
        }))

        // Email to user (confirmation)
        const userConfirmation = userEmail
          ? [
              {
                ...adminEmails[0], // Use the first email's config as template
                to: userEmail,
                subject: 'Thank you for your submission!',
                html: `
              <div>
                <p>Thank you for contacting us! We have received your message and will reply soon.</p>
                <hr>
                <p><strong>Here's a copy of what you submitted:</strong></p>
                ${fieldsHtml}
              </div>
            `,
              },
            ]
          : []

        // Return all emails (admin + user)
        return [...adminEmails, ...userConfirmation]
      },

      formSubmissionOverrides: {
        access: {
          create: () => true,
          update: ({ req }) => {
            return req.user?.roles?.includes('admin') || false
          },
          delete: ({ req }) => {
            return req.user?.roles?.includes('admin') || false
          },
          read: () => true,
        },
      },
      fields: {
        text: true,
        textarea: true,
        select: true,
        email: true,
        state: true,
        country: true,
        checkbox: true,
        number: true,
        message: true,
        date: true,
        payment: true,
      },
    }),

    s3Storage({
      collections: {
        media: {
          prefix: "media",
        },
      },
      bucket: process.env.S3_BUCKET!,
      config: {
        forcePathStyle: true,
        credentials: {
          accessKeyId: process.env.S3_ACCESS_KEY_ID!,
          secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
        },
        region: process.env.S3_REGION,
        endpoint: process.env.S3_ENDPOINT,
      },
    }),

    seoPlugin({
      collections: ['posts'],
      uploadsCollection: 'media',
      tabbedUI: true,
      generateTitle: ({ doc }) => (doc?.title ? `${doc.title} | Rooms Near Me` : 'Rooms Near Me'),
      generateDescription: ({ doc, collectionSlug }) => {
        if (doc?.excerpt) return doc.excerpt
        if (collectionSlug === 'rooms' && doc?.title) {
          const location = [doc.area, doc.city].filter(Boolean).join(', ')
          return location
            ? `${doc.title} in ${location} — View rent, amenities, and book on Rooms Near Me.`
            : `${doc.title} — View rent, amenities, and book on Rooms Near Me.`
        }
        return doc?.title ? `${doc.title} — Rooms Near Me` : ''
      },
      generateImage: ({ doc }) => {
        if (!doc?.featuredImage) return ''
        return typeof doc.featuredImage === 'object'
          ? doc.featuredImage?.id || ''
          : doc.featuredImage
      },
      generateURL: ({ doc, collectionSlug }) => {
        const siteUrl =
          process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, '') || 'https://roomsnearme.in'
        if (collectionSlug === 'posts' && doc?.slug) {
          return `${siteUrl}/blogs/${doc.slug}`
        }
        if (collectionSlug === 'rooms' && doc?.id) {
          return `${siteUrl}/rooms/${doc.id}`
        }
        return siteUrl
      },
    }),

    ecommercePlugin({
      access: {
        adminOnly,
        adminOnlyFieldAccess,
        adminOrCustomerOwner,
        adminOrPublishedStatus,
        customerOnlyFieldAccess,
      },
      customers: {
        slug: 'users',
      },
      currencies: {
        defaultCurrency: 'INR',
        supportedCurrencies: [
          {
            code: 'INR',
            decimals: 2,
            label: 'Indian Rupee',
            symbol: '₹',
          },
          USD,
        ],
      },
      products: {
        productsCollectionOverride: ({ defaultCollection }) => ({
          ...defaultCollection,
          admin: {
            ...defaultCollection.admin,
            useAsTitle: 'title',
            defaultColumns: ['title', ...(defaultCollection.admin?.defaultColumns || [])],
          },
          fields: [
            {
              name: 'title',
              type: 'text',
              required: true,
            },
            ...defaultCollection.fields,
          ],
        }),
      },
    }),
  ],

  endpoints: [
    // importRoomsEndpoint
  ]
})
