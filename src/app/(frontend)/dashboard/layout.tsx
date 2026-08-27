import '../globals.css'
import type { Metadata } from 'next'
import { Jost, Manrope, Open_Sans } from 'next/font/google'

const jost = Jost({ subsets: ['latin'], variable: '--font-jost' })
const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope' })
const openSans = Open_Sans({
  subsets: ['latin'],
  variable: '--font-open-sans',
})

export const metadata: Metadata = {
  title: 'Vendor Dashboard | Rooms Near Me',
  description: 'Manage your room listings, bookings, and inquiries.',
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jost.variable} ${manrope.variable} ${openSans.variable}`}>
      <body className="antialiased bg-gray-50 min-h-screen">
        {children}
      </body>
    </html>
  )
}
