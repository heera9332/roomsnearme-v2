import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import {
  disconnectGoogleAccountFromUser,
  DisconnectPasswordRequiredError,
} from '@/lib/google-auth'
import type { User } from '@/payload-types'

export async function POST(request: NextRequest) {
  try {
    const payload = await getPayload({ config })
    const { user: actingUser } = await payload.auth({ headers: request.headers })

    if (!actingUser?.id) {
      return NextResponse.json(
        { error: 'Authentication required.' },
        { status: 401 },
      )
    }

    let body: { userId?: string; newPassword?: string } = {}
    try {
      body = (await request.json()) as { userId?: string; newPassword?: string }
    } catch {
      body = {}
    }

    const targetUserId = body.userId ? String(body.userId) : String(actingUser.id)

    const updatedUser = await disconnectGoogleAccountFromUser({
      payload,
      targetUserId,
      actingUser: actingUser as User,
      newPassword: typeof body.newPassword === 'string' ? body.newPassword : undefined,
    })

    return NextResponse.json({
      success: true,
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        name: updatedUser.name,
        googleId: updatedUser.googleId ?? null,
        googleEmail: updatedUser.googleEmail ?? null,
        authProvider: updatedUser.authProvider ?? 'local',
        hasPassword: updatedUser.hasPassword ?? true,
      },
    })
  } catch (error) {
    if (error instanceof DisconnectPasswordRequiredError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 400 },
      )
    }

    const message =
      error instanceof Error && error.message
        ? error.message
        : 'Failed to disconnect Google account.'

    const status = message.includes('permission')
      ? 403
      : message.includes('not found')
      ? 404
      : 400

    return NextResponse.json({ error: message }, { status })
  }
}
