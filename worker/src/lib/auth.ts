const SESSION_COOKIE = 'mcxi_admin_session'
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000 // 8 hours

const PBKDF2_ITERATIONS = 100_000

export async function hashPassword(password: string, salt?: Uint8Array): Promise<string> {
  if (!salt) {
    salt = new Uint8Array(16)
    crypto.getRandomValues(salt)
  }
  const keyMaterial = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'],
  )
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    keyMaterial, 256,
  )
  const saltHex = Array.from(salt).map(b => b.toString(16).padStart(2, '0')).join('')
  const hashHex = Array.from(new Uint8Array(derived)).map(b => b.toString(16).padStart(2, '0')).join('')
  return `pbkdf2:${PBKDF2_ITERATIONS}:${saltHex}:${hashHex}`
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  if (storedHash.startsWith('pbkdf2:')) {
    const parts = storedHash.split(':')
    if (parts.length !== 4) return false
    const iterations = parseInt(parts[1]!, 10)
    const salt = new Uint8Array(parts[2]!.match(/.{2}/g)!.map(b => parseInt(b, 16)))
    const keyMaterial = await crypto.subtle.importKey(
      'raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'],
    )
    const derived = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, keyMaterial, 256,
    )
    const computedHex = Array.from(new Uint8Array(derived)).map(b => b.toString(16).padStart(2, '0')).join('')
    const expectedHex = parts[3]!
    if (computedHex.length !== expectedHex.length) return false
    let result = 0
    for (let i = 0; i < computedHex.length; i++) {
      result |= computedHex.charCodeAt(i) ^ expectedHex.charCodeAt(i)
    }
    return result === 0
  }
  // Legacy SHA-256 fallback for migration
  const data = new TextEncoder().encode(password)
  const hash = await crypto.subtle.digest('SHA-256', data)
  const inputHash = Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('')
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
