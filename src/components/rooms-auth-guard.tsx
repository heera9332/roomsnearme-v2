'use client'

import Link from 'next/link'
import { ArrowLeft, CheckCircle, Lock, LogIn, ShieldCheck, UserPlus } from 'lucide-react'

interface RoomsAuthGuardProps {
  title?: string
  description?: string
  redirectTo?: string
  signInLabel?: string
  backHref?: string
  backLabel?: string
  showPreviewSkeletons?: boolean
}

export function RoomsAuthGuard({
  title = 'Room Listings are Protected',
  description = 'To ensure verified listings, genuine tenant inquiries, and privacy, full room data, pricing details, and owner contact info are visible exclusively to logged-in members.',
  redirectTo = '/rooms',
  signInLabel = 'Sign In to View Rooms',
  backHref,
  backLabel,
  showPreviewSkeletons = false,
}: RoomsAuthGuardProps) {
  const encodedRedirect = encodeURIComponent(redirectTo)

  return (
    <div className="py-8">
      {backHref && backLabel && (
        <div className="mb-4 max-w-3xl mx-auto">
          <Link href={backHref} className="text-sm text-gray-500 hover:text-primary flex items-center gap-1">
            <ArrowLeft className="w-4 h-4" /> {backLabel}
          </Link>
        </div>
      )}

      <div className="bg-gradient-to-br from-blue-50 via-white to-indigo-50 border border-blue-100 rounded-2xl p-8 md:p-12 text-center max-w-3xl mx-auto shadow-sm">
        <div className="w-16 h-16 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Lock className="w-8 h-8" />
        </div>
        <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">{title}</h2>
        <p className="text-gray-600 max-w-lg mx-auto mb-6 text-sm md:text-base leading-relaxed">
          {description}
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center max-w-md mx-auto">
          <Link
            href={`/auth?action=login&redirect_to=${encodedRedirect}`}
            className="flex items-center justify-center gap-2 bg-primary text-primary-foreground px-6 py-3 rounded-xl font-semibold hover:bg-primary/90 transition shadow-sm text-sm"
          >
            <LogIn className="w-4 h-4" /> {signInLabel}
          </Link>
          <Link
            href={`/auth?action=register&role=customer&redirect_to=${encodedRedirect}`}
            className="flex items-center justify-center gap-2 bg-white text-gray-800 border border-gray-300 px-6 py-3 rounded-xl font-semibold hover:bg-gray-50 transition text-sm"
          >
            <UserPlus className="w-4 h-4" /> Create Free Account
          </Link>
        </div>

        <div className="mt-8 pt-6 border-t flex items-center justify-center gap-6 text-xs text-gray-500 flex-wrap">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-green-600" /> 100% Verified Properties
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle className="w-4 h-4 text-primary" /> No Fake Listings
          </span>
        </div>
      </div>

      {showPreviewSkeletons && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 mt-10 opacity-40 blur-[2px] pointer-events-none select-none">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-white shadow rounded-lg overflow-hidden border">
              <div className="w-full h-44 bg-gray-200" />
              <div className="p-4 space-y-2">
                <div className="h-4 bg-gray-300 rounded w-3/4" />
                <div className="h-3 bg-gray-200 rounded w-1/2" />
                <div className="h-4 bg-gray-300 rounded w-1/3" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
