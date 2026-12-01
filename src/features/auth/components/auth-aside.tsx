import { Building2, Lock, Shield, UserCheck } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

const PORTALS = [
  {
    icon: Shield,
    label: 'Admin',
    description: 'Access the Payload CMS control panel (/admin) to manage the platform.',
  },
  {
    icon: Building2,
    label: 'Vendor',
    description: 'Manage your rooms, track bookings, and update payout details (/dashboard).',
  },
  {
    icon: UserCheck,
    label: 'Customer',
    description: 'Manage bookings, saved rooms, and addresses (/my-account).',
  },
] as const

export function AuthAside() {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg text-primary">Role-Based Portals</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3 text-sm text-muted-foreground">
            {PORTALS.map(({ icon: Icon, label, description }) => (
              <li key={label} className="flex items-start gap-2.5">
                <Icon className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <span>
                  <strong className="text-foreground">{label}:</strong> {description}
                </span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg text-primary flex items-center gap-2">
            <Lock className="w-4 h-4" />
            Private Room Data
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Full room listings, pricing details, amenities, and owner contact information are
            protected and only accessible to signed-in users.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
