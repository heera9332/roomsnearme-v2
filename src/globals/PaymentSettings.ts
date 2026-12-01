import type { GlobalConfig } from 'payload'
import { isAdmin } from '@/access'

export const PaymentSettings: GlobalConfig = {
  slug: 'payment-settings',
  label: 'Payment Settings',
  admin: {
    group: 'Settings',
    description: 'Enable or disable checkout payment methods across the platform.',
  },
  access: {
    read: () => true,
    update: isAdmin,
  },
  fields: [
    {
      name: 'enableCOD',
      type: 'checkbox',
      label: 'Enable Cash on Delivery (COD)',
      defaultValue: true,
      admin: {
        description: 'Allow customers to place bookings with Cash on Delivery / Pay at Property.',
      },
    },
    {
      name: 'codLabel',
      type: 'text',
      label: 'COD Display Label',
      defaultValue: 'Cash on Delivery (Pay at Property)',
      admin: {
        condition: (data) => Boolean(data?.enableCOD),
      },
    },
    {
      name: 'codInstructions',
      type: 'textarea',
      label: 'COD Customer Instructions',
      defaultValue: 'Pay in cash or UPI directly at the property during check-in.',
      admin: {
        condition: (data) => Boolean(data?.enableCOD),
      },
    },
    {
      name: 'enableUPI',
      type: 'checkbox',
      label: 'Enable UPI Payment',
      defaultValue: true,
      admin: {
        description: 'Allow customers to pay via UPI QR / UPI ID during checkout.',
      },
    },
    {
      name: 'upiId',
      type: 'text',
      label: 'Platform UPI ID',
      defaultValue: 'roomsnearme@upi',
      admin: {
        condition: (data) => Boolean(data?.enableUPI),
      },
    },
  ],
}
