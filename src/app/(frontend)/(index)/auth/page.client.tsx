'use client'

import * as React from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'

// shadcn/ui
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Separator } from '@/components/ui/separator'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { cn } from '@/lib/utils'
import { SmallSwitches } from '@/components/SmallSwitches'
import { useAuthStore, UserRole } from '@/store/auth-store'
import { axios } from '@/lib/axios'

// Theme tokens
const colors = {
  blue: '#003580',
  lightBlue: '#009fe3',
  yellow: '#feba02',
  grayText: '#666666',
  bg: '#f2f6fa',
}

type Action = 'login' | 'register' | 'forgot-password' | 'reset-password' | 'logout'
type Role = 'vendor' | 'customer'

// Schemas
const loginSchema = z.object({
  identifier: z.string().min(3, 'Enter email or username/mobile'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

const baseRegister = {
  name: z.string().min(2, 'Full name is required'),
  email: z.string().email('Valid email required'),
  username: z.string().min(3, 'Username or mobile is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
}

const vendorRegisterSchema = z.object({
  ...baseRegister,
})

const customRegisterSchema = z.object({
  ...baseRegister,
})

const forgotSchema = z.object({
  email: z.string().email('Valid email required'),
})

const resetSchema = z
  .object({
    token: z.string().min(10, 'Invalid reset token'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(6, 'Password must be at least 6 characters'),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

export default function AuthPage({
  initialAction = 'login',
  initialRole = 'customer',
  initialRedirectTo = '',
  initialToken = '',
}: {
  initialAction?: Action
  initialRole?: Role
  initialRedirectTo?: string
  initialToken?: string
}) {
  const sp = useSearchParams()
  const router = useRouter()

  const { login, register, logout, fetchMe } = useAuthStore()

  const action = (sp.get('action') as Action) || initialAction
  const role = (sp.get('role') as Role) || initialRole
  const redirectTo = sp.get('redirect_to') || initialRedirectTo
  const token = sp.get('token') || initialToken

  const [loading, setLoading] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null)

  // Redirect based on role
  const handleRoleRedirect = (primaryRole: UserRole, customRedirect?: string) => {
    if (customRedirect && customRedirect !== '/auth') {
      router.push(customRedirect)
      return
    }
    if (primaryRole === 'admin') {
      router.push('/admin')
    } else if (primaryRole === 'vendor') {
      router.push('/dashboard')
    } else {
      router.push('/my-account')
    }
  }

  // Handlers
  async function apiLogin(values: z.infer<typeof loginSchema>) {
    setErrorMsg(null)
    setSuccessMsg(null)
    setLoading(true)
    try {
      const { primaryRole } = await login(values)
      setSuccessMsg('Logged in successfully!')
      handleRoleRedirect(primaryRole, redirectTo)
    } catch (err: any) {
      setErrorMsg(err.message || 'Login failed. Please check credentials.')
    } finally {
      setLoading(false)
    }
  }

  async function apiRegisterVendor(values: z.infer<typeof vendorRegisterSchema>) {
    setErrorMsg(null)
    setSuccessMsg(null)
    setLoading(true)
    try {
      const { primaryRole } = await register({
        ...values,
        role: 'vendor',
      })
      setSuccessMsg('Vendor account created!')
      handleRoleRedirect(primaryRole, redirectTo || '/dashboard')
    } catch (err: any) {
      setErrorMsg(err.message || 'Vendor registration failed.')
    } finally {
      setLoading(false)
    }
  }

  async function apiRegisterCustom(values: z.infer<typeof customRegisterSchema>) {
    setErrorMsg(null)
    setSuccessMsg(null)
    setLoading(true)
    try {
      const { primaryRole } = await register({
        ...values,
        role: 'customer',
      })
      setSuccessMsg('Customer account created!')
      handleRoleRedirect(primaryRole, redirectTo || '/my-account')
    } catch (err: any) {
      setErrorMsg(err.message || 'Registration failed.')
    } finally {
      setLoading(false)
    }
  }

  async function apiForgot(values: z.infer<typeof forgotSchema>) {
    setErrorMsg(null)
    setSuccessMsg(null)
    setLoading(true)
    try {
      await axios.post('/api/users/forgot-password', { email: values.email })
      setSuccessMsg('If an account exists with that email, a password reset link has been sent.')
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Failed to send reset link.')
    } finally {
      setLoading(false)
    }
  }

  async function apiReset(values: z.infer<typeof resetSchema>) {
    setErrorMsg(null)
    setSuccessMsg(null)
    setLoading(true)
    try {
      await axios.post('/api/users/reset-password', {
        token: values.token,
        password: values.password,
      })
      setSuccessMsg('Password has been reset! You can now log in.')
      setTimeout(() => router.replace('/auth?action=login'), 1500)
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Password reset failed. Invalid or expired token.')
    } finally {
      setLoading(false)
    }
  }

  async function apiLogout() {
    setLoading(true)
    try {
      await logout()
      router.replace('/auth?action=login')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="grid md:grid-cols-2 gap-6 mt-4">
          <div className="space-y-4">
            <h1 className="text-2xl font-semibold" style={{ color: colors.blue }}>
              {titleFor(action, role)}
            </h1>
            <p className="text-sm" style={{ color: colors.grayText }}>
              {subtitleFor(action, role)}
            </p>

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

            <AuthCard
              action={action}
              role={role}
              loading={loading}
              token={token}
              onLogin={apiLogin}
              onRegisterVendor={apiRegisterVendor}
              onRegisterCustom={apiRegisterCustom}
              onForgot={apiForgot}
              onReset={apiReset}
              onLogout={apiLogout}
            />

            <SmallSwitches action={action} role={role} />
          </div>

          <Aside />
        </div>
      </main>
    </div>
  )
}

function titleFor(action: Action, role: Role) {
  switch (action) {
    case 'login':
      return 'Sign in to your account'
    case 'register':
      return role === 'vendor' ? 'Create a vendor account' : 'Create a customer account'
    case 'forgot-password':
      return 'Forgot your password?'
    case 'reset-password':
      return 'Set a new password'
    case 'logout':
      return 'Sign out'
  }
}

function subtitleFor(action: Action, role: Role) {
  switch (action) {
    case 'login':
      return 'Access bookings, saved rooms, and your account portal.'
    case 'register':
      return role === 'vendor'
        ? 'List properties and manage bookings from your Vendor Dashboard.'
        : 'Explore rooms, book securely, and manage your account.'
    case 'forgot-password':
      return 'Enter your email to receive a password reset link.'
    case 'reset-password':
      return 'Enter your new password to complete the reset.'
    case 'logout':
      return 'You can sign out of your account below.'
  }
}

type AuthCardProps = {
  action: Action
  role: Role
  loading: boolean
  token?: string
  onLogin: (v: z.infer<typeof loginSchema>) => Promise<void>
  onRegisterVendor: (v: z.infer<typeof vendorRegisterSchema>) => Promise<void>
  onRegisterCustom: (v: z.infer<typeof customRegisterSchema>) => Promise<void>
  onForgot: (v: z.infer<typeof forgotSchema>) => Promise<void>
  onReset: (v: z.infer<typeof resetSchema>) => Promise<void>
  onLogout: () => Promise<void>
}

function Card({ children, className }: React.PropsWithChildren<{ className?: string }>) {
  return (
    <div className={cn('rounded-lg border bg-white shadow-sm', className)}>
      <div className="p-5">{children}</div>
    </div>
  )
}

function AuthCard({
  action,
  role,
  loading,
  token,
  onLogin,
  onRegisterVendor,
  onRegisterCustom,
  onForgot,
  onReset,
  onLogout,
}: AuthCardProps) {
  switch (action) {
    case 'login':
      return <LoginForm onSubmit={onLogin} loading={loading} />
    case 'register':
      return role === 'vendor' ? (
        <VendorRegisterForm onSubmit={onRegisterVendor} loading={loading} />
      ) : (
        <CustomRegisterForm onSubmit={onRegisterCustom} loading={loading} />
      )
    case 'forgot-password':
      return <ForgotForm onSubmit={onForgot} loading={loading} />
    case 'reset-password':
      return <ResetForm onSubmit={onReset} initialToken={token} loading={loading} />
    case 'logout':
      return <LogoutCard onSubmit={onLogout} loading={loading} />
  }
}

function LoginForm({
  onSubmit,
  loading,
}: {
  onSubmit: (v: z.infer<typeof loginSchema>) => Promise<void>
  loading: boolean
}) {
  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '' },
  })

  return (
    <Card>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="identifier"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email or Username / Mobile</FormLabel>
                <FormControl>
                  <Input placeholder="name@example.com or mobile" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Password</FormLabel>
                <FormControl>
                  <Input type="password" placeholder="••••••••" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="flex items-center justify-between">
            <a className="text-sm underline text-blue-700" href="/auth?action=forgot-password">
              Forgot password?
            </a>
          </div>
          <Button
            type="submit"
            disabled={loading}
            className="w-full font-medium cursor-pointer"
            style={{ background: colors.yellow, color: '#111' }}
          >
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Sign in'}
          </Button>
        </form>
      </Form>
      <Separator className="my-4" />
      <p className="text-sm text-muted-foreground">
        New here?{' '}
        <a className="underline text-blue-700 font-medium" href="/auth?action=register&role=customer">
          Create customer account
        </a>{' '}
        or{' '}
        <a className="underline text-blue-700 font-medium" href="/auth?action=register&role=vendor">
          become a vendor
        </a>
        .
      </p>
    </Card>
  )
}

function VendorRegisterForm({
  onSubmit,
  loading,
}: {
  onSubmit: (v: z.infer<typeof vendorRegisterSchema>) => Promise<void>
  loading: boolean
}) {
  const form = useForm<z.infer<typeof vendorRegisterSchema>>({
    resolver: zodResolver(vendorRegisterSchema),
    defaultValues: { name: '', email: '', username: '', password: '' },
  })

  return (
    <Card>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Full Name / Business Name</FormLabel>
                <FormControl>
                  <Input placeholder="John Doe" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email Address</FormLabel>
                <FormControl>
                  <Input type="email" placeholder="vendor@example.com" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="username"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Username / Mobile Number</FormLabel>
                <FormControl>
                  <Input placeholder="vendor_username or 98xxxxxxxx" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Password</FormLabel>
                <FormControl>
                  <Input type="password" placeholder="••••••••" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button
            type="submit"
            disabled={loading}
            className="w-full font-medium cursor-pointer"
            style={{ background: colors.yellow, color: '#111' }}
          >
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Create Vendor Account'}
          </Button>
        </form>
      </Form>
      <p className="text-sm mt-3 text-muted-foreground">
        Prefer a customer account?{' '}
        <a className="underline text-blue-700" href="/auth?action=register&role=customer">
          Register as customer
        </a>
      </p>
    </Card>
  )
}

function CustomRegisterForm({
  onSubmit,
  loading,
}: {
  onSubmit: (v: z.infer<typeof customRegisterSchema>) => Promise<void>
  loading: boolean
}) {
  const form = useForm<z.infer<typeof customRegisterSchema>>({
    resolver: zodResolver(customRegisterSchema),
    defaultValues: { name: '', email: '', username: '', password: '' },
  })

  return (
    <Card>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Full Name</FormLabel>
                <FormControl>
                  <Input placeholder="John Doe" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email Address</FormLabel>
                <FormControl>
                  <Input type="email" placeholder="customer@example.com" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="username"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Username / Mobile Number</FormLabel>
                <FormControl>
                  <Input placeholder="username or 98xxxxxxxx" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Password</FormLabel>
                <FormControl>
                  <Input type="password" placeholder="••••••••" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button
            type="submit"
            disabled={loading}
            className="w-full font-medium cursor-pointer"
            style={{ background: colors.yellow, color: '#111' }}
          >
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Create Customer Account'}
          </Button>
        </form>
      </Form>
      <p className="text-sm mt-3 text-muted-foreground">
        Want to list properties?{' '}
        <a className="underline text-blue-700" href="/auth?action=register&role=vendor">
          Become a vendor
        </a>
      </p>
    </Card>
  )
}

function ForgotForm({
  onSubmit,
  loading,
}: {
  onSubmit: (v: z.infer<typeof forgotSchema>) => Promise<void>
  loading: boolean
}) {
  const form = useForm<z.infer<typeof forgotSchema>>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
  })
  return (
    <Card>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email Address</FormLabel>
                <FormControl>
                  <Input type="email" placeholder="name@example.com" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button
            type="submit"
            disabled={loading}
            className="w-full font-medium cursor-pointer"
            style={{ background: colors.yellow, color: '#111' }}
          >
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Send Reset Link'}
          </Button>
        </form>
      </Form>
    </Card>
  )
}

function ResetForm({
  onSubmit,
  initialToken = '',
  loading,
}: {
  onSubmit: (v: z.infer<typeof resetSchema>) => Promise<void>
  initialToken?: string
  loading: boolean
}) {
  const form = useForm<z.infer<typeof resetSchema>>({
    resolver: zodResolver(resetSchema),
    defaultValues: { token: initialToken, password: '', confirmPassword: '' },
  })
  return (
    <Card>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
          <FormField
            control={form.control}
            name="token"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Reset Token</FormLabel>
                <FormControl>
                  <Input placeholder="Paste your reset token" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>New Password</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="••••••••" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirm Password</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="••••••••" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <Button
            type="submit"
            disabled={loading}
            className="w-full font-medium cursor-pointer"
            style={{ background: colors.yellow, color: '#111' }}
          >
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Reset Password'}
          </Button>
        </form>
      </Form>
    </Card>
  )
}

function LogoutCard({ onSubmit, loading }: { onSubmit: () => Promise<void>; loading: boolean }) {
  return (
    <Card>
      <div className="space-y-4">
        <p className="text-gray-700">Are you sure you want to sign out of your account?</p>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={() => history.back()}>
            Cancel
          </Button>
          <Button
            onClick={onSubmit}
            disabled={loading}
            style={{ background: colors.yellow, color: '#111' }}
          >
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Sign out'}
          </Button>
        </div>
      </div>
    </Card>
  )
}

function Aside() {
  return (
    <div className="space-y-4">
      <Card>
        <h3 className="text-lg font-semibold mb-1" style={{ color: colors.blue }}>
          Role-Based Portals
        </h3>
        <ul className="space-y-2 text-sm" style={{ color: colors.grayText }}>
          <li>
            <strong>👑 Admin:</strong> Access the Payload CMS control panel (<code className="bg-gray-100 px-1 py-0.5 rounded">/admin</code>) to manage everything.
          </li>
          <li>
            <strong>🏢 Vendor:</strong> Manage your rooms, track bookings, and update payout details in your Vendor Dashboard (<code className="bg-gray-100 px-1 py-0.5 rounded">/dashboard</code>).
          </li>
          <li>
            <strong>👤 Customer:</strong> Manage bookings, saved rooms, and addresses in your WooCommerce-style portal (<code className="bg-gray-100 px-1 py-0.5 rounded">/my-account</code>).
          </li>
        </ul>
      </Card>
      <Card>
        <h3 className="text-lg font-semibold mb-1" style={{ color: colors.blue }}>
          Private Room Data
        </h3>
        <p className="text-sm" style={{ color: colors.grayText }}>
          Full room listings, pricing details, amenities, and owner contact information are protected and only accessible to signed-in users.
        </p>
      </Card>
    </div>
  )
}
