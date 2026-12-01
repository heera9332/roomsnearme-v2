'use client'

import { cn } from '@/lib/utils'
import type { AuthAction, AuthRole } from '../types'

interface AuthModeTabsProps {
  action: AuthAction
  onActionChange: (action: 'login' | 'register') => void
}

export function AuthModeTabs({ action, onActionChange }: AuthModeTabsProps) {
  if (action !== 'login' && action !== 'register') return null

  return (
    <div
      className="grid grid-cols-2 rounded-lg bg-muted p-1 text-sm"
      role="tablist"
      aria-label="Authentication mode"
    >
      <button
        type="button"
        role="tab"
        aria-selected={action === 'login'}
        onClick={() => onActionChange('login')}
        className={cn(
          'rounded-md py-2 font-medium transition cursor-pointer',
          action === 'login'
            ? 'bg-background text-primary shadow-xs'
            : 'text-muted-foreground hover:text-foreground',
        )}
      >
        Sign In
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={action === 'register'}
        onClick={() => onActionChange('register')}
        className={cn(
          'rounded-md py-2 font-medium transition cursor-pointer',
          action === 'register'
            ? 'bg-background text-primary shadow-xs'
            : 'text-muted-foreground hover:text-foreground',
        )}
      >
        Create Account
      </button>
    </div>
  )
}

interface RoleSelectorProps {
  role: AuthRole
  onRoleChange: (role: AuthRole) => void
}

export function RoleSelector({ role, onRoleChange }: RoleSelectorProps) {
  return (
    <div
      className="grid grid-cols-2 rounded-lg bg-muted p-1 text-xs"
      role="tablist"
      aria-label="Account role"
    >
      <button
        type="button"
        role="tab"
        aria-selected={role === 'customer'}
        onClick={() => onRoleChange('customer')}
        className={cn(
          'rounded-md py-1.5 font-medium transition cursor-pointer',
          role === 'customer'
            ? 'bg-primary text-primary-foreground shadow-xs'
            : 'text-muted-foreground hover:text-foreground',
        )}
      >
        Customer (Renter)
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={role === 'vendor'}
        onClick={() => onRoleChange('vendor')}
        className={cn(
          'rounded-md py-1.5 font-medium transition cursor-pointer',
          role === 'vendor'
            ? 'bg-primary text-primary-foreground shadow-xs'
            : 'text-muted-foreground hover:text-foreground',
        )}
      >
        Vendor (Owner)
      </button>
    </div>
  )
}
