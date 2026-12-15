'use client'

import * as React from 'react'
import { CheckCircle2, Link2, Loader2, Unlink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { axios } from '@/lib/axios'
import { useAuthStore } from '@/store/auth-store'
import { getErrorMessage } from '../utils'

interface GoogleStatusResponse {
  configured: boolean
  connected: boolean
  googleEmail: string | null
  googleId: string | null
  hasPassword: boolean
}

interface GoogleConnectionCardProps {
  redirectTo: string
  onMessage?: (msg: { type: 'success' | 'error'; text: string }) => void
}

function GoogleIcon() {
  return (
    <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  )
}

export function GoogleConnectionCard({ redirectTo, onMessage }: GoogleConnectionCardProps) {
  const { user, fetchMe } = useAuthStore()
  const [status, setStatus] = React.useState<GoogleStatusResponse | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [submitting, setSubmitting] = React.useState(false)
  const [confirmingDisconnect, setConfirmingDisconnect] = React.useState(false)
  const [newPassword, setNewPassword] = React.useState('')
  const [confirmPassword, setConfirmPassword] = React.useState('')

  const loadStatus = React.useCallback(async () => {
    setLoading(true)
    try {
      const res = await axios.get<GoogleStatusResponse>('/api/auth/google/status', {
        headers: { 'Cache-Control': 'no-cache' },
      })
      setStatus(res.data)
    } catch {
      // Fallback to store user if status check fails
      if (user) {
        setStatus({
          configured: true,
          connected: Boolean(user.googleId),
          googleEmail: user.googleEmail ?? null,
          googleId: user.googleId ?? null,
          hasPassword:
            user.hasPassword === true ||
            (user.hasPassword !== false && user.authProvider !== 'google'),
        })
      }
    } finally {
      setLoading(false)
    }
  }, [user])

  React.useEffect(() => {
    void loadStatus()
  }, [loadStatus])

  React.useEffect(() => {
    if (typeof window === 'undefined') return
    const url = new URL(window.location.href)
    const googleStatus = url.searchParams.get('google_status')
    const googleError = url.searchParams.get('google_error')
    if (!googleStatus && !googleError) return

    if (googleStatus === 'connected') {
      onMessage?.({ type: 'success', text: 'Google account connected successfully.' })
      void fetchMe({ silent: true })
      void loadStatus()
    } else if (googleError) {
      onMessage?.({ type: 'error', text: googleError })
    }

    url.searchParams.delete('google_status')
    url.searchParams.delete('google_error')
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`)
  }, [fetchMe, loadStatus, onMessage])

  const handleConnect = () => {
    setSubmitting(true)
    const params = new URLSearchParams({
      action: 'connect',
      redirect_to: redirectTo,
    })
    window.location.assign(`/api/auth/google?${params.toString()}`)
  }

  const handleDisconnect = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!status) return

    if (!status.hasPassword) {
      if (newPassword.length < 6) {
        onMessage?.({ type: 'error', text: 'Password must be at least 6 characters.' })
        return
      }
      if (newPassword !== confirmPassword) {
        onMessage?.({ type: 'error', text: 'Passwords do not match.' })
        return
      }
    }

    setSubmitting(true)
    try {
      await axios.post('/api/auth/google/disconnect', {
        ...(!status.hasPassword ? { newPassword } : {}),
      })
      setConfirmingDisconnect(false)
      setNewPassword('')
      setConfirmPassword('')
      await fetchMe({ silent: true })
      await loadStatus()
      onMessage?.({ type: 'success', text: 'Google account disconnected.' })
    } catch (error) {
      onMessage?.({
        type: 'error',
        text: getErrorMessage(error, 'Failed to disconnect Google account.'),
      })
    } finally {
      setSubmitting(false)
    }
  }

  if (loading && !status) {
    return (
      <Card className="p-6 shadow-sm border">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          Checking Google connection...
        </div>
      </Card>
    )
  }

  if (!status) return null

  return (
    <Card className="p-6 shadow-sm border">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg border bg-white flex items-center justify-center shrink-0">
            <GoogleIcon />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-gray-900 text-base">Google Account</h3>
              {status.connected ? (
                <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium bg-green-100 text-green-700">
                  <CheckCircle2 className="w-3 h-3" />
                  Connected
                </span>
              ) : (
                <span className="inline-flex items-center text-xs px-2 py-0.5 rounded-full font-medium bg-gray-100 text-gray-600">
                  Not Connected
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {status.connected
                ? status.googleEmail
                  ? `Connected to ${status.googleEmail}`
                  : 'Your Google account is linked for quick sign-in.'
                : status.configured
                ? 'Link your Google account to sign in with one click.'
                : 'Google Sign-In is currently unavailable.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!status.connected && status.configured && (
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={handleConnect}
              className="cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Link2 className="mr-2 h-4 w-4" />
              )}
              Connect Google
            </Button>
          )}

          {status.connected && !confirmingDisconnect && (
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={() => setConfirmingDisconnect(true)}
              className="text-red-600 hover:bg-red-50 hover:text-red-700 cursor-pointer"
            >
              <Unlink className="mr-2 h-4 w-4" />
              Disconnect
            </Button>
          )}
        </div>
      </div>

      {confirmingDisconnect && status.connected && (
        <form onSubmit={handleDisconnect} className="mt-5 pt-4 border-t space-y-4">
          <p className="text-sm text-gray-600">
            {!status.hasPassword
              ? 'You signed up with Google and have not set a local password yet. Set a password below so you can still sign in after disconnecting.'
              : 'Disconnect your Google account? You will still be able to sign in with your email and password, or reconnect Google later.'}
          </p>

          {!status.hasPassword && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="google-disconnect-password">New Password</Label>
                <Input
                  id="google-disconnect-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  minLength={6}
                  required
                />
              </div>
              <div>
                <Label htmlFor="google-disconnect-confirm-password">Confirm Password</Label>
                <Input
                  id="google-disconnect-confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  minLength={6}
                  required
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="destructive" size="sm" disabled={submitting}>
              {submitting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : !status.hasPassword ? (
                'Set Password & Disconnect'
              ) : (
                'Confirm Disconnect'
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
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
    </Card>
  )
}
