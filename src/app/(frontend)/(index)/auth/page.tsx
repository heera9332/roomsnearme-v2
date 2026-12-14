// app/auth/page.tsx
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { Loader2 } from 'lucide-react'
import { AuthView } from '@/features/auth/components/auth-view'
import { parseAuthAction, parseAuthRole } from '@/features/auth/types'

// Optional: SEO metadata for /auth
export const metadata: Metadata = {
  title: 'Account · Sign in or Register | RoomsNearMe',
  description:
    'Sign in to your RoomsNearMe account or create a new customer or vendor account. Access bookings, manage listings, and update your profile.',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  alternates: { canonical: 'https://www.roomsnearme.in/auth' },
  openGraph: {
    type: 'website',
    url: 'https://www.roomsnearme.in/auth',
    siteName: 'RoomsNearMe',
    title: 'Sign in or Register · RoomsNearMe',
    description:
      'Log in or create a customer/vendor account to manage bookings and listings on RoomsNearMe.',
    images: ['https://www.roomsnearme.in/og/auth.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sign in or Register · RoomsNearMe',
    description:
      'Log in or create a customer/vendor account to manage bookings and listings on RoomsNearMe.',
    images: ['https://www.roomsnearme.in/og/auth.png'],
  },
}

type Props = {
  searchParams?: Promise<{
    action?: string
    role?: string
    redirect_to?: string
    token?: string
  }>
}

// Server Component: reads search params, applies defaults, and renders the client UI
export default async function Page({ searchParams }: Props) {
  const sp = (await searchParams) || {}

  const actionParam = parseAuthAction(sp.action)
  const roleParam = parseAuthRole(sp.role)
  const redirectTo = sp.redirect_to || ''
  const token = sp.token || ''
  const googleEnabled = Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim(),
  )

  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      }
    >
      <AuthView
        initialAction={actionParam}
        initialRole={roleParam}
        initialRedirectTo={redirectTo}
        initialToken={token}
        googleEnabled={googleEnabled}
      />
    </Suspense>
  )
}
