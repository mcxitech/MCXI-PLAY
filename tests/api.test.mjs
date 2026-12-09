// API regression tests (security + main flows).
// Requires a running server: `npm run build && npx wrangler dev`
// Run: ADMIN_PASSWORD=<local admin password> npm run test:api
// Optional: BASE_URL (default http://localhost:8787)
import { test, before } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'

const BASE = process.env.BASE_URL ?? 'http://localhost:8787'
const PASSWORD = process.env.ADMIN_PASSWORD
if (!PASSWORD) throw new Error('Set ADMIN_PASSWORD to the local admin password')

// Each test uses its own fake client IP so rate limits don't interfere (local only:
// in production Cloudflare overwrites CF-Connecting-IP).
const randomIp = () => `198.51.100.${Math.floor(Math.random() * 250) + 1}-${Date.now()}`

async function call(path, { method = 'GET', body, cookie, ip = randomIp(), origin = new URL(BASE).origin } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'CF-Connecting-IP': ip,
      ...(origin && method !== 'GET' ? { Origin: origin } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await res.text()
  let data
  try { data = JSON.parse(text) } catch { data = text }
  return { status: res.status, data, headers: res.headers }
}

const personalization = (over = {}) => ({
  recipientName: 'Ana', senderName: 'Luis', dedication: 'Te quiero',
  theme: 'romantic', primaryColor: '#e91e63', secondaryColor: '#9c27b0', ...over,
})

async function createOrder(over = {}) {
  const r = await call('/api/orders', {
    method: 'POST',
    body: {
      buyerName: 'Comprador Prueba', buyerEmail: 'prueba@ejemplo.com',
      templateSlug: 'atrapa-mi-corazon', personalization: personalization(), ...over,
    },
  })
  assert.equal(r.status, 201, JSON.stringify(r.data))
  return r.data.orderNumber
}

let admin // session cookie

async function orderId(orderNumber) {
  const r = await call(`/api/admin/orders?q=${orderNumber}`, { cookie: admin })
  return r.data[0].id
}

async function paidOrder(over) {
  const num = await createOrder(over)
  const id = await orderId(num)
  const r = await call(`/api/admin/orders/${id}/pay`, { method: 'PATCH', body: {}, cookie: admin })
  assert.equal(r.status, 200)
  return { num, id }
}

async function activatedOrder(over) {
  const o = await paidOrder(over)
  const r = await call(`/api/admin/orders/${o.id}/activate`, { method: 'PATCH', cookie: admin })
  assert.equal(r.status, 200)
  return { ...o, slug: r.data.publicSlug, token: r.data.buyerToken }
}

before(async () => {
  const r = await call('/api/admin/login', { method: 'POST', body: { password: PASSWORD } })
  assert.equal(r.status, 200, 'admin login failed: check ADMIN_PASSWORD')
  admin = r.headers.get('set-cookie').split(';')[0]
})

// ---- Admin authentication (SEC-001) ----

test('forged unsigned session cookie is rejected', async () => {
  const forged = Buffer.from(JSON.stringify({ exp: Date.now() + 1e9 })).toString('base64')
  const r = await call('/api/admin/stats', { cookie: `mcxi_admin_session=${forged}` })
  assert.equal(r.status, 401)
})

test('cookie with tampered payload or fake signature is rejected', async () => {
  const [name, value] = admin.split('=')
  const [, sig] = value.split('.')
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + 1e12 })).toString('base64url')
  assert.equal((await call('/api/admin/stats', { cookie: `${name}=${payload}.${sig}` })).status, 401)
  assert.equal((await call('/api/admin/stats', { cookie: `${name}=${payload}.AAAA` })).status, 401)
})

test('every admin endpoint requires a session', async () => {
  const endpoints = [
    ['GET', '/api/admin/stats'], ['GET', '/api/admin/orders'], ['GET', '/api/admin/orders/X'],
    ['PATCH', '/api/admin/orders/X/pay'], ['PATCH', '/api/admin/orders/X/activate'],
    ['PATCH', '/api/admin/orders/X/cancel'], ['PATCH', '/api/admin/orders/X/rotate-token'],
    ['PATCH', '/api/admin/orders/X/gift-access'], ['GET', '/api/admin/templates'],
    ['PATCH', '/api/admin/templates/X'], ['GET', '/api/admin/audit'], ['POST', '/api/admin/logout'],
  ]
  for (const [method, path] of endpoints) {
    const body = method === 'GET' ? undefined : {}
    assert.equal((await call(path, { method, body })).status, 401, `${method} ${path}`)
  }
})

