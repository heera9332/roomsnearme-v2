import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { axios } from '@/lib/axios'
import type { User } from '@/payload-types'
import { useAppStore } from './app-store'

export type UserRole = 'admin' | 'vendor' | 'customer'

export const AUTH_SYNC_CHANNEL = 'rooms-auth-sync'
export const AUTH_SYNC_STORAGE_KEY = 'rooms-auth-sync-ts'

export function resolvePrimaryRole(user?: User | null): UserRole {
  const roles = Array.isArray(user?.roles)
    ? user.roles.map((r) => String(r).toLowerCase())
    : []
  if (roles.includes('admin')) return 'admin'
  if (roles.includes('vendor')) return 'vendor'
  return 'customer'
}

function broadcastAuthChange(type: 'sync' | 'logout', userId?: string | null) {
  if (typeof window === 'undefined') return
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(AUTH_SYNC_CHANNEL)
      channel.postMessage({ type, userId: userId ?? null, ts: Date.now() })
      channel.close()
    }
  } catch {
    // Ignore BroadcastChannel errors
  }
  try {
    localStorage.setItem(AUTH_SYNC_STORAGE_KEY, String(Date.now()))
  } catch {
    // Ignore storage errors
  }
}

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  hasCheckedAuth: boolean

  // Actions
  fetchMe: (options?: { silent?: boolean }) => Promise<User | null>
  login: (params: { identifier: string; password: string }) => Promise<{
    user: User
    primaryRole: UserRole
  }>
  register: (params: {
    email: string
    password: string
    username: string
    name: string
    role?: UserRole
  }) => Promise<{ user: User; primaryRole: UserRole }>
  logout: () => Promise<void>
  clearAuth: () => void
  updateProfile: (data: Partial<User>) => Promise<User>
  setUser: (user: User | null) => void

  // Role Helpers
  hasRole: (role: UserRole) => boolean
  isAdmin: () => boolean
  isVendor: () => boolean
  isCustomer: () => boolean
}

