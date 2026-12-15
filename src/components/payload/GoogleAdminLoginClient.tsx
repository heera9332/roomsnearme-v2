'use client'

import React, { useState } from 'react'
import { Button } from '@payloadcms/ui'
import { GoogleIcon } from './GoogleIcon'

export function GoogleAdminLoginClient({ initialError }: { initialError: string | null }) {
  const [redirecting, setRedirecting] = useState(false)

  const handleClick = () => {
    setRedirecting(true)
    const params = new URLSearchParams({
      action: 'login',
      redirect_to: '/admin',
    })
    window.location.assign(`/api/auth/google?${params.toString()}`)
  }

  return (
    <div style={{ marginTop: '20px' }}>
      {initialError && (
        <div
          style={{
            marginBottom: '12px',
            padding: '10px 12px',
            borderRadius: '6px',
            fontSize: '13px',
            backgroundColor: 'var(--theme-error-100)',
            color: 'var(--theme-error-600)',
          }}
        >
          {initialError}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '14px',
        }}
      >
        <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--theme-elevation-150)' }} />
        <span
          style={{
            fontSize: '11px',
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            color: 'var(--theme-elevation-500)',
          }}
        >
          or
        </span>
        <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--theme-elevation-150)' }} />
      </div>

      <Button
        type="button"
        buttonStyle="secondary"
        size="large"
        margin={false}
        disabled={redirecting}
        onClick={handleClick}
        className="w-full"
        extraButtonProps={{
          style: {
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
          },
        }}
      >
        <GoogleIcon size={16} />
        <span>{redirecting ? 'Redirecting to Google...' : 'Continue with Google'}</span>
      </Button>
    </div>
  )
}