test('admin mutations require same Origin (CSRF)', async () => {
  const id = await orderId(await createOrder())
  const evil = await call(`/api/admin/orders/${id}/pay`, { method: 'PATCH', body: {}, cookie: admin, origin: 'https://evil.example' })
  assert.equal(evil.status, 403)
  const missing = await call(`/api/admin/orders/${id}/pay`, { method: 'PATCH', body: {}, cookie: admin, origin: null })
  assert.equal(missing.status, 403)
  const loginEvil = await call('/api/admin/login', { method: 'POST', body: { password: PASSWORD }, origin: 'https://evil.example' })
  assert.equal(loginEvil.status, 403)
  const detail = await call(`/api/admin/orders/${id}`, { cookie: admin })
  assert.equal(detail.data.status, 'pending', 'rejected request must not change state')
})

test('login is rate limited per IP (SEC-006)', async () => {
  const ip = randomIp()
  for (let i = 0; i < 5; i++) {
    assert.equal((await call('/api/admin/login', { method: 'POST', body: { password: 'x' }, ip })).status, 401)
  }
  assert.equal((await call('/api/admin/login', { method: 'POST', body: { password: 'x' }, ip })).status, 429)
  // Correct password is also blocked from that IP while limited
  assert.equal((await call('/api/admin/login', { method: 'POST', body: { password: PASSWORD }, ip })).status, 429)
})

// ---- Orders: validation and public data ----

test('order input is validated and HTML is stripped', async () => {
  const bad = await call('/api/orders', {
    method: 'POST',
    body: { buyerName: 'X', buyerEmail: 'no-email', templateSlug: 'atrapa-mi-corazon', personalization: personalization() },
  })
  assert.equal(bad.status, 422)
  for (const over of [{ theme: 'hacker' }, { primaryColor: 'red;}' }, { recipientName: '' }]) {
    const r = await call('/api/orders', {
      method: 'POST',
      body: { buyerName: 'X', buyerEmail: 'x@x.com', templateSlug: 'atrapa-mi-corazon', personalization: personalization(over) },
    })
    assert.equal(r.status, 422, JSON.stringify(over))
  }
  const o = await activatedOrder({ personalization: personalization({ dedication: 'Hola <script>alert(1)</script><b>!</b>' }) })
  const gift = await call(`/api/gifts/${o.slug}`)
  assert.ok(!gift.data.config.dedication.includes('<'), gift.data.config.dedication)
})

test('order number is long enough and public lookup leaks no secrets (SEC-002/006)', async () => {
  const o = await activatedOrder()
  assert.match(o.num, /^MCXI-\d{8}-[A-Za-z0-9]{8}$/)
  const r = await call(`/api/orders/${o.num}`)
  assert.equal(r.status, 200)
  assert.deepEqual(Object.keys(r.data).sort(), ['createdAt', 'gameName', 'orderNumber', 'priceMxn', 'status'])
  assert.equal((await call('/api/orders/MCXI-20990101-ZZZZZZZZ')).status, 404)
})

test('order creation is rate limited per IP (SEC-006)', async () => {
  const ip = randomIp()
  const body = { buyerName: 'X', buyerEmail: 'x@x.com', templateSlug: 'atrapa-mi-corazon', personalization: personalization() }
  for (let i = 0; i < 10; i++) assert.equal((await call('/api/orders', { method: 'POST', body, ip })).status, 201)
  assert.equal((await call('/api/orders', { method: 'POST', body, ip })).status, 429)
})

test('Stripe payment stays disabled until backend secrets are configured', async () => {
  const number = await createOrder()
  assert.equal((await call(`/api/orders/${number}/checkout-session`, { method: 'POST', body: {} })).status, 503)
  assert.equal((await call('/api/stripe/webhook', { method: 'POST', body: {} })).status, 503)
})

test('buyers with the same email stay separate per order (SEC-007)', async () => {
  const a = await createOrder({ buyerName: 'Primera Persona', buyerEmail: 'compartido@ejemplo.com' })
  await createOrder({ buyerName: 'Otra Persona', buyerEmail: 'compartido@ejemplo.com' })
  const detail = await call(`/api/admin/orders/${await orderId(a)}`, { cookie: admin })
  assert.equal(detail.data.buyer.name, 'Primera Persona')
})

