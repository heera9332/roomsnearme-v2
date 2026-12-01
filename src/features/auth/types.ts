export type AuthAction = 'login' | 'register' | 'forgot-password' | 'reset-password' | 'logout'
export type AuthRole = 'vendor' | 'customer'

const VALID_ACTIONS = new Set<AuthAction>([
  'login',
  'register',
  'forgot-password',
  'reset-password',
  'logout',
])

export function parseAuthAction(value?: string | null): AuthAction {
  if (value && VALID_ACTIONS.has(value as AuthAction)) {
    return value as AuthAction
  }
  return 'login'
}

export function parseAuthRole(value?: string | null): AuthRole {
  return value === 'vendor' ? 'vendor' : 'customer'
}

export function getAuthCopy(action: AuthAction, role: AuthRole): { title: string; subtitle: string } {
  switch (action) {
    case 'login':
      return {
        title: 'Sign in to your account',
        subtitle: 'Access bookings, saved rooms, and your account portal.',
      }
    case 'register':
      return role === 'vendor'
        ? {
            title: 'Create a vendor account',
            subtitle: 'List properties and manage bookings from your Vendor Dashboard.',
          }
        : {
            title: 'Create a customer account',
            subtitle: 'Explore rooms, book securely, and manage your account.',
          }
    case 'forgot-password':
      return {
        title: 'Forgot your password?',
        subtitle: 'Enter your email to receive a password reset link.',
      }
    case 'reset-password':
      return {
        title: 'Set a new password',
        subtitle: 'Enter your new password to complete the reset.',
      }
    case 'logout':
      return {
        title: 'Sign out',
        subtitle: 'You can sign out of your account below.',
      }
  }
}
