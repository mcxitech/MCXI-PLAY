import { Repo } from '../lib/repo'
import { json, jsonError, readJson } from '../lib/json'
import { validateEventOrderInput, validateOrderInput } from '../lib/validate'
import { engineResponse } from '../lib/engine'

export async function handlePublicRoutes(
  request: Request,
  url: URL,
  repo: Repo,
  assets: Fetcher,
  stripeSecretKey?: string,
  stripeWebhookSecret?: string,
): Promise<Response | null> {
  const { pathname } = url
  const method = request.method

  // Stripe sends webhooks server-to-server and therefore has no browser Origin.
  if (method === 'POST' && pathname === '/api/stripe/webhook') {
    return handleStripeWebhook(request, repo, stripeWebhookSecret)
  }

  // POST /api/orders/:orderNumber/checkout-session
  const checkoutMatch = pathname.match(/^\/api\/orders\/(MCXI-[A-Z0-9-]+)\/checkout-session$/i)
  if (method === 'POST' && checkoutMatch) {
    if (!stripeSecretKey) return jsonError('Stripe no está configurado', 503)
    const order = await repo.getOrderByNumber(checkoutMatch[1]!)
    if (!order) return jsonError('Pedido no encontrado', 404)
    if (order.status !== 'pending') return jsonError('El pedido ya no admite pago', 409)
    const buyer = await repo.getBuyerById(order.buyer_id)
    const form = new URLSearchParams()
    form.set('mode', 'payment')
    form.set('line_items[0][price_data][currency]', 'mxn')
    form.set('line_items[0][price_data][unit_amount]', String(order.price_mxn))
    form.set('line_items[0][price_data][product_data][name]', 'Experiencia jugable MCXI Play')
    form.set('line_items[0][quantity]', '1')
    // Keep the canonical route used by the frontend. This also avoids relying on
    // the legacy Spanish alias in deployments that have an older SPA bundle.
    form.set('success_url', `${url.origin}/order/${encodeURIComponent(order.order_number)}?payment=success`)
    form.set('cancel_url', `${url.origin}/order/${encodeURIComponent(order.order_number)}?payment=cancelled`)
    form.set('client_reference_id', order.id)
    form.set('metadata[order_id]', order.id)
    form.set('metadata[order_number]', order.order_number)
    if (buyer?.email) form.set('customer_email', buyer.email)

    const stripeResponse = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${stripeSecretKey}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    })
    const session = await stripeResponse.json() as { id?: string; url?: string; error?: { message?: string } }
    if (!stripeResponse.ok || !session.id || !session.url) {
      console.error('Stripe Checkout error:', session.error?.message ?? stripeResponse.status)
      return jsonError('No se pudo iniciar el pago', 502)
    }
    const stored = await repo.setStripeCheckoutSession(order.id, session.id)
    if (!stored) return jsonError('El pedido ya tiene un pago en proceso', 409)
    await repo.auditLog('payment.checkout_created', 'order', order.id, 'stripe', { sessionId: session.id })
    return json({ checkoutUrl: session.url, sessionId: session.id })
  }

  // GET /api/templates
  if (method === 'GET' && pathname === '/api/templates') {
    const templates = await repo.listActiveTemplates()
    return json(
      templates.map((t) => ({
        slug: t.slug,
        name: t.name,
        description: t.description,
        priceMxn: t.price_mxn,
        gameType: t.game_type,
        defaultConfig: JSON.parse(t.default_config),
      })),
    )
  }

  // GET /api/templates/:slug
  const tplMatch = pathname.match(/^\/api\/templates\/([a-z0-9-]+)$/)
  if (method === 'GET' && tplMatch) {
    const template = await repo.getTemplateBySlug(tplMatch[1]!)
    if (!template || !template.active) return jsonError('Plantilla no encontrada', 404)
    return json({
      slug: template.slug,
      name: template.name,
      description: template.description,
      priceMxn: template.price_mxn,
      gameType: template.game_type,
      defaultConfig: JSON.parse(template.default_config),
    })
  }

  // POST /api/orders
  if (method === 'POST' && pathname === '/api/orders') {
    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown'
    const allowed = await repo.checkRateLimit(`order:${ip}`, 10, 60 * 60 * 1000)
    if (!allowed) return jsonError('Demasiadas solicitudes. Intenta más tarde.', 429)

    const body = await readJson(request)
    const result = validateOrderInput(body)
    if (result.errors) return json({ errors: result.errors }, 422)

    const { data } = result
    const template = await repo.getTemplateBySlug(data.templateSlug)
    if (!template || !template.active) return jsonError('Plantilla no encontrada', 404)

    const buyer = await repo.findOrCreateBuyer(data.buyerName, data.buyerEmail)
    const order = await repo.createOrder(buyer.id, template.id, data.personalization, template.price_mxn, template.game_type)

    await repo.auditLog('order.created', 'order', order.id, 'system', {
      orderNumber: order.order_number,
      buyerEmail: data.buyerEmail,
    })

    return json(
      {
        orderNumber: order.order_number,
        status: order.status,
        priceMxn: order.price_mxn,
        createdAt: order.created_at,
      },
      201,
    )
  }

  // POST /api/event-orders — one shared experience for many guests
  if (method === 'POST' && pathname === '/api/event-orders') {
    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown'
    const allowed = await repo.checkRateLimit(`event-order:${ip}`, 5, 60 * 60 * 1000)
    if (!allowed) return jsonError('Demasiadas solicitudes. Intenta más tarde.', 429)
    const body = await readJson(request)
    const result = validateEventOrderInput(body)
    if (result.errors) return json({ errors: result.errors }, 422)
    const { data } = result
    const buyer = await repo.findOrCreateBuyer(data.buyerName, data.buyerEmail)
    try {
      const order = await repo.createEventOrder(buyer.id, data)
      await repo.auditLog('event_order.created', 'order', order.id, 'system', { orderNumber: order.order_number, occasion: data.occasion, guestCount: data.guests.length })
      return json({ orderNumber: order.order_number, status: order.status, priceMxn: order.price_mxn, createdAt: order.created_at }, 201)
    } catch (error) {
      if (error instanceof Error && error.message === 'TEMPLATE_NOT_FOUND') return jsonError('Uno de los minijuegos seleccionados no está disponible', 422)
      throw error
    }
  }

  // GET /api/orders/:orderNumber
  const orderMatch = pathname.match(/^\/api\/orders\/(MCXI-[A-Z0-9-]+)$/i)
  if (method === 'GET' && orderMatch) {
    const order = await repo.getOrderByNumber(orderMatch[1]!)
    if (!order) return jsonError('Pedido no encontrado', 404)

    const template = await repo.getTemplateById(order.template_id)

    const response: Record<string, unknown> = {
      orderNumber: order.order_number,
      status: order.status,
      priceMxn: order.price_mxn,
      gameName: template?.name ?? 'Juego',
      createdAt: order.created_at,
    }

    return json(response)
  }

  // GET /api/gifts/:publicSlug/engine.js
  const giftEngineMatch = pathname.match(/^\/api\/gifts\/([a-zA-Z0-9]+)\/engine\.js$/)
  if (method === 'GET' && giftEngineMatch) {
    const gift = await repo.getGiftByPublicSlug(giftEngineMatch[1]!)
    if (!gift) return jsonError('Regalo no encontrado', 404)
    const order = await repo.getOrderById(gift.order_id)
    if (!order || order.status !== 'activated') return jsonError('Regalo no activado', 409)
    return engineResponse(assets, url, gift.config)
  }

  // GET /api/gifts/:publicSlug
  const giftMatch = pathname.match(/^\/api\/gifts\/([a-zA-Z0-9]+)$/)
  if (method === 'GET' && giftMatch && !pathname.includes('/manage/') && !pathname.includes('/export/')) {
    const gift = await repo.getGiftByPublicSlug(giftMatch[1]!)
    if (!gift) return jsonError('Regalo no encontrado', 404)

    await repo.incrementPlayCount(gift.id)

    const order = await repo.getOrderById(gift.order_id)
    const template = order ? await repo.getTemplateById(order.template_id) : null

    return json({
      config: JSON.parse(gift.config),
      playCount: gift.play_count + 1,
      gameType: template?.game_type ?? 'catch-hearts',
    })
  }

  // GET /api/gifts/manage/:buyerToken/engine.js
  const manageEngineMatch = pathname.match(/^\/api\/gifts\/manage\/([a-zA-Z0-9]+)\/engine\.js$/)
  if (method === 'GET' && manageEngineMatch) {
    const gift = await repo.getGiftByBuyerToken(manageEngineMatch[1]!)
    if (!gift || !gift.active) return jsonError('Regalo no encontrado', 404)
    const order = await repo.getOrderById(gift.order_id)
    if (!order || order.status !== 'activated') return jsonError('Regalo no activado', 409)
    return engineResponse(assets, url, gift.config)
  }

  // GET /api/gifts/manage/:buyerToken
  const manageMatch = pathname.match(/^\/api\/gifts\/manage\/([a-zA-Z0-9]+)$/)
  if (method === 'GET' && manageMatch) {
    const gift = await repo.getGiftByBuyerToken(manageMatch[1]!)
    if (!gift) return jsonError('Regalo no encontrado', 404)

    const order = await repo.getOrderById(gift.order_id)
    const template = order ? await repo.getTemplateById(order.template_id) : null

    return json({
      publicSlug: gift.public_slug,
      config: JSON.parse(gift.config),
      playCount: gift.play_count,
      active: Boolean(gift.active),
      gameName: template?.name ?? 'Juego',
      gameType: template?.game_type ?? 'catch-hearts',
      orderNumber: order?.order_number,
      createdAt: gift.created_at,
    })
  }

  // PATCH /api/gifts/manage/:buyerToken/deactivate
  const deactivateMatch = pathname.match(/^\/api\/gifts\/manage\/([a-zA-Z0-9]+)\/deactivate$/)
  if (method === 'PATCH' && deactivateMatch) {
    const gift = await repo.getGiftByBuyerToken(deactivateMatch[1]!)
    if (!gift) return jsonError('Regalo no encontrado', 404)
    if (!gift.active) return jsonError('El regalo ya está desactivado', 400)

    await repo.deactivateGift(gift.id)
    await repo.auditLog('gift.deactivated', 'gift', gift.id, 'buyer')
    return json({ ok: true })
  }

  return null
}

