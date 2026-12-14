'use client'

import { useEffect } from 'react'
import {
  AUTH_SYNC_CHANNEL,
  AUTH_SYNC_STORAGE_KEY,
  useAuthStore,
} from '@/store/auth-store'

/**
 * Keeps frontend auth state synchronized with Payload's HTTP-only session cookie
 * across /admin navigation, browser tabs, and window focus/visibility changes.
 */
export function AuthSync() {
  const fetchMe = useAuthStore((s) => s.fetchMe)

  useEffect(() => {
    const syncSession = () => {
      void fetchMe({ silent: true })
    }

    syncSession()

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncSession()
      }
    }

    const handleStorage = (event: StorageEvent) => {
      if (
        event.key === AUTH_SYNC_STORAGE_KEY ||
        event.key === 'rooms-auth-storage'
      ) {
        syncSession()
      }
    }

    window.addEventListener('focus', syncSession)
    window.addEventListener('pageshow', syncSession)
    window.addEventListener('storage', handleStorage)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    let channel: BroadcastChannel | null = null
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(AUTH_SYNC_CHANNEL)
      channel.onmessage = () => {
        syncSession()
      }
    }

    return () => {
      window.removeEventListener('focus', syncSession)
      window.removeEventListener('pageshow', syncSession)
      window.removeEventListener('storage', handleStorage)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      channel?.close()
    }
  }, [fetchMe])

  return null
}