test('event orders activate one isolated gift per guest', async () => {
  const created = await call('/api/event-orders', {
    method: 'POST',
    body: {
      buyerName: 'Organizador Prueba', buyerEmail: `evento-${Date.now()}@ejemplo.com`,
      occasion: 'birthday', duration: 'standard', eventTitle: 'Celebración',
      sharedMessage: 'Nos vemos pronto', eventMapUrl: 'https://maps.example.test/evento',
      guests: [
        { name: 'Invitada Uno', gameSlug: 'atrapa-mi-corazon', icon: '★' },
        { name: 'Invitado Dos', gameSlug: 'atrapa-mi-corazon', icon: '◆' },
        { name: 'Invitada Tres', gameSlug: 'atrapa-mi-corazon', icon: '●' },
      ],
    },
  })
  assert.equal(created.status, 201, JSON.stringify(created.data))
  const id = await orderId(created.data.orderNumber)
  assert.equal((await call(`/api/admin/orders/${id}/pay`, { method: 'PATCH', body: {}, cookie: admin })).status, 200)
  const activated = await call(`/api/admin/orders/${id}/activate`, { method: 'PATCH', cookie: admin })
  assert.equal(activated.status, 200, JSON.stringify(activated.data))
  assert.equal(activated.data.gifts.length, 3)
  const details = await call(`/api/admin/orders/${id}`, { cookie: admin })
  assert.equal(details.data.gifts.length, 3)
  const names = []
  for (const gift of activated.data.gifts) {
    const publicGift = await call(`/api/gifts/${gift.publicSlug}`)
    assert.equal(publicGift.status, 200)
    names.push(publicGift.data.config.recipientName)
  }
  assert.deepEqual(names.sort(), ['Invitada Tres', 'Invitada Uno', 'Invitado Dos'].sort())
})

// ---- State machine and concurrency (SEC-004/005) ----

test('cannot activate an unpaid order', async () => {
  const id = await orderId(await createOrder())
  assert.equal((await call(`/api/admin/orders/${id}/activate`, { method: 'PATCH', cookie: admin })).status, 400)
  const gift = await call(`/api/admin/orders/${id}`, { cookie: admin })
  assert.equal(gift.data.gift, null)
})

test('concurrent activations create exactly one gift (SEC-005)', async () => {
  const { id } = await paidOrder()
  const results = await Promise.all(
    Array.from({ length: 6 }, () => call(`/api/admin/orders/${id}/activate`, { method: 'PATCH', cookie: admin })),
  )
  const ok = results.filter((r) => r.status === 200)
  assert.equal(ok.length, 1, results.map((r) => r.status).join(','))
  assert.ok(results.every((r) => [200, 400, 409].includes(r.status)))
  const detail = await call(`/api/admin/orders/${id}`, { cookie: admin })
  assert.equal(detail.data.status, 'activated')
  assert.equal(detail.data.gift.publicSlug, ok[0].data.publicSlug)
})

test('concurrent payment confirmations succeed once (SEC-005)', async () => {
  const id = await orderId(await createOrder())
  const results = await Promise.all(
    Array.from({ length: 5 }, () => call(`/api/admin/orders/${id}/pay`, { method: 'PATCH', body: {}, cookie: admin })),
  )
  assert.equal(results.filter((r) => r.status === 200).length, 1, results.map((r) => r.status).join(','))
})

test('concurrent pay and cancel leave one consistent state (SEC-005)', async () => {
  const id = await orderId(await createOrder())
  const [pay, cancel] = await Promise.all([
    call(`/api/admin/orders/${id}/pay`, { method: 'PATCH', body: {}, cookie: admin }),
    call(`/api/admin/orders/${id}/cancel`, { method: 'PATCH', cookie: admin }),
  ])
  const detail = await call(`/api/admin/orders/${id}`, { cookie: admin })
  // Either order is fine; the final state must match the requests that succeeded
  if (pay.status === 200 && cancel.status === 200) assert.equal(detail.data.status, 'cancelled') // pay then cancel (paid→cancelled is allowed)
  else if (pay.status === 200) assert.equal(detail.data.status, 'paid')
  else if (cancel.status === 200) assert.equal(detail.data.status, 'cancelled')
  else assert.fail(`no request succeeded: ${pay.status}/${cancel.status}`)
})

test('cancelling an activated order deactivates its gift; pending can also cancel (SEC-004)', async () => {
  const o = await activatedOrder()
  assert.equal((await call(`/api/admin/orders/${o.id}/cancel`, { method: 'PATCH', cookie: admin })).status, 200)
  assert.equal((await call(`/api/gifts/${o.slug}`)).status, 404)
  const pending = await orderId(await createOrder())
  assert.equal((await call(`/api/admin/orders/${pending}/cancel`, { method: 'PATCH', cookie: admin })).status, 200)
})

