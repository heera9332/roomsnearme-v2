import React from 'react'
import type { ServerProps } from 'payload'
import { isGoogleAuthConfigured } from '@/lib/google-auth'
import { GoogleAdminLoginClient } from './GoogleAdminLoginClient'

export function GoogleAdminLoginButton({ searchParams }: ServerProps) {
  if (!isGoogleAuthConfigured()) return null

  const rawError = searchParams?.google_error
  const initialError = Array.isArray(rawError)
    ? rawError[0] || null
    : typeof rawError === 'string'
    ? rawError
    : null

  return <GoogleAdminLoginClient initialError={initialError} />
}
