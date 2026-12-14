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
import { registerSchema, type RegisterValues } from '../schemas'
import type { AuthRole } from '../types'
import { buildAuthHref } from '../utils'
import { RoleSelector } from './auth-tabs'
import { GoogleAuthButton } from './google-auth-button'

interface RegisterFormProps {
  role: AuthRole
  onRoleChange: (role: AuthRole) => void
  onSubmit: (values: RegisterValues) => Promise<void>
  loading: boolean
  redirectTo?: string
  googleEnabled?: boolean
}

export function RegisterForm({
  role,
  onRoleChange,
  onSubmit,
  loading,
  redirectTo,
  googleEnabled = false,
}: RegisterFormProps) {
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', username: '', password: '' },
  })

  const isVendor = role === 'vendor'

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <span className="text-xs font-medium text-muted-foreground">Account Type</span>
        <RoleSelector role={role} onRoleChange={onRoleChange} />
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{isVendor ? 'Full Name / Business Name' : 'Full Name'}</FormLabel>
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
                  <Input
                    type="email"
                    placeholder={isVendor ? 'vendor@example.com' : 'customer@example.com'}
                    {...field}
                  />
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
                  <Input
                    placeholder={isVendor ? 'vendor_username or 98xxxxxxxx' : 'username or 98xxxxxxxx'}
                    {...field}
                  />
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

          <Button type="submit" disabled={loading} className="w-full font-medium cursor-pointer">
            {loading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : isVendor ? (
              'Create Vendor Account'
            ) : (
              'Create Customer Account'
            )}
          </Button>
        </form>
      </Form>

      {googleEnabled && (
        <div className="space-y-4">
          <div className="relative flex items-center">
            <Separator className="flex-1" />
            <span className="px-3 text-xs uppercase text-muted-foreground">or</span>
            <Separator className="flex-1" />
          </div>
          <GoogleAuthButton
            mode="register"
            role={role}
            redirectTo={redirectTo}
            disabled={loading}
          />
        </div>
      )}

      <Separator className="my-2" />

      <p className="text-sm text-muted-foreground text-center">
        Already have an account?{' '}
        <Link
          href={buildAuthHref({ action: 'login', redirectTo })}
          className="text-primary font-medium hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  )
}