let authEpoch = 0
let fetchMeInFlight: Promise<User | null> | null = null

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      hasCheckedAuth: false,

      setUser: (user) => {
        set({
          user,
          isAuthenticated: Boolean(user),
          hasCheckedAuth: true,
        })
      },

      clearAuth: () => {
        authEpoch += 1
        fetchMeInFlight = null
        useAppStore.getState().clearRooms()
        set({
          user: null,
          isAuthenticated: false,
          isLoading: false,
          hasCheckedAuth: true,
        })
        broadcastAuthChange('logout', null)
      },

      fetchMe: async (options) => {
        if (fetchMeInFlight) return fetchMeInFlight
        const epoch = authEpoch
        const silent = options?.silent ?? get().hasCheckedAuth
        if (!silent) {
          set({ isLoading: true })
        }
        fetchMeInFlight = (async () => {
          try {
            // Rely strictly on the HTTP-only Payload session cookie so frontend and /admin stay in sync
            const res = await axios.get('/api/users/me', {
              headers: { 'Cache-Control': 'no-cache' },
            })
            const nextUser: User | null = res.data?.user || null

            if (epoch !== authEpoch) return get().user

            const prevUser = get().user
            if (!nextUser || (prevUser?.id && nextUser.id !== prevUser.id)) {
              useAppStore.getState().clearRooms()
            }

            set({
              user: nextUser,
              isAuthenticated: Boolean(nextUser),
              isLoading: false,
              hasCheckedAuth: true,
            })
            return nextUser
          } catch {
            if (epoch !== authEpoch) return get().user
            useAppStore.getState().clearRooms()
            set({
              user: null,
              isAuthenticated: false,
              isLoading: false,
              hasCheckedAuth: true,
            })
            return null
          } finally {
            fetchMeInFlight = null
          }
        })()
        return fetchMeInFlight
      },

      login: async ({ identifier, password }) => {
        authEpoch += 1
        fetchMeInFlight = null
        set({ isLoading: true })
        try {
          // Payload login supports email or username via loginWithUsername
          const isEmail = identifier.includes('@')
          const body = isEmail
            ? { email: identifier.trim(), password }
            : { username: identifier.trim(), password }

          const res = await axios.post('/api/users/login', body)
          const user: User = res.data?.user || res.data?.doc
          const prevUser = get().user

          if (prevUser?.id && user?.id && prevUser.id !== user.id) {
            useAppStore.getState().clearRooms()
          }

          authEpoch += 1
          set({
            user,
            isAuthenticated: true,
            isLoading: false,
            hasCheckedAuth: true,
          })
          broadcastAuthChange('sync', user?.id)

          const primaryRole = resolvePrimaryRole(user)
          return { user, primaryRole }
        } catch (error: any) {
          set({ isLoading: false })
          const message =
            error?.response?.data?.errors?.[0]?.message ||
            error?.response?.data?.message ||
            'Login failed. Please verify your credentials.'
          throw new Error(message)
        }
      },

      register: async ({ email, password, username, name, role = 'customer' }) => {
        authEpoch += 1
        fetchMeInFlight = null
        set({ isLoading: true })
        try {
          // 1. Create user in Payload
          const res = await axios.post('/api/users', {
            email: email.trim().toLowerCase(),
            password,
            username: username.trim(),
            name: name.trim(),
            roles: [role],
          })

          const createdUser: User = res.data?.doc || res.data?.user

          // 2. Automatically log them in (sets HTTP-only payload-token cookie)
          const loginRes = await axios.post('/api/users/login', {
            email: email.trim().toLowerCase(),
            password,
          })

          const loggedInUser: User = loginRes.data?.user || createdUser

          authEpoch += 1
          useAppStore.getState().clearRooms()
          set({
            user: loggedInUser,
            isAuthenticated: true,
            isLoading: false,
            hasCheckedAuth: true,
          })
          broadcastAuthChange('sync', loggedInUser?.id)

          const primaryRole: UserRole = role
          return { user: loggedInUser, primaryRole }
        } catch (error: any) {
          set({ isLoading: false })
          const message =
            error?.response?.data?.errors?.[0]?.message ||
            error?.response?.data?.message ||
            'Registration failed. Please check your information.'
          throw new Error(message)
        }
      },

      logout: async () => {
        authEpoch += 1
        fetchMeInFlight = null
        set({ isLoading: true })
        try {
          await axios.post('/api/users/logout')
        } catch {
          // ignore error on logout
        } finally {
          authEpoch += 1
          useAppStore.getState().clearRooms()
          set({
            user: null,
            isAuthenticated: false,
            isLoading: false,
            hasCheckedAuth: true,
          })
          broadcastAuthChange('logout', null)
        }
      },

      updateProfile: async (data) => {
        const currentUser = get().user
        if (!currentUser?.id) throw new Error('Not authenticated')

        set({ isLoading: true })
        try {
          const res = await axios.patch(`/api/users/${currentUser.id}`, data)
          const updatedUser: User = res.data?.doc || res.data?.user || res.data
          set({
            user: updatedUser,
            isLoading: false,
          })
          broadcastAuthChange('sync', updatedUser?.id)
          return updatedUser
        } catch (error: any) {
          set({ isLoading: false })
          const message =
            error?.response?.data?.errors?.[0]?.message ||
            error?.response?.data?.message ||
            'Failed to update profile'
          throw new Error(message)
        }
      },

      hasRole: (role) => {
        const roles = (get().user?.roles as string[]) || []
        return roles.some((r) => String(r).toLowerCase() === role.toLowerCase())
      },

      isAdmin: () => get().hasRole('admin'),

      isVendor: () => get().hasRole('vendor'),

      isCustomer: () => {
        const roles = (get().user?.roles as string[]) || []
        return get().hasRole('customer') || roles.length === 0
      },
    }),
    {
      name: 'rooms-auth-storage',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
)
