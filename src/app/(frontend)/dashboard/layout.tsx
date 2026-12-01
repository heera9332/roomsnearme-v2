import '../globals.css'
import type { Metadata } from 'next'
import { Lexend } from 'next/font/google'
import { CookieBanner } from '@/components/cookie-banner'

const lexend = Lexend({
  subsets: ['latin'],
  variable: '--font-lexend',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Vendor Dashboard | Rooms Near Me',
  description: 'Manage your room listings, bookings, and inquiries.',
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={lexend.variable}>
      <body className={`${lexend.className} antialiased bg-gray-50 min-h-screen`}>
        {children}
        <CookieBanner />
      </body>
    </html>
  )
}