async function handleStripeWebhook(request: Request, repo: Repo, webhookSecret?: string): Promise<Response> {
  if (!webhookSecret) return jsonError('Stripe no está configurado', 503)
  const signature = request.headers.get('Stripe-Signature')
  const payload = await request.text()
  if (!signature || !(await verifyStripeSignature(payload, signature, webhookSecret))) {
    return jsonError('Firma Stripe inválida', 400)
  }

  let event: { id?: string; type?: string; data?: { object?: { metadata?: { order_id?: string }; payment_intent?: string | null } } }
  try { event = JSON.parse(payload) } catch { return jsonError('Evento inválido', 400) }
  if (!event.id || !event.type) return jsonError('Evento inválido', 400)
  if (event.type === 'checkout.session.completed') {
    const object = event.data?.object
    const orderId = object?.metadata?.order_id
    if (orderId) {
      const result = await repo.processStripePayment(event.id, event.type, orderId, object?.payment_intent ?? '')
      if (result.duplicate) return json({ received: true, duplicate: true })
      if (result.paid) await repo.auditLog('payment.confirmed', 'order', orderId, 'stripe', { eventId: event.id })
    }
  }
  return json({ received: true })
}

async function verifyStripeSignature(payload: string, header: string, secret: string): Promise<boolean> {
  const values = new Map<string, string[]>()
  for (const part of header.split(',')) {
    const [key, value] = part.split('=', 2)
    if (key && value) values.set(key, [...(values.get(key) ?? []), value])
  }
  const timestamp = values.get('t')?.[0]
  const signatures = values.get('v1') ?? []
  if (!timestamp || signatures.length === 0 || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const digest = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${timestamp}.${payload}`))
  const expected = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
  return signatures.some((signature) => {
    if (signature.length !== expected.length) return false
    let difference = 0
    for (let index = 0; index < expected.length; index++) difference |= signature.charCodeAt(index) ^ expected.charCodeAt(index)
    return difference === 0
  })
}
