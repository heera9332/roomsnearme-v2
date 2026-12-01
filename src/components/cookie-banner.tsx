'use client'

import * as React from 'react'
import Link from 'next/link'
import { Cookie, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

const CONSENT_STORAGE_KEY = 'rooms-cookie-consent'
type ConsentChoice = 'accepted' | 'essential'

export function CookieBanner() {
  const [visible, setVisible] = React.useState(false)

  React.useEffect(() => {
    try {
      const saved = localStorage.getItem(CONSENT_STORAGE_KEY)
      if (!saved) {
        setVisible(true)
      }
    } catch {
      setVisible(true)
    }
  }, [])

  const handleChoice = (choice: ConsentChoice) => {
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, choice)
    } catch {
      // Ignore storage errors (e.g. private browsing)
    }
    setVisible(false)
  }

  if (!visible) return null

  return (
    <aside
      aria-label="Cookie notice"
      role="region"
      className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] sm:max-w-sm animate-in fade-in slide-in-from-bottom-4 duration-300"
    >
      <Card className="py-4 shadow-xl border bg-card/95 backdrop-blur-sm">
        <CardContent className="px-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Cookie className="w-4 h-4" />
              </div>
              <h2 className="text-sm font-semibold text-foreground mb-0">We value your privacy</h2>
            </div>

            <button
              type="button"
              onClick={() => handleChoice('essential')}
              aria-label="Dismiss cookie notice"
              className="text-muted-foreground hover:text-foreground p-1 rounded-md transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-muted-foreground leading-relaxed">
            We use essential cookies to keep your session secure and optional analytics to improve
            your stay search. Read our{' '}
            <Link
              href="/privacy-and-policy#cookies"
              className="text-primary font-medium underline underline-offset-2 hover:text-primary/80"
            >
              Cookie Policy
            </Link>
            .
          </p>

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleChoice('essential')}
              className="text-xs cursor-pointer"
            >
              Essential Only
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => handleChoice('accepted')}
              className="text-xs cursor-pointer"
            >
              Accept All
            </Button>
          </div>
        </CardContent>
      </Card>
    </aside>
  )
}
