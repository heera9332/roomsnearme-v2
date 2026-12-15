'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, toast, useAuth } from '@payloadcms/ui'
import { GoogleIcon } from './GoogleIcon'

export interface GoogleConnectionStatus {
  configured: boolean
  authenticated: boolean
  connected: boolean
  googleId: string | null
  googleEmail: string | null
  authProvider: string | null
  hasPassword: boolean
  isOwnAccount: boolean
  userId?: string | null
}

interface GoogleAccountManagerProps {
  targetUserId?: string
  redirectPath: string
  variant?: 'field' | 'dashboard'
  initialStatus?: GoogleConnectionStatus
}

export function GoogleAccountManager({
  targetUserId,
  redirectPath,
  variant = 'field',
  initialStatus,
}: GoogleAccountManagerProps) {
  const router = useRouter()
  const { refreshCookieAsync } = useAuth()
  const [status, setStatus] = useState<GoogleConnectionStatus | null>(initialStatus ?? null)
  const [loading, setLoading] = useState(!initialStatus)
  const [submitting, setSubmitting] = useState(false)
  const [confirmingDisconnect, setConfirmingDisconnect] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const loadStatus = useCallback(async () => {
    setLoading(true)
    try {
      const qs = targetUserId ? `?userId=${encodeURIComponent(targetUserId)}` : ''
      const res = await fetch(`/api/auth/google/status${qs}`, {
        cache: 'no-store',
        credentials: 'include',
      })
      if (res.ok) {
        const data = (await res.json()) as GoogleConnectionStatus
        setStatus(data)
      }
    } catch {
      // ignore network failure
    } finally {
      setLoading(false)
    }
  }, [targetUserId])

  useEffect(() => {
    void loadStatus()
  }, [loadStatus])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const url = new URL(window.location.href)
    const googleStatus = url.searchParams.get('google_status')
    const googleError = url.searchParams.get('google_error')

    if (!googleStatus && !googleError) return

    if (googleStatus === 'connected') {
      const message = 'Google account connected successfully.'
      setBanner({ type: 'success', text: message })
      toast.success(message)
      void loadStatus()
      void refreshCookieAsync?.()
      router.refresh()
    } else if (googleError) {
      setBanner({ type: 'error', text: googleError })
      toast.error(googleError)
    }

    url.searchParams.delete('google_status')
    url.searchParams.delete('google_error')
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`)
  }, [loadStatus, refreshCookieAsync, router])

  const handleConnect = () => {
    const currentPath =
      typeof window !== 'undefined'
        ? `${window.location.pathname}${window.location.search}`
        : redirectPath
    const params = new URLSearchParams({
      action: 'connect',
      redirect_to: currentPath || redirectPath,
    })
    window.location.assign(`/api/auth/google?${params.toString()}`)
  }

  const handleDisconnect = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!status) return

    const requiresPassword = status.isOwnAccount && !status.hasPassword
    if (requiresPassword) {
      if (newPassword.length < 6) {
        setBanner({ type: 'error', text: 'Password must be at least 6 characters.' })
        return
      }
      if (newPassword !== confirmPassword) {
        setBanner({ type: 'error', text: 'Passwords do not match.' })
        return
      }
    }

    setSubmitting(true)
    setBanner(null)
    try {
      const res = await fetch('/api/auth/google/disconnect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          ...(targetUserId ? { userId: targetUserId } : {}),
          ...(requiresPassword ? { newPassword } : {}),
        }),
      })
      const data = (await res.json()) as { error?: string; success?: boolean }
      if (!res.ok) {
        throw new Error(data.error || 'Failed to disconnect Google account.')
      }

      const message = 'Google account disconnected.'
      setBanner({ type: 'success', text: message })
      toast.success(message)
      setConfirmingDisconnect(false)
      setNewPassword('')
      setConfirmPassword('')
      await loadStatus()
      await refreshCookieAsync?.()
      router.refresh()
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to disconnect Google account.'
      setBanner({ type: 'error', text: message })
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  const cardStyle: React.CSSProperties = {
    border: '1px solid var(--theme-elevation-150)',
    backgroundColor: 'var(--theme-elevation-50)',
    borderRadius: 'var(--style-radius-m, 8px)',
    padding: variant === 'dashboard' ? '18px 20px' : '16px',
    marginTop: variant === 'dashboard' ? '24px' : '8px',
    marginBottom: variant === 'dashboard' ? '8px' : '16px',
  }

  const badgeStyle = (connected: boolean): React.CSSProperties => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '3px 10px',
    borderRadius: '999px',
    fontSize: '12px',
    fontWeight: 600,
    backgroundColor: connected ? 'var(--theme-success-100)' : 'var(--theme-elevation-150)',
    color: connected ? 'var(--theme-success-600)' : 'var(--theme-elevation-800)',
  })

  if (loading && !status) {
    return (
      <div style={cardStyle}>
        <div style={{ fontSize: '13px', color: 'var(--theme-elevation-600)' }}>
          Checking Google account connection...
        </div>
      </div>
    )
  }

  if (!status) {
    return null
  }

  const requiresPassword = status.isOwnAccount && !status.hasPassword

  return (
    <div style={cardStyle}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              border: '1px solid var(--theme-elevation-150)',
              backgroundColor: 'var(--theme-elevation-0)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <GoogleIcon size={18} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <strong style={{ fontSize: '14px', color: 'var(--theme-text)' }}>
                Google Account
              </strong>
              <span style={badgeStyle(status.connected)}>
                {status.connected ? 'Connected' : 'Not Connected'}
              </span>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--theme-elevation-650)', marginTop: '3px' }}>
              {status.connected
                ? status.googleEmail
                  ? `Linked to ${status.googleEmail}`
                  : `Linked Google ID: ${status.googleId}`
                : status.configured
                ? status.isOwnAccount
                  ? 'Connect your Google account for one-click sign-in.'
                  : 'Only the account owner can connect their Google account.'
                : 'Google OAuth credentials are not configured on this server.'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {!status.connected && status.isOwnAccount && status.configured && (
            <Button
              type="button"
              buttonStyle="primary"
              size="small"
              margin={false}
              onClick={handleConnect}
            >
              Connect Google Account
            </Button>
          )}

          {status.connected && !confirmingDisconnect && (
            <Button
              type="button"
              buttonStyle="secondary"
              size="small"
              margin={false}
              disabled={submitting}
              onClick={() => {
                setBanner(null)
                setConfirmingDisconnect(true)
              }}
            >
              Disconnect Google
            </Button>
          )}

          {variant === 'dashboard' && (
            <Button
              type="button"
              buttonStyle="subtle"
              size="small"
              margin={false}
              onClick={() => router.push('/admin/account')}
            >
              Account Settings
            </Button>
          )}
        </div>
      </div>

      {banner && (
        <div
          style={{
            marginTop: '12px',
            padding: '10px 12px',
            borderRadius: '6px',
            fontSize: '13px',
            backgroundColor:
              banner.type === 'success' ? 'var(--theme-success-100)' : 'var(--theme-error-100)',
            color:
              banner.type === 'success' ? 'var(--theme-success-600)' : 'var(--theme-error-600)',
          }}
        >
          {banner.text}
        </div>
      )}

      {confirmingDisconnect && status.connected && (
        <form
          onSubmit={handleDisconnect}
          style={{
            marginTop: '14px',
            paddingTop: '14px',
            borderTop: '1px solid var(--theme-elevation-150)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ fontSize: '13px', color: 'var(--theme-text)' }}>
            {requiresPassword
              ? 'This account signed up with Google and does not have a local password yet. Set a password below before disconnecting Google.'
              : 'Are you sure you want to disconnect this Google account? You can reconnect it anytime.'}
          </div>

          {requiresPassword && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '10px',
              }}
            >
              <div>
                <label
                  htmlFor="payload-google-new-password"
                  style={{ display: 'block', fontSize: '12px', marginBottom: '4px' }}
                >
                  New Password (min 6 characters)
                </label>
                <input
                  id="payload-google-new-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="••••••••"
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: '4px',
                    border: '1px solid var(--theme-elevation-200)',
                    backgroundColor: 'var(--theme-input-bg)',
                    color: 'var(--theme-text)',
                  }}
                />
              </div>
              <div>
                <label
                  htmlFor="payload-google-confirm-password"
                  style={{ display: 'block', fontSize: '12px', marginBottom: '4px' }}
                >
                  Confirm Password
                </label>
                <input
                  id="payload-google-confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="••••••••"
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: '4px',
                    border: '1px solid var(--theme-elevation-200)',
                    backgroundColor: 'var(--theme-input-bg)',
                    color: 'var(--theme-text)',
                  }}
                />
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <Button
              type="submit"
              buttonStyle="error"
              size="small"
              margin={false}
              disabled={submitting}
            >
              {submitting
                ? 'Disconnecting...'
                : requiresPassword
                ? 'Set Password & Disconnect'
                : 'Confirm Disconnect'}
            </Button>
            <Button
              type="button"
              buttonStyle="subtle"
              size="small"
              margin={false}
              disabled={submitting}
              onClick={() => {
                setConfirmingDisconnect(false)
                setNewPassword('')
                setConfirmPassword('')
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