// ---- Links: separation and revocation ----

test('recipient and buyer links are separate and isolated between orders', async () => {
  const a = await activatedOrder({ personalization: personalization({ recipientName: 'Pedro' }) })
  const b = await activatedOrder({ personalization: personalization({ recipientName: 'Sofia' }) })
  const ga = await call(`/api/gifts/${a.slug}`)
  assert.deepEqual(Object.keys(ga.data).sort(), ['config', 'gameType', 'playCount'])
  assert.equal(ga.data.config.recipientName, 'Pedro')
  assert.equal((await call(`/api/gifts/${b.slug}`)).data.config.recipientName, 'Sofia')
  assert.equal((await call(`/api/gifts/manage/${a.token}`)).data.orderNumber, a.num)
  assert.equal((await call(`/api/gifts/manage/${a.slug}`)).status, 404, 'slug must not work as buyer token')
})

test('rotating the buyer token revokes the old link', async () => {
  const o = await activatedOrder()
  const r = await call(`/api/admin/orders/${o.id}/rotate-token`, { method: 'PATCH', cookie: admin })
  assert.equal(r.status, 200)
  assert.equal((await call(`/api/gifts/manage/${o.token}`)).status, 404)
  assert.equal((await call(`/api/gifts/manage/${r.data.buyerToken}`)).status, 200)
})

test('disabling the recipient link blocks only that gift', async () => {
  const a = await activatedOrder()
  const b = await activatedOrder()
  const off = await call(`/api/admin/orders/${a.id}/gift-access`, { method: 'PATCH', body: { active: false }, cookie: admin })
  assert.equal(off.status, 200)
  assert.equal((await call(`/api/gifts/${a.slug}`)).status, 404)
  assert.equal((await call(`/api/gifts/${b.slug}`)).status, 200)
  assert.equal((await call(`/api/gifts/manage/${a.token}`)).data.active, false)
})

// ---- Static assets ----

test('SPA deep links resolve', async () => {
  for (const path of ['/regalo/x', '/mi-regalo/x', '/pedido/x', '/admin']) {
    const r = await fetch(`${BASE}${path}`, { headers: { Accept: 'text/html', 'Sec-Fetch-Mode': 'navigate' } })
    assert.equal(r.status, 200, path)
  }
})

// ---- Demo vs paid product (D020) ----

const engine = (path, opts) => call(path, opts)
const isEngineFor = (r, name) =>
  r.status === 200 && /javascript/.test(r.headers.get('content-type') ?? '') &&
  typeof r.data === 'string' && r.data.startsWith('window.MCXI_GIFT_CONFIG = ') && r.data.includes(`"recipientName":"${name}"`)

test('1. demo/public bundle cannot export: paid engine is not publicly reachable', async () => {
  for (const path of ['/export-kit/game.js', '/export-kit/', '/export-kit/../export-kit/game.js']) {
    const r = await fetch(`${BASE}${path}`)
    assert.equal(r.status, 404, path)
  }
  // The public SPA ships only the preview edition of the game
  const html = await (await fetch(`${BASE}/`)).text()
  const mainJs = html.match(/src="(\/assets\/index-[^"]+\.js)"/)[1]
  const main = await (await fetch(`${BASE}${mainJs}`)).text()
  const chunk = readdirSync(join(process.cwd(), 'dist', 'assets')).find((name) => /^createGame-[A-Za-z0-9_-]+\.js$/.test(name))
  assert.ok(chunk, 'public build must contain a createGame chunk')
  const gameResponse = await fetch(`${BASE}/assets/${chunk}`)
  assert.equal(gameResponse.status, 200)
  const game = await gameResponse.text()
  assert.ok(game.includes('VISTA PREVIA'), 'public game must carry the preview watermark')
  assert.ok(!main.includes('MCXI_GIFT_CONFIG') && !game.includes('MCXI_GIFT_CONFIG'), 'public bundle must not read gift configs')
})

test('2. pending order cannot get a ZIP/engine', async () => {
  const id = await orderId(await createOrder())
  assert.equal((await engine(`/api/admin/orders/${id}/engine.js`, { cookie: admin })).status, 409)
  const detail = await call(`/api/admin/orders/${id}`, { cookie: admin })
  assert.equal(detail.data.gift, null, 'no slug/token exists before activation')
})

