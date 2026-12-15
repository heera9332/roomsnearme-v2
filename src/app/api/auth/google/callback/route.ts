import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import {
  buildAuthErrorRedirectUrl,
  buildConnectRedirectUrl,
  exchangeCodeForGoogleUser,
  findOrCreateGoogleUser,
  getAppBaseUrl,
  GOOGLE_OAUTH_STATE_COOKIE,
  isGoogleAuthConfigured,
  issuePayloadAuthCookie,
  linkGoogleAccountToUser,
  verifyOAuthStateCookie,
} from '@/lib/google-auth'

export async function GET(request: NextRequest) {
  const baseUrl = getAppBaseUrl(request)
  const sp = request.nextUrl.searchParams
  const oauthError = sp.get('error')
  const code = sp.get('code')
  const returnedState = sp.get('state')

  const stateCookie = request.cookies.get(GOOGLE_OAUTH_STATE_COOKIE)?.value
  const stateData = verifyOAuthStateCookie(stateCookie, returnedState)

  const clearStateCookie = (res: NextResponse) => {
    res.cookies.set(GOOGLE_OAUTH_STATE_COOKIE, '', {
      httpOnly: true,
      sameSite: 'lax',
      secure: baseUrl.startsWith('https://'),
      path: '/',
      maxAge: 0,
    })
    return res
  }

  if (!isGoogleAuthConfigured()) {
    return clearStateCookie(
      NextResponse.redirect(
        buildAuthErrorRedirectUrl({
          baseUrl,
          message: 'Google Sign-In is not configured on this server.',
        }),
      ),
    )
  }

  if (!stateData) {
    return clearStateCookie(
      NextResponse.redirect(
        buildAuthErrorRedirectUrl({
          baseUrl,
          message: 'Google sign-in session expired or is invalid. Please try again.',
        }),
      ),
    )
  }

  const { action, role, redirectTo, codeVerifier, connectUserId } = stateData

  if (oauthError) {
    const message =
      oauthError === 'access_denied'
        ? action === 'connect'
          ? 'Google account linking was cancelled.'
          : 'Google sign-in was cancelled.'
        : 'Google sign-in could not be completed. Please try again.'
    return clearStateCookie(
      NextResponse.redirect(
        buildAuthErrorRedirectUrl({
          baseUrl,
          action,
          role,
          redirectTo,
          message,
        }),
      ),
    )
  }

  if (!code) {
    return clearStateCookie(
      NextResponse.redirect(
        buildAuthErrorRedirectUrl({
          baseUrl,
          action,
          role,
          redirectTo,
          message: 'Missing Google authorization code. Please try again.',
        }),
      ),
    )
  }

  try {
    const redirectUri = `${baseUrl}/api/auth/google/callback`
    const profile = await exchangeCodeForGoogleUser({
      code,
      redirectUri,
      codeVerifier,
    })

    const payload = await getPayload({ config })

    if (action === 'connect') {
      const { user: currentUser } = await payload.auth({ headers: request.headers })
      if (!currentUser?.id || !connectUserId || String(currentUser.id) !== connectUserId) {
        return clearStateCookie(
          NextResponse.redirect(
            buildConnectRedirectUrl({
              baseUrl,
              redirectTo,
              error: 'Your session expired before Google linking finished. Please try again.',
            }),
          ),
        )
      }

      await linkGoogleAccountToUser({
        payload,
        userId: String(currentUser.id),
        profile,
      })

      return clearStateCookie(
        NextResponse.redirect(
          buildConnectRedirectUrl({
            baseUrl,
            redirectTo,
            status: 'connected',
          }),
        ),
      )
    }

    const user = await findOrCreateGoogleUser({
      payload,
      profile,
      requestedRole: action === 'register' ? role : 'customer',
    })

    const { cookieData, destination } = await issuePayloadAuthCookie({ payload, user })
    const targetUrl = new URL(destination(redirectTo), baseUrl)

    const response = NextResponse.redirect(targetUrl)
    response.cookies.set(cookieData.name, cookieData.value, cookieData.options)
    return clearStateCookie(response)
  } catch (error) {
    const message =
      error instanceof Error && error.message
        ? error.message
        : 'Google authentication failed. Please try again.'
    return clearStateCookie(
      NextResponse.redirect(
        buildAuthErrorRedirectUrl({
          baseUrl,
          action,
          role,
          redirectTo,
          message,
        }),
      ),
    )
  }
}
