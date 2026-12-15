import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { isGoogleAuthConfigured, userHasKnownPassword } from '@/lib/google-auth'
import type { User } from '@/payload-types'

export async function GET(request: NextRequest) {
  const configured = isGoogleAuthConfigured()

  try {
    const payload = await getPayload({ config })
    const { user: currentUser } = await payload.auth({ headers: request.headers })

    if (!currentUser?.id) {
      return NextResponse.json({
        configured,
        authenticated: false,
        connected: false,
        googleEmail: null,
        googleId: null,
        authProvider: null,
        hasPassword: false,
        isOwnAccount: false,
      })
    }

    const requestedUserId = request.nextUrl.searchParams.get('userId')
    const roles = Array.isArray(currentUser.roles) ? currentUser.roles.map(String) : []
    const isAdminUser = roles.includes('admin')

    let targetUser = currentUser as User
    const isOwnAccount = !requestedUserId || String(requestedUserId) === String(currentUser.id)

    if (!isOwnAccount) {
      if (!isAdminUser) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      }
      targetUser = (await payload.findByID({
        collection: 'users',
        id: requestedUserId,
        depth: 0,
        overrideAccess: true,
      })) as User
    }

    return NextResponse.json({
      configured,
      authenticated: true,
      connected: Boolean(targetUser?.googleId),
      googleId: targetUser?.googleId ?? null,
      googleEmail: targetUser?.googleEmail ?? null,
      authProvider: targetUser?.authProvider ?? 'local',
      hasPassword: userHasKnownPassword(targetUser),
      isOwnAccount,
      userId: targetUser?.id ? String(targetUser.id) : null,
    })
  } catch {
    return NextResponse.json({
      configured,
      authenticated: false,
      connected: false,
      googleEmail: null,
      googleId: null,
      authProvider: null,
      hasPassword: false,
      isOwnAccount: false,
    })
  }
}