test('3. paid but not activated order cannot get a ZIP/engine', async () => {
  const { id } = await paidOrder()
  assert.equal((await engine(`/api/admin/orders/${id}/engine.js`, { cookie: admin })).status, 409)
  assert.equal((await call(`/api/admin/orders/${id}`, { cookie: admin })).data.gift, null)
})

test('cancelled order cannot get a ZIP/engine', async () => {
  const id = await orderId(await createOrder())
  await call(`/api/admin/orders/${id}/cancel`, { method: 'PATCH', cookie: admin })
  assert.equal((await engine(`/api/admin/orders/${id}/engine.js`, { cookie: admin })).status, 409)
})

test('4. activated order exports only its own config (buyer, recipient, admin)', async () => {
  const o = await activatedOrder({ personalization: personalization({ recipientName: 'Propia' }) })
  for (const r of [
    await engine(`/api/gifts/manage/${o.token}/engine.js`),
    await engine(`/api/gifts/${o.slug}/engine.js`),
    await engine(`/api/admin/orders/${o.id}/engine.js`, { cookie: admin }),
  ]) {
    assert.ok(isEngineFor(r, 'Propia'), `status ${r.status}`)
    assert.equal(r.headers.get('cache-control'), 'private, no-store')
    // Exactly one config object, and no buyer data
    assert.equal(r.data.split('MCXI_GIFT_CONFIG = ').length, 2)
    assert.ok(!r.data.includes('prueba@ejemplo.com') && !r.data.includes(o.token))
  }
  assert.ok(!(await engine(`/api/gifts/${o.slug}/engine.js`)).data.includes('VISTA PREVIA'), 'paid engine has no watermark')
})

test('5. a buyer cannot export another order', async () => {
  const a = await activatedOrder({ personalization: personalization({ recipientName: 'DeA' }) })
  const b = await activatedOrder({ personalization: personalization({ recipientName: 'DeB' }) })
  const ra = await engine(`/api/gifts/manage/${a.token}/engine.js`)
  assert.ok(isEngineFor(ra, 'DeA') && !ra.data.includes('DeB'))
  // Admin export endpoint is not reachable with a buyer token or without session
  assert.equal((await engine(`/api/admin/orders/${b.id}/engine.js`)).status, 401)
  assert.equal((await engine(`/api/admin/orders/${b.id}/engine.js`, { cookie: `mcxi_admin_session=${a.token}` })).status, 401)
})

test('6. tampering with the request does not bypass restrictions', async () => {
  const a = await activatedOrder({ personalization: personalization({ recipientName: 'Manipulada' }) })
  const b = await activatedOrder()
  const flip = (s) => s.slice(0, -1) + (s.endsWith('A') ? 'B' : 'A')
  const cases = [
    `/api/gifts/manage/${flip(a.token)}/engine.js`, // altered token
    `/api/gifts/manage/${a.slug}/engine.js`, // recipient slug used as buyer token
    `/api/gifts/manage/${a.token.slice(0, 12)}/engine.js`, // truncated token
    `/api/gifts/${flip(a.slug)}/engine.js`, // altered slug
    `/api/gifts/manage/x' OR '1'='1/engine.js`, // injection-shaped
  ]
  for (const path of cases) assert.equal((await engine(path)).status, 404, path)
  // Extra parameters are ignored: still only A's config
  const q = await engine(`/api/gifts/manage/${a.token}/engine.js?orderId=${b.id}&recipientName=Hacker&status=activated`)
  assert.ok(isEngineFor(q, 'Manipulada') && !q.data.includes('Hacker'))
  // Only GET is served
  assert.equal((await call(`/api/gifts/manage/${a.token}/engine.js`, { method: 'POST', body: { recipientName: 'Hacker' } })).status, 404)
  // Disabled recipient link blocks recipient play AND buyer export
  await call(`/api/admin/orders/${a.id}/gift-access`, { method: 'PATCH', body: { active: false }, cookie: admin })
  assert.equal((await engine(`/api/gifts/${a.slug}/engine.js`)).status, 404)
  assert.equal((await engine(`/api/gifts/manage/${a.token}/engine.js`)).status, 404)
  // Rotated buyer token: old token can no longer export
  await call(`/api/admin/orders/${b.id}/rotate-token`, { method: 'PATCH', cookie: admin })
  assert.equal((await engine(`/api/gifts/manage/${b.token}/engine.js`)).status, 404)
})
