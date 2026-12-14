'use client'

import * as React from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Card, CardContent } from '@/components/ui/card'
import { useAuthStore } from '@/store/auth-store'
import { axios } from '@/lib/axios'
import {
  getAuthCopy,
  parseAuthAction,
  parseAuthRole,
  type AuthAction,
  type AuthRole,
} from '../types'
import type {
  ForgotPasswordValues,
  LoginValues,
  RegisterValues,
  ResetPasswordValues,
} from '../schemas'
import { getErrorMessage, getPostAuthRoute } from '../utils'
import { AuthModeTabs } from './auth-tabs'
import { LoginForm } from './login-form'
import { RegisterForm } from './register-form'
import { ForgotPasswordForm } from './forgot-password-form'
import { ResetPasswordForm } from './reset-password-form'
import { LogoutCard } from './logout-card'
import { AuthAside } from './auth-aside'

interface AuthViewProps {
  initialAction?: AuthAction
  initialRole?: AuthRole
  initialRedirectTo?: string
  initialToken?: string
  googleEnabled?: boolean
}

export function AuthView({
  initialAction = 'login',
  initialRole = 'customer',
  initialRedirectTo = '',
  initialToken = '',
  googleEnabled = false,
}: AuthViewProps) {
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const router = useRouter()
  const { login, register, logout } = useAuthStore()

  const action = searchParams.get('action')
    ? parseAuthAction(searchParams.get('action'))
    : initialAction
  const role = searchParams.get('role')
    ? parseAuthRole(searchParams.get('role'))
    : initialRole
  const redirectTo = searchParams.get('redirect_to') ?? initialRedirectTo
  const token = searchParams.get('token') ?? initialToken
  const googleError = searchParams.get('google_error')

  const [loading, setLoading] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(googleError)
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (googleError) {
      setErrorMsg(googleError)
    }
  }, [googleError])

  const { title, subtitle } = getAuthCopy(action, role)

  const updateParams = (next: Partial<{ action: AuthAction; role: AuthRole }>) => {
    setErrorMsg(null)
    setSuccessMsg(null)
    const params = new URLSearchParams(searchParams.toString())
    params.delete('google_error')
    if (next.action) params.set('action', next.action)
    if (next.role) params.set('role', next.role)
    if (next.action === 'login') params.delete('role')
    router.replace(`${pathname}?${params.toString()}`)
  }

  async function runAuthTask(task: () => Promise<void>, fallbackError: string) {
    setErrorMsg(null)
    setSuccessMsg(null)
    setLoading(true)
    try {
      await task()
    } catch (error) {
      setErrorMsg(getErrorMessage(error, fallbackError))
    } finally {
      setLoading(false)
    }
  }

  const handleLogin = (values: LoginValues) =>
    runAuthTask(async () => {
      const { primaryRole } = await login(values)
      setSuccessMsg('Logged in successfully!')
      router.push(getPostAuthRoute(primaryRole, redirectTo))
    }, 'Login failed. Please check credentials.')

  const handleRegister = (values: RegisterValues) =>
    runAuthTask(async () => {
      const { primaryRole } = await register({ ...values, role })
      setSuccessMsg(
        role === 'vendor' ? 'Vendor account created!' : 'Customer account created!',
      )
      router.push(getPostAuthRoute(primaryRole, redirectTo))
    }, 'Registration failed.')

  const handleForgot = (values: ForgotPasswordValues) =>
    runAuthTask(async () => {
      await axios.post('/api/users/forgot-password', { email: values.email })
      setSuccessMsg('If an account exists with that email, a password reset link has been sent.')
    }, 'Failed to send reset link.')

  const handleReset = (values: ResetPasswordValues) =>
    runAuthTask(async () => {
      await axios.post('/api/users/reset-password', {
        token: values.token,
        password: values.password,
      })
      setSuccessMsg('Password has been reset! You can now log in.')
      setTimeout(() => router.replace('/auth?action=login'), 1500)
    }, 'Password reset failed. Invalid or expired token.')

  const handleLogout = () =>
    runAuthTask(async () => {
      await logout()
      router.replace('/auth?action=login')
    }, 'Failed to sign out.')

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 md:py-12">
      <div className="grid md:grid-cols-2 gap-8 items-start">
        <div className="space-y-5">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-primary mb-1">{title}</h1>
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          </div>

          {errorMsg && (
            <Alert variant="destructive">
              <AlertTitle>Authentication Error</AlertTitle>
              <AlertDescription>{errorMsg}</AlertDescription>
            </Alert>
          )}

          {successMsg && (
            <Alert>
              <AlertTitle>Success</AlertTitle>
              <AlertDescription>{successMsg}</AlertDescription>
            </Alert>
          )}

          <Card>
            <CardContent className="space-y-5">
              <AuthModeTabs
                action={action}
                onActionChange={(nextAction) => updateParams({ action: nextAction })}
              />

              {action === 'login' && (
                <LoginForm
                  onSubmit={handleLogin}
                  loading={loading}
                  redirectTo={redirectTo}
                  googleEnabled={googleEnabled}
                />
              )}

              {action === 'register' && (
                <RegisterForm
                  role={role}
                  onRoleChange={(nextRole) => updateParams({ role: nextRole })}
                  onSubmit={handleRegister}
                  loading={loading}
                  redirectTo={redirectTo}
                  googleEnabled={googleEnabled}
                />
              )}

              {action === 'forgot-password' && (
                <ForgotPasswordForm
                  onSubmit={handleForgot}
                  loading={loading}
                  redirectTo={redirectTo}
                />
              )}

              {action === 'reset-password' && (
                <ResetPasswordForm
                  onSubmit={handleReset}
                  initialToken={token}
                  loading={loading}
                  redirectTo={redirectTo}
                />
              )}

              {action === 'logout' && <LogoutCard onSubmit={handleLogout} loading={loading} />}
            </CardContent>
          </Card>
        </div>

        <AuthAside />
      </div>
    </main>
  )
}
