import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { parseAuthRole } from '@/features/auth/types'
import {
  buildAuthErrorRedirectUrl,
  generateCodeChallenge,
  generateCodeVerifier,
  generateOAuthState,
  getAppBaseUrl,
  GOOGLE_OAUTH_STATE_COOKIE,
  isGoogleAuthConfigured,
  parseGoogleOAuthAction,
  sanitizeRedirectTo,
  signOAuthStateCookie,
} from '@/lib/google-auth'

export async function GET(request: NextRequest) {
  const baseUrl = getAppBaseUrl(request)
  const sp = request.nextUrl.searchParams

  const rawAction = parseGoogleOAuthAction(sp.get('action'))
  const action =
    rawAction === 'register' ? 'register' : rawAction === 'connect' ? 'connect' : 'login'
  const role = action === 'register' ? parseAuthRole(sp.get('role')) : 'customer'
  const redirectTo = sanitizeRedirectTo(sp.get('redirect_to'))

  if (!isGoogleAuthConfigured()) {
    return NextResponse.redirect(
      buildAuthErrorRedirectUrl({
        baseUrl,
        action,
        role,
        redirectTo,
        message: 'Google Sign-In is not configured on this server.',
      }),
    )
  }

  let connectUserId: string | undefined
  if (action === 'connect') {
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: request.headers })
    if (!user?.id) {
      const loginUrl = new URL('/auth', baseUrl)
      loginUrl.searchParams.set('action', 'login')
      if (redirectTo) {
        loginUrl.searchParams.set('redirect_to', redirectTo)
      }
      loginUrl.searchParams.set(
        'google_error',
        'Please sign in before connecting a Google account.',
      )
      return NextResponse.redirect(loginUrl)
    }
    connectUserId = String(user.id)
  }

  const state = generateOAuthState()
  const codeVerifier = generateCodeVerifier()
  const codeChallenge = generateCodeChallenge(codeVerifier)
  const redirectUri = `${baseUrl}/api/auth/google/callback`

  const signedState = signOAuthStateCookie({
    state,
    codeVerifier,
    action,
    role,
    redirectTo,
    ...(connectUserId ? { connectUserId } : {}),
  })

  const googleAuthUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  googleAuthUrl.searchParams.set('client_id', process.env.GOOGLE_CLIENT_ID!.trim())
  googleAuthUrl.searchParams.set('redirect_uri', redirectUri)
  googleAuthUrl.searchParams.set('response_type', 'code')
  googleAuthUrl.searchParams.set('scope', 'openid email profile')
  googleAuthUrl.searchParams.set('state', state)
  googleAuthUrl.searchParams.set('code_challenge', codeChallenge)
  googleAuthUrl.searchParams.set('code_challenge_method', 'S256')
  googleAuthUrl.searchParams.set('prompt', 'select_account')

  const response = NextResponse.redirect(googleAuthUrl)
  response.cookies.set(GOOGLE_OAUTH_STATE_COOKIE, signedState, {
    httpOnly: true,
    sameSite: 'lax',
    secure: baseUrl.startsWith('https://'),
    path: '/',
    maxAge: 600,
  })

  return response
}
