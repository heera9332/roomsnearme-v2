import React from 'react'
import type { ServerProps } from 'payload'
import { isGoogleAuthConfigured, userHasKnownPassword } from '@/lib/google-auth'
import type { User } from '@/payload-types'
import { GoogleAccountManager } from './GoogleAccountManager'

export function GoogleDashboardCard({ user }: ServerProps) {
  if (!user?.id) return null

  const typedUser = user as unknown as User
  const initialStatus = {
    configured: isGoogleAuthConfigured(),
    authenticated: true,
    connected: Boolean(typedUser.googleId),
    googleId: typedUser.googleId ?? null,
    googleEmail: typedUser.googleEmail ?? null,
    authProvider: typedUser.authProvider ?? 'local',
    hasPassword: userHasKnownPassword(typedUser),
    isOwnAccount: true,
    userId: String(typedUser.id),
  }

  return (
    <div style={{ marginTop: '8px' }}>
      <h2
        style={{
          fontSize: '16px',
          fontWeight: 600,
          marginBottom: '8px',
          color: 'var(--theme-text)',
        }}
      >
        Connected Account
      </h2>
      <GoogleAccountManager
        targetUserId={String(typedUser.id)}
        redirectPath="/admin"
        variant="dashboard"
        initialStatus={initialStatus}
      />
    </div>
  )
}
