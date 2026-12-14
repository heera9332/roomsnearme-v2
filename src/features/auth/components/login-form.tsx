'use client'

import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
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
import { loginSchema, type LoginValues } from '../schemas'
import { buildAuthHref } from '../utils'
import { GoogleAuthButton } from './google-auth-button'

interface LoginFormProps {
  onSubmit: (values: LoginValues) => Promise<void>
  loading: boolean
  redirectTo?: string
  googleEnabled?: boolean
}

export function LoginForm({
  onSubmit,
  loading,
  redirectTo,
  googleEnabled = false,
}: LoginFormProps) {
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '' },
  })

  return (
    <div>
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
                <div className="flex items-center justify-between">
                  <FormLabel>Password</FormLabel>
                  <Link
                    href={buildAuthHref({ action: 'forgot-password', redirectTo })}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <FormControl>
                  <Input type="password" placeholder="••••••••" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button type="submit" disabled={loading} className="w-full font-medium cursor-pointer">
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Sign In'}
          </Button>
        </form>
      </Form>

      {googleEnabled && (
        <div className="mt-4 space-y-4">
          <div className="relative flex items-center">
            <Separator className="flex-1" />
            <span className="px-3 text-xs uppercase text-muted-foreground">or</span>
            <Separator className="flex-1" />
          </div>
          <GoogleAuthButton mode="login" redirectTo={redirectTo} disabled={loading} />
        </div>
      )}

      <Separator className="my-4" />

      <p className="text-sm text-muted-foreground text-center">
        New here?{' '}
        <Link
          href={buildAuthHref({ action: 'register', role: 'customer', redirectTo })}
          className="text-primary font-medium hover:underline"
        >
          Create customer account
        </Link>{' '}
        or{' '}
        <Link
          href={buildAuthHref({ action: 'register', role: 'vendor', redirectTo })}
          className="text-primary font-medium hover:underline"
        >
          become a vendor
        </Link>
        .
      </p>
    </div>
  )
}
