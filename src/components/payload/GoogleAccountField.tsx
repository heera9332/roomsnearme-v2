'use client'

import React from 'react'
import { useAuth, useDocumentInfo } from '@payloadcms/ui'
import { GoogleAccountManager } from './GoogleAccountManager'

export function GoogleAccountField() {
  const { id } = useDocumentInfo()
  const { user } = useAuth()

  if (!id) {
    return (
      <div
        style={{
          border: '1px solid var(--theme-elevation-150)',
          backgroundColor: 'var(--theme-elevation-50)',
          borderRadius: 'var(--style-radius-m, 8px)',
          padding: '14px 16px',
          fontSize: '13px',
          color: 'var(--theme-elevation-650)',
          marginBottom: '16px',
        }}
      >
        Save this user first to manage their Google account connection.
      </div>
    )
  }

  const targetUserId = String(id)
  const isOwnAccount = Boolean(user?.id && String(user.id) === targetUserId)
  const redirectPath = isOwnAccount ? '/admin/account' : `/admin/collections/users/${targetUserId}`

  return (
    <div className="field-type ui">
      <label className="field-label" style={{ display: 'block', marginBottom: '6px' }}>
        Connected Accounts
      </label>
      <GoogleAccountManager
        targetUserId={targetUserId}
        redirectPath={redirectPath}
        variant="field"
      />
    </div>
  )
}
