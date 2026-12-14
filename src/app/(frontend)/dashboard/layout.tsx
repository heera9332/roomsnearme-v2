import '../globals.css'
import type { Metadata } from 'next'
import { Lexend } from 'next/font/google'
import { AuthSync } from '@/components/auth-sync'
import { CookieBanner } from '@/components/cookie-banner'
import { FloatingWhatsApp } from '@/components/floating-whatsapp'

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
      <body className="font-sans antialiased bg-gray-50 min-h-screen">
        <AuthSync />
        {children}
        <FloatingWhatsApp />
        <CookieBanner />
      </body>
    </html>
  )
}
