import crypto from 'crypto'
import type { NextRequest } from 'next/server'
import { generatePayloadCookie, getFieldsToSign, jwtSign, type Payload } from 'payload'
import type { User } from '@/payload-types'
import type { UserRole } from '@/store/auth-store'
import { getPostAuthRoute } from '@/features/auth/utils'
import { parseAuthAction, parseAuthRole, type AuthAction, type AuthRole } from '@/features/auth/types'

export const GOOGLE_OAUTH_STATE_COOKIE = 'rnm_google_oauth_state'
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000

export type GoogleOAuthAction = AuthAction | 'connect'

export interface GoogleOAuthStatePayload {
  state: string
  codeVerifier: string
  action: GoogleOAuthAction
  role: AuthRole
  redirectTo: string
  connectUserId?: string
  exp: number
}

export function parseGoogleOAuthAction(value?: string | null): GoogleOAuthAction {
  if (value === 'connect') return 'connect'
  return parseAuthAction(value)
}

export interface GoogleUserProfile {
  sub: string
  email: string
  email_verified: boolean
  name?: string
  picture?: string
}

export function isGoogleAuthConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim())
}

export function getAppBaseUrl(request: NextRequest): string {
  const configuredUrl = process.env.NEXT_PUBLIC_URL?.trim().replace(/\/+$/, '')
  if (configuredUrl && configuredUrl !== 'https://www.site.com') {
    return configuredUrl
  }

  const forwardedHost = request.headers.get('x-forwarded-host')
  const forwardedProto = request.headers.get('x-forwarded-proto') || 'https'
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`
  }

  return new URL(request.url).origin
}

export function sanitizeRedirectTo(value?: string | null): string {
  if (
    value &&
    value.startsWith('/') &&
    !value.startsWith('//') &&
    !value.startsWith('/auth')
  ) {
    return value
  }
  return ''
}

export function generateOAuthState(): string {
  return crypto.randomBytes(24).toString('base64url')
}

export function generateCodeVerifier(): string {
  return crypto.randomBytes(32).toString('base64url')
}

export function generateCodeChallenge(verifier: string): string {
  return crypto.createHash('sha256').update(verifier).digest('base64url')
}

function getSigningSecret(): string {
  const secret = process.env.PAYLOAD_SECRET || process.env.GOOGLE_CLIENT_SECRET
  if (!secret) {
    throw new Error('Server auth secret is not configured.')
  }
  return secret
}

export function signOAuthStateCookie(payload: Omit<GoogleOAuthStatePayload, 'exp'>): string {
  const data: GoogleOAuthStatePayload = {
    ...payload,
    exp: Date.now() + OAUTH_STATE_TTL_MS,
  }
  const encoded = Buffer.from(JSON.stringify(data), 'utf8').toString('base64url')
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url')
  return `${encoded}.${sig}`
}

export function verifyOAuthStateCookie(
  cookieValue: string | undefined,
  returnedState: string | null,
): GoogleOAuthStatePayload | null {
  if (!cookieValue || !returnedState) return null

  const dotIndex = cookieValue.indexOf('.')
  if (dotIndex <= 0) return null

  const encoded = cookieValue.slice(0, dotIndex)
  const sig = cookieValue.slice(dotIndex + 1)
  if (!encoded || !sig) return null

  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url')

  const sigBuf = Buffer.from(sig, 'utf8')
  const expectedSigBuf = Buffer.from(expectedSig, 'utf8')
  if (sigBuf.length !== expectedSigBuf.length || !crypto.timingSafeEqual(sigBuf, expectedSigBuf)) {
    return null
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8'),
    ) as GoogleOAuthStatePayload

    if (!parsed?.state || !parsed?.codeVerifier || typeof parsed.exp !== 'number') {
      return null
    }
    if (Date.now() > parsed.exp) {
      return null
    }

    const stateBuf = Buffer.from(parsed.state, 'utf8')
    const returnedBuf = Buffer.from(returnedState, 'utf8')
    if (stateBuf.length !== returnedBuf.length || !crypto.timingSafeEqual(stateBuf, returnedBuf)) {
      return null
    }

    return {
      ...parsed,
      action: parseGoogleOAuthAction(parsed.action),
      role: parseAuthRole(parsed.role),
      redirectTo: sanitizeRedirectTo(parsed.redirectTo),
      connectUserId:
        typeof parsed.connectUserId === 'string' && parsed.connectUserId.trim()
          ? parsed.connectUserId.trim()
          : undefined,
    }
  } catch {
    return null
  }
}

export async function exchangeCodeForGoogleUser({
  code,
  redirectUri,
  codeVerifier,
}: {
  code: string
  redirectUri: string
  codeVerifier: string
}): Promise<GoogleUserProfile> {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim()
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim()

  if (!clientId || !clientSecret) {
    throw new Error('Google OAuth is not configured on the server.')
  }

  const tokenParams = new URLSearchParams({
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
    grant_type: 'authorization_code',
    code_verifier: codeVerifier,
  })

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: tokenParams.toString(),
    cache: 'no-store',
  })

  if (!tokenRes.ok) {
    throw new Error('Failed to verify Google authorization code. Please try again.')
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string }
  if (!tokenData.access_token) {
    throw new Error('Google did not return an access token.')
  }

  const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
    cache: 'no-store',
  })

  if (!profileRes.ok) {
    throw new Error('Failed to retrieve your Google profile.')
  }

  const profile = (await profileRes.json()) as Partial<GoogleUserProfile>
  if (!profile.sub || !profile.email) {
    throw new Error('Google account is missing a verified email address.')
  }
  if (!profile.email_verified) {
    throw new Error('Your Google account email must be verified before signing in.')
  }

  return {
    sub: profile.sub,
    email: profile.email,
    email_verified: true,
    name: profile.name,
    picture: profile.picture,
  }
}

async function generateUniqueUsername(
  payload: Payload,
  email: string,
  name?: string,
): Promise<string> {
  const rawBase = (email.split('@')[0] || name || 'user')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_{2,}/g, '_')

  const base = rawBase.length >= 3 ? rawBase.slice(0, 24) : `user_${rawBase || 'rnm'}`

  let candidate = base
  for (let attempt = 0; attempt < 6; attempt++) {
    const existing = await payload.find({
      collection: 'users',
      where: { username: { equals: candidate } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    if (existing.docs.length === 0) {
      return candidate
    }
    candidate = `${base}_${crypto.randomBytes(2).toString('hex')}`
  }

  return `user_${Date.now().toString(36)}`
}

export async function findOrCreateGoogleUser({
  payload,
  profile,
  requestedRole,
}: {
  payload: Payload
  profile: GoogleUserProfile
  requestedRole: AuthRole
}): Promise<User> {
  const normalizedEmail = profile.email.trim().toLowerCase()

  const byGoogleId = await payload.find({
    collection: 'users',
    where: { googleId: { equals: profile.sub } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })

  let existingUser: User | undefined = byGoogleId.docs[0]

  if (!existingUser) {
    const byEmail = await payload.find({
      collection: 'users',
      where: { email: { equals: normalizedEmail } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    existingUser = byEmail.docs[0]
  }

  if (existingUser) {
    if (existingUser.lockUntil && new Date(existingUser.lockUntil) > new Date()) {
      throw new Error('Your account is temporarily locked. Please try again later.')
    }

    const updateData: Record<string, unknown> = {}
    if (!existingUser.googleId) {
      updateData.googleId = profile.sub
    }
    if (existingUser.googleEmail !== profile.email) {
      updateData.googleEmail = profile.email
    }
    if (!existingUser.avatarUrl && profile.picture) {
      updateData.avatarUrl = profile.picture
    }
    if (!existingUser.name && profile.name) {
      updateData.name = profile.name
    }

    if (Object.keys(updateData).length > 0) {
      return payload.update({
        collection: 'users',
        id: existingUser.id,
        data: updateData,
        depth: 0,
        overrideAccess: true,
      })
    }

    return existingUser
  }

  const username = await generateUniqueUsername(payload, normalizedEmail, profile.name)
  const randomPassword = crypto.randomBytes(32).toString('hex')

  return payload.create({
    collection: 'users',
    data: {
      email: normalizedEmail,
      username,
      name: profile.name?.trim() || normalizedEmail.split('@')[0],
      password: randomPassword,
      roles: [requestedRole],
      googleId: profile.sub,
      googleEmail: profile.email,
      authProvider: 'google',
      hasPassword: false,
      ...(profile.picture ? { avatarUrl: profile.picture } : {}),
    },
    context: { isGoogleAutoPassword: true },
    depth: 0,
    overrideAccess: true,
  })
}

export function userHasKnownPassword(user: Partial<User> | null | undefined): boolean {
  if (!user) return false
  if (user.hasPassword === true) return true
  if (user.hasPassword === false) return false
  return user.authProvider !== 'google'
}

export async function linkGoogleAccountToUser({
  payload,
  userId,
  profile,
}: {
  payload: Payload
  userId: string
  profile: GoogleUserProfile
}): Promise<User> {
  const existingUser = await payload.findByID({
    collection: 'users',
    id: userId,
    depth: 0,
    overrideAccess: true,
  })

  if (!existingUser) {
    throw new Error('Account not found.')
  }

  const conflict = await payload.find({
    collection: 'users',
    where: {
      and: [
        { googleId: { equals: profile.sub } },
        { id: { not_equals: existingUser.id } },
      ],
    },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })

  if (conflict.docs.length > 0) {
    throw new Error('This Google account is already connected to another user.')
  }

  const updateData: Record<string, unknown> = {
    googleId: profile.sub,
    googleEmail: profile.email,
  }
  if (!existingUser.avatarUrl && profile.picture) {
    updateData.avatarUrl = profile.picture
  }
  if (!existingUser.name && profile.name) {
    updateData.name = profile.name
  }

  return payload.update({
    collection: 'users',
    id: existingUser.id,
    data: updateData,
    depth: 0,
    overrideAccess: true,
  })
}

export class DisconnectPasswordRequiredError extends Error {
  code = 'PASSWORD_REQUIRED'
  constructor(message = 'Set a local password before disconnecting Google so you do not lose access.') {
    super(message)
  }
}

export async function disconnectGoogleAccountFromUser({
  payload,
  targetUserId,
  actingUser,
  newPassword,
}: {
  payload: Payload
  targetUserId: string
  actingUser: User
  newPassword?: string
}): Promise<User> {
  const isSelf = String(actingUser.id) === String(targetUserId)
  const roles = Array.isArray(actingUser.roles) ? actingUser.roles.map(String) : []
  const isAdminUser = roles.includes('admin')

  if (!isSelf && !isAdminUser) {
    throw new Error('You do not have permission to disconnect this account.')
  }

  const targetUser = await payload.findByID({
    collection: 'users',
    id: targetUserId,
    depth: 0,
    overrideAccess: true,
  })

  if (!targetUser) {
    throw new Error('User not found.')
  }

  if (!targetUser.googleId) {
    throw new Error('No Google account is currently connected.')
  }

  const hasPassword = userHasKnownPassword(targetUser)
  const trimmedPassword = newPassword?.trim()

  if (isSelf && !hasPassword && !trimmedPassword) {
    throw new DisconnectPasswordRequiredError()
  }

  if (trimmedPassword && trimmedPassword.length < 6) {
    throw new Error('Password must be at least 6 characters.')
  }

  const updateData: Record<string, unknown> = {
    googleId: null,
    googleEmail: null,
  }

  if (trimmedPassword) {
    updateData.password = trimmedPassword
    updateData.hasPassword = true
    updateData.authProvider = 'local'
  } else if (hasPassword && targetUser.authProvider === 'google') {
    updateData.authProvider = 'local'
  }

  return payload.update({
    collection: 'users',
    id: targetUser.id,
    data: updateData,
    depth: 0,
    overrideAccess: true,
  })
}

export function getPrimaryUserRole(user: User): UserRole {
  const roles = (user.roles as string[]) || []
  if (roles.includes('admin')) return 'admin'
  if (roles.includes('vendor')) return 'vendor'
  return 'customer'
}

export interface PayloadAuthCookieData {
  name: string
  value: string
  options: {
    domain?: string
    expires: Date
    httpOnly: boolean
    path: string
    sameSite?: 'lax' | 'strict' | 'none'
    secure?: boolean
  }
}

export async function issuePayloadAuthCookie({
  payload,
  user,
}: {
  payload: Payload
  user: User
}): Promise<{
  cookie: string
  cookieData: PayloadAuthCookieData
  token: string
  primaryRole: UserRole
  destination: (redirectTo?: string) => string
}> {
  const collectionConfig = payload.collections['users'].config

  let sid: string | undefined
  if (collectionConfig.auth.useSessions) {
    sid = crypto.randomUUID()
    const now = new Date()
    const expiresAt = new Date(now.getTime() + collectionConfig.auth.tokenExpiration * 1000)

    const dbUser = (await payload.db.findOne({
      collection: collectionConfig.slug,
      where: { id: { equals: user.id } },
    })) as (User & Record<string, unknown>) | null

    const activeSessions = Array.isArray(dbUser?.sessions)
      ? dbUser.sessions.filter((s) => s?.expiresAt && new Date(s.expiresAt) > now)
      : []

    const nextSessions = [
      ...activeSessions,
      {
        id: sid,
        createdAt: now.toISOString(),
        expiresAt: expiresAt.toISOString(),
      },
    ]

    if (dbUser) {
      await payload.db.updateOne({
        id: user.id,
        collection: collectionConfig.slug,
        data: {
          ...dbUser,
          sessions: nextSessions,
          updatedAt: now.toISOString(),
        },
        returning: false,
      })
    }
  }

  const fieldsToSign = getFieldsToSign({
    collectionConfig,
    email: user.email || '',
    user: { ...user, collection: 'users' },
    ...(sid ? { sid } : {}),
  })

  const { token } = await jwtSign({
    fieldsToSign,
    secret: payload.secret,
    tokenExpiration: collectionConfig.auth.tokenExpiration,
  })

  const cookie = generatePayloadCookie({
    collectionAuthConfig: collectionConfig.auth,
    cookiePrefix: payload.config.cookiePrefix,
    token,
  })

  const rawSameSite = collectionConfig.auth.cookies?.sameSite
  const sameSite: 'lax' | 'strict' | 'none' | undefined =
    typeof rawSameSite === 'string'
      ? (rawSameSite.toLowerCase() as 'lax' | 'strict' | 'none')
      : rawSameSite
      ? 'strict'
      : undefined

  const cookieData: PayloadAuthCookieData = {
    name: `${payload.config.cookiePrefix}-token`,
    value: token,
    options: {
      ...(collectionConfig.auth.cookies?.domain
        ? { domain: collectionConfig.auth.cookies.domain }
        : {}),
      expires: new Date(Date.now() + collectionConfig.auth.tokenExpiration * 1000),
      httpOnly: true,
      path: '/',
      ...(sameSite ? { sameSite } : {}),
      secure: Boolean(collectionConfig.auth.cookies?.secure),
    },
  }

  const primaryRole = getPrimaryUserRole(user)

  return {
    cookie,
    cookieData,
    token,
    primaryRole,
    destination: (redirectTo?: string) => getPostAuthRoute(primaryRole, redirectTo),
  }
}

export function buildAuthErrorRedirectUrl({
  baseUrl,
  message,
  action = 'login',
  role = 'customer',
  redirectTo = '',
}: {
  baseUrl: string
  message: string
  action?: GoogleOAuthAction
  role?: AuthRole
  redirectTo?: string
}): URL {
  if (action === 'connect') {
    return buildConnectRedirectUrl({
      baseUrl,
      redirectTo,
      error: message,
    })
  }

  if (action === 'login' && (redirectTo === '/admin' || redirectTo.startsWith('/admin/'))) {
    const adminLoginUrl = new URL('/admin/login', baseUrl)
    adminLoginUrl.searchParams.set('google_error', message)
    return adminLoginUrl
  }

  const url = new URL('/auth', baseUrl)
  url.searchParams.set('action', action === 'register' ? 'register' : 'login')
  if (action === 'register') {
    url.searchParams.set('role', role)
  }
  if (redirectTo) {
    url.searchParams.set('redirect_to', redirectTo)
  }
  url.searchParams.set('google_error', message)
  return url
}

export function buildConnectRedirectUrl({
  baseUrl,
  redirectTo = '',
  status,
  error,
}: {
  baseUrl: string
  redirectTo?: string
  status?: 'connected'
  error?: string
}): URL {
  const safePath = sanitizeRedirectTo(redirectTo) || '/my-account'
  const url = new URL(safePath, baseUrl)
  url.searchParams.delete('google_error')
  url.searchParams.delete('google_status')
  if (status) {
    url.searchParams.set('google_status', status)
  }
  if (error) {
    url.searchParams.set('google_error', error)
  }
  return url
}
