const SESSION_COOKIE = 'mcxi_admin_session'
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000 // 8 hours

export async function hashPassword(password: string): Promise<string> {
  const data = new TextEncoder().encode(password)
  const hash = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const inputHash = await hashPassword(password)
  if (inputHash.length !== storedHash.length) return false
  let result = 0
  for (let i = 0; i < inputHash.length; i++) {
    result |= inputHash.charCodeAt(i) ^ storedHash.charCodeAt(i)
  }
  return result === 0
}

async function hmacSign(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload))
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

async function hmacVerify(payload: string, signature: string, secret: string): Promise<boolean> {
  const expected = await hmacSign(payload, secret)
  if (expected.length !== signature.length) return false
  let result = 0
  for (let i = 0; i < expected.length; i++) {
    result |= expected.charCodeAt(i) ^ signature.charCodeAt(i)
  }
  return result === 0
}

export async function createSessionCookie(secure: boolean, secret: string): Promise<string> {
  const exp = Date.now() + SESSION_DURATION_MS
  const payload = String(exp)
  const sig = await hmacSign(payload, secret)
  const token = btoa(JSON.stringify({ exp, sig }))
  const flags = `HttpOnly; SameSite=Strict; Path=/api/admin; Max-Age=${SESSION_DURATION_MS / 1000}${secure ? '; Secure' : ''}`
  return `${SESSION_COOKIE}=${token}; ${flags}`
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/api/admin; Max-Age=0`
}

export async function isAuthenticated(request: Request, secret: string): Promise<boolean> {
  const cookie = request.headers.get('Cookie')
  if (!cookie) return false

  const match = cookie.match(new RegExp(`${SESSION_COOKIE}=([^;]+)`))
  if (!match?.[1]) return false

  try {
    const parsed = JSON.parse(atob(match[1])) as { exp: number; sig: string }
    if (typeof parsed.exp !== 'number' || typeof parsed.sig !== 'string') return false
    if (parsed.exp <= Date.now()) return false
    return await hmacVerify(String(parsed.exp), parsed.sig, secret)
  } catch {
    return false
  }
}
