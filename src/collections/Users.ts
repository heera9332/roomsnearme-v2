import { adminOnlyFieldAccess, isAdmin } from '@/access'
import type { CollectionConfig } from 'payload'

export const Users: CollectionConfig = {
  slug: 'users',
  auth: {
    loginWithUsername: {
      allowEmailLogin: true,
      requireUsername: true,
    },
  },
  access: {
    // Only admins can access the Payload CMS Admin panel (/admin)
    admin: isAdmin,

    // Anyone can register
    create: () => true,

    // Admins can read all users; users can read their own profile; vendors can be read for room listings
    read: ({ req, id }) => {
      if (isAdmin({ req })) return true
      if (req.user && id && req.user.id === id) return true
      // Allow reading user public info (name, upi) if requested by authenticated user
      if (req.user) return true
      return false
    },

    // Admins can update any user; users can update their own profile
    update: ({ req, id }) => {
      if (isAdmin({ req })) return true
      if (req.user && id) return req.user.id === id
      return false
    },

    // Only admins can delete users
    delete: isAdmin,
  },
  admin: {
    defaultColumns: ['name', 'email', 'username', 'roles'],
    useAsTitle: 'name',
  },
  hooks: {
    beforeOperation: [
      ({ args, operation, req }) => {
        if (operation === 'resetPassword') {
          req.context.isResetPassword = true
        }
        return args
      },
    ],
    beforeValidate: [
      ({ data, req }) => {
        if (data && req.context?.isResetPassword) {
          data.hasPassword = true
        }
        return data
      },
    ],
    beforeChange: [
      ({ data, req }) => {
        if (data?.password && !req.context?.isGoogleAutoPassword) {
          data.hasPassword = true
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'name',
      label: 'Full Name',
      type: 'text',
    },
    {
      name: 'oldId',
      label: 'oldId',
      type: 'text',
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'username',
      type: 'text',
      label: 'Username / Mobile',
      unique: true,
      required: true,
    },
    {
      name: 'roles',
      label: 'Roles',
      type: 'select',
      options: [
        {
          label: 'Customer (Renter)',
          value: 'customer',
        },
        {
          label: 'Administrator',
          value: 'admin',
        },
        {
          label: 'Vendor (Property Owner)',
          value: 'vendor',
        },
      ],
      defaultValue: ['customer'],
      hasMany: true,
      required: true,
    },
    {
      name: 'phone',
      label: 'Phone Number',
      type: 'text',
    },
    {
      name: 'bio',
      label: 'Bio / About',
      type: 'textarea',
    },
    {
      name: 'website',
      label: 'Website / Social Link',
      type: 'text',
    },
    {
      name: 'avatarUrl',
      label: 'Avatar URL',
      type: 'text',
    },
    {
      name: 'googleId',
      label: 'Google Account ID',
      type: 'text',
      index: true,
      access: {
        create: adminOnlyFieldAccess,
        update: adminOnlyFieldAccess,
      },
      admin: {
        position: 'sidebar',
        readOnly: true,
      },
    },
    {
      name: 'googleEmail',
      label: 'Connected Google Email',
      type: 'text',
      access: {
        create: adminOnlyFieldAccess,
        update: adminOnlyFieldAccess,
      },
      admin: {
        position: 'sidebar',
        readOnly: true,
      },
    },
    {
      name: 'authProvider',
      label: 'Auth Provider',
      type: 'select',
      defaultValue: 'local',
      options: [
        { label: 'Email / Password', value: 'local' },
        { label: 'Google OAuth', value: 'google' },
      ],
      access: {
        create: adminOnlyFieldAccess,
        update: adminOnlyFieldAccess,
      },
      admin: {
        position: 'sidebar',
        readOnly: true,
      },
    },
    {
      name: 'hasPassword',
      label: 'Has Local Password',
      type: 'checkbox',
      defaultValue: true,
      access: {
        create: adminOnlyFieldAccess,
        update: adminOnlyFieldAccess,
      },
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'Tracks whether the user has a known local password',
      },
    },
    {
      name: 'googleAccountConnection',
      label: 'Google Account Connection',
      type: 'ui',
      admin: {
        components: {
          Field: '@/components/payload/GoogleAccountField#GoogleAccountField',
        },
      },
    },
    {
      name: 'savedRooms',
      label: 'Saved Rooms (Wishlist)',
      type: 'relationship',
      relationTo: 'rooms',
      hasMany: true,
    },
    {
      name: 'upi',
      label: 'UPI ID (Vendor Payout)',
      type: 'text',
      admin: {
        description: 'Used for vendor payouts and settlements',
      },
    },
    {
      name: 'billing',
      type: 'group',
      label: 'Billing Information',
      fields: [
        { name: 'billingFirstName', label: 'First Name', type: 'text' },
        { name: 'billingLastName', label: 'Last Name', type: 'text' },
        { name: 'billingCompany', label: 'Company Name', type: 'text' },
        { name: 'billingAddress1', label: 'Address Line 1', type: 'text' },
        { name: 'billingAddress2', label: 'Address Line 2', type: 'text' },
        { name: 'billingCity', label: 'City', type: 'text' },
        { name: 'billingState', label: 'State/Province', type: 'text' },
        { name: 'billingPostcode', label: 'Postal Code', type: 'text' },
        { name: 'billingCountry', label: 'Country', type: 'text' },
        { name: 'billingEmail', label: 'Billing Email', type: 'email' },
        { name: 'billingPhone', label: 'Phone Number', type: 'text' },
      ],
    },
    {
      name: 'shipping',
      type: 'group',
      label: 'Shipping / Current Address',
      fields: [
        { name: 'shippingFirstName', label: 'First Name', type: 'text' },
        { name: 'shippingLastName', label: 'Last Name', type: 'text' },
        { name: 'shippingCompany', label: 'Company Name', type: 'text' },
        { name: 'shippingAddress1', label: 'Address Line 1', type: 'text' },
        { name: 'shippingAddress2', label: 'Address Line 2', type: 'text' },
        { name: 'shippingCity', label: 'City', type: 'text' },
        { name: 'shippingState', label: 'State/Province', type: 'text' },
        { name: 'shippingPostcode', label: 'Postal Code', type: 'text' },
        { name: 'shippingCountry', label: 'Country', type: 'text' },
      ],
    },
  ],
  timestamps: true,
}
