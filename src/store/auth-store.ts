import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { axios } from '@/lib/axios'
import type { User } from '@/payload-types'
import { useAppStore } from './app-store'

export type UserRole = 'admin' | 'vendor' | 'customer'

interface AuthState {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  isLoading: boolean
  hasCheckedAuth: boolean

  // Actions
  fetchMe: () => Promise<User | null>
  login: (params: { identifier: string; password: string }) => Promise<{
    user: User
    token?: string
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
      token: null,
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
          token: null,
          isAuthenticated: false,
          isLoading: false,
          hasCheckedAuth: true,
        })
      },

      fetchMe: async () => {
        if (fetchMeInFlight) return fetchMeInFlight
        const epoch = authEpoch
        set({ isLoading: true })
        fetchMeInFlight = (async () => {
          try {
            const hadStoredToken = Boolean(get().token)
            let res = await axios.get('/api/users/me')
            let user = res.data?.user || null
            let token = res.data?.token || null

            if (!user && hadStoredToken) {
              // Clear stale local JWT so cookie-based sessions (e.g. Google OAuth) can resolve
              set({ token: null })
              res = await axios.get('/api/users/me')
              user = res.data?.user || null
              token = res.data?.token || null
            }

            if (epoch !== authEpoch) return get().user
            if (!user) {
              useAppStore.getState().clearRooms()
            }
            set({
              user,
              token,
              isAuthenticated: Boolean(user),
              isLoading: false,
              hasCheckedAuth: true,
            })
            return user
          } catch {
            if (epoch !== authEpoch) return get().user
            useAppStore.getState().clearRooms()
            set({
              user: null,
              token: null,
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
          const token: string = res.data?.token

          set({
            user,
            token,
            isAuthenticated: true,
            isLoading: false,
            hasCheckedAuth: true,
          })

          const roles: string[] = (user?.roles as string[]) || []
          let primaryRole: UserRole = 'customer'
          if (roles.includes('admin')) {
            primaryRole = 'admin'
          } else if (roles.includes('vendor')) {
            primaryRole = 'vendor'
          }

          return { user, token, primaryRole }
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

          // 2. Automatically log them in
          const loginRes = await axios.post('/api/users/login', {
            email: email.trim().toLowerCase(),
            password,
          })

          const loggedInUser: User = loginRes.data?.user || createdUser
          const token: string = loginRes.data?.token

          set({
            user: loggedInUser,
            token,
            isAuthenticated: true,
            isLoading: false,
            hasCheckedAuth: true,
          })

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
          useAppStore.getState().clearRooms()
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
            hasCheckedAuth: true,
          })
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

      isAdmin: () => {
        const roles = (get().user?.roles as string[]) || []
        return roles.includes('admin')
      },

      isVendor: () => {
        const roles = (get().user?.roles as string[]) || []
        return roles.includes('vendor')
      },

      isCustomer: () => {
        const roles = (get().user?.roles as string[]) || []
        return roles.includes('customer') || roles.length === 0
      },
    }),
    {
      name: 'rooms-auth-storage',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
)
