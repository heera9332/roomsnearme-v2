import type { UserRole } from '@/store/auth-store'
import type { AuthAction, AuthRole } from './types'

const ROLE_DEFAULT_ROUTES: Record<UserRole, string> = {
  admin: '/admin',
  vendor: '/dashboard',
  customer: '/my-account',
}

/**
 * Resolves the post-authentication destination, honoring safe relative `redirect_to`
 * values while falling back to the user's role-specific workspace.
 */
export function getPostAuthRoute(primaryRole: UserRole, redirectTo?: string): string {
  const isAdminTarget = redirectTo === '/admin' || Boolean(redirectTo?.startsWith('/admin/'))
  if (
    redirectTo &&
    redirectTo.startsWith('/') &&
    !redirectTo.startsWith('//') &&
    !redirectTo.startsWith('/auth') &&
    !(primaryRole !== 'admin' && isAdminTarget)
  ) {
    return redirectTo
  }
  return ROLE_DEFAULT_ROUTES[primaryRole] ?? '/my-account'
}

export function buildAuthHref({
  action,
  role,
  redirectTo,
}: {
  action: AuthAction
  role?: AuthRole
  redirectTo?: string
}): string {
  const params = new URLSearchParams()
  params.set('action', action)
  if (role) params.set('role', role)
  if (redirectTo) params.set('redirect_to', redirectTo)
  return `/auth?${params.toString()}`
}

export function getErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null) {
    const err = error as {
      message?: string
      response?: { data?: { message?: string; errors?: Array<{ message?: string }> } }
    }
    return (
      err.response?.data?.errors?.[0]?.message ||
      err.response?.data?.message ||
      err.message ||
      fallback
    )
  }
  return fallback
}
