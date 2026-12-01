'use client'

import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface LogoutCardProps {
  onSubmit: () => Promise<void>
  loading: boolean
}

export function LogoutCard({ onSubmit, loading }: LogoutCardProps) {
  const router = useRouter()

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Are you sure you want to sign out of your account?
      </p>
      <div className="flex gap-3">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="button" onClick={onSubmit} disabled={loading} className="cursor-pointer">
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Sign Out'}
        </Button>
      </div>
    </div>
  )
}
