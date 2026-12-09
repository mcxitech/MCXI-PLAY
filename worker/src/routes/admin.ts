import { Repo } from '../lib/repo'
import { json, jsonError, readJson } from '../lib/json'
import { verifyPassword, createSessionCookie, clearSessionCookie, isAuthenticated } from '../lib/auth'
import { validatePersonalization, type PersonalizationInput } from '../lib/validate'
import { engineResponse } from '../lib/engine'

const MAX_LOGIN_ATTEMPTS = 5
const LOGIN_WINDOW_MS = 15 * 60 * 1000 // 15 minutes

export async function handleAdminRoutes(
  request: Request,
  url: URL,
  repo: Repo,
  adminPasswordHash: string | undefined,
  assets: Fetcher,
): Promise<Response | null> {
  const { pathname } = url
  const method = request.method

  if (!pathname.startsWith('/api/admin/')) return null

  // Login — no auth required
  if (method === 'POST' && pathname === '/api/admin/login') {
    if (!adminPasswordHash) return jsonError('Admin no configurado', 503)

    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown'
    const allowed = await repo.checkRateLimit(`login:${ip}`, MAX_LOGIN_ATTEMPTS, LOGIN_WINDOW_MS)
    if (!allowed) return jsonError('Demasiados intentos. Espera 15 minutos.', 429)

    const body = (await readJson(request)) as Record<string, unknown> | null
    const password = typeof body?.['password'] === 'string' ? body['password'] : ''
    if (!password) return jsonError('Contraseña requerida', 400)

    const valid = await verifyPassword(password, adminPasswordHash)
    if (!valid) return jsonError('Contraseña incorrecta', 401)

    const secure = url.protocol === 'https:'
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Set-Cookie': await createSessionCookie(secure, adminPasswordHash),
      },
    })
  }

  // All other admin routes require auth
  if (!adminPasswordHash || !(await isAuthenticated(request, adminPasswordHash))) {
    return jsonError('No autorizado', 401)
  }

  // POST /api/admin/logout
  if (method === 'POST' && pathname === '/api/admin/logout') {
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Set-Cookie': clearSessionCookie(),
      },
    })
  }

  // GET /api/admin/stats
  if (method === 'GET' && pathname === '/api/admin/stats') {
    const stats = await repo.getStats()
    return json(stats)
  }

  // GET /api/admin/orders?status=...
  if (method === 'GET' && pathname === '/api/admin/orders') {
    const status = url.searchParams.get('status') || undefined
    const search = url.searchParams.get('q') || undefined
    const orders = await repo.listOrdersAdmin(status, search)
    return json(orders)
  }

  // GET /api/admin/orders/:id/engine.js
  const orderEngineMatch = pathname.match(/^\/api\/admin\/orders\/([A-Z0-9]+)\/engine\.js$/i)
  if (method === 'GET' && orderEngineMatch) {
    const order = await repo.getOrderById(orderEngineMatch[1]!)
    if (!order) return jsonError('Pedido no encontrado', 404)
    if (order.status !== 'activated') return jsonError('El pedido no está activado', 409)
    const gift = await repo.getGiftByOrderId(order.id)
    if (!gift) return jsonError('Regalo no encontrado', 404)
    return engineResponse(assets, url, gift.config)
  }

  // GET /api/admin/orders/:id
  const orderDetailMatch = pathname.match(/^\/api\/admin\/orders\/([A-Z0-9]+)$/i)
  if (method === 'GET' && orderDetailMatch) {
    const order = await repo.getOrderById(orderDetailMatch[1]!)
    if (!order) return jsonError('Pedido no encontrado', 404)
    const buyer = await repo.getBuyerById(order.buyer_id)
    const gift = await repo.getGiftByOrderId(order.id)
    const gifts = await repo.getGiftsByOrderId(order.id)
    const template = await repo.getTemplateById(order.template_id)
    return json({
      ...order,
      personalization: JSON.parse(order.personalization),
      buyer: buyer ? { name: buyer.name, email: buyer.email } : null,
      gift: gift ? { publicSlug: gift.public_slug, buyerToken: gift.buyer_token, playCount: gift.play_count, active: Boolean(gift.active) } : null,
      gifts: gifts.map((item) => ({ publicSlug: item.public_slug, buyerToken: item.buyer_token, orderItemId: item.order_item_id, playCount: item.play_count, active: Boolean(item.active), config: JSON.parse(item.config) })),
      templateName: template?.name,
      gameType: template?.game_type ?? 'catch-hearts',
    })
  }

  // PATCH /api/admin/orders/:id/pay
  const payMatch = pathname.match(/^\/api\/admin\/orders\/([A-Z0-9]+)\/pay$/i)
  if (method === 'PATCH' && payMatch) {
    const order = await repo.getOrderById(payMatch[1]!)
    if (!order) return jsonError('Pedido no encontrado', 404)
    const body = (await readJson(request)) as Record<string, unknown> | null
    const note = typeof body?.['paymentNote'] === 'string' ? body['paymentNote'].slice(0, 200) : undefined

    const changed = await repo.confirmPaymentAtomically(order.id, new Date().toISOString(), note)
    if (!changed) return jsonError('El pedido cambió de estado; recarga e inténtalo de nuevo', 409)
    await repo.auditLog('payment.confirmed', 'order', order.id, 'admin', { note })
    return json({ ok: true, status: 'paid' })
  }

  // PATCH /api/admin/orders/:id/activate
  const activateMatch = pathname.match(/^\/api\/admin\/orders\/([A-Z0-9]+)\/activate$/i)
  if (method === 'PATCH' && activateMatch) {
    const order = await repo.getOrderById(activateMatch[1]!)
    if (!order) return jsonError('Pedido no encontrado', 404)
    if (order.status !== 'paid') return jsonError('Solo se pueden activar pedidos pagados', 400)
    let gift
    try {
      if (order.order_kind === 'event') {
        const items = await repo.listOrderItems(order.id)
        const existing = await repo.getGiftsByOrderId(order.id)
        if (existing.length > 0) return jsonError('El pedido ya fue activado', 400)
        const gifts = await repo.activateEventOrderAtomically(order.id, items)
        return json({
          ok: true,
          status: 'activated',
          gifts: gifts.map((item) => ({ publicSlug: item.public_slug, buyerToken: item.buyer_token, orderItemId: item.order_item_id })),
          publicSlug: gifts[0]!.public_slug,
          buyerToken: gifts[0]!.buyer_token,
        })
      }
      const existing = await repo.getGiftByOrderId(order.id)
      if (existing) return jsonError('El regalo ya fue activado', 400)
      const personalization = JSON.parse(order.personalization) as PersonalizationInput
      gift = await repo.activateOrderAtomically(order.id, personalization)
    } catch (error) {
      if (error instanceof Error && error.message === 'ORDER_STATE_CONFLICT') {
        return jsonError('El pedido cambió de estado; recarga e inténtalo de nuevo', 409)
      }
      throw error
    }
    return json({ ok: true, status: 'activated', publicSlug: gift.public_slug, buyerToken: gift.buyer_token })
  }

  // PATCH /api/admin/orders/:id/rotate-token
  const rotateTokenMatch = pathname.match(/^\/api\/admin\/orders\/([A-Z0-9]+)\/rotate-token$/i)
  if (method === 'PATCH' && rotateTokenMatch) {
    const gift = await repo.getGiftByOrderId(rotateTokenMatch[1]!)
    if (!gift) return jsonError('Regalo no encontrado', 404)
    const rotated = await repo.rotateBuyerToken(gift.id)
    if (!rotated) return jsonError('No se pudo rotar el token', 409)
    await repo.auditLog('gift.token_rotated', 'gift', gift.id, 'admin')
    return json({ ok: true, buyerToken: rotated.buyer_token })
  }

  // PATCH /api/admin/orders/:id/gift-access
  const giftAccessMatch = pathname.match(/^\/api\/admin\/orders\/([A-Z0-9]+)\/gift-access$/i)
  if (method === 'PATCH' && giftAccessMatch) {
    const gift = await repo.getGiftByOrderId(giftAccessMatch[1]!)
    if (!gift) return jsonError('Regalo no encontrado', 404)
    const body = (await readJson(request)) as Record<string, unknown> | null
    if (typeof body?.['active'] !== 'boolean') return jsonError('active debe ser booleano', 422)
    const changed = await repo.setGiftActive(gift.id, body['active'])
    if (!changed) return jsonError('No se pudo cambiar el acceso', 409)
    await repo.auditLog(body['active'] ? 'gift.activated' : 'gift.deactivated', 'gift', gift.id, 'admin')
    return json({ ok: true, active: body['active'] })
  }

  // PATCH /api/admin/orders/:id/cancel
  const cancelMatch = pathname.match(/^\/api\/admin\/orders\/([A-Z0-9]+)\/cancel$/i)
  if (method === 'PATCH' && cancelMatch) {
    const order = await repo.getOrderById(cancelMatch[1]!)
    if (!order) return jsonError('Pedido no encontrado', 404)
    if (order.status === 'cancelled') return jsonError('El pedido ya está cancelado', 400)

    const changed = await repo.cancelOrderAtomically(order.id)
    if (!changed) return jsonError('El pedido cambiÃ³ de estado; recarga e intÃ©ntalo de nuevo', 409)
    const gift = await repo.getGiftByOrderId(order.id)
    if (gift && !gift.active) await repo.auditLog('gift.deactivated', 'gift', gift.id, 'admin', { reason: 'order_cancelled' })
    await repo.auditLog('order.cancelled', 'order', order.id, 'admin')
    return json({ ok: true, status: 'cancelled' })
  }

  // GET /api/admin/templates
  if (method === 'GET' && pathname === '/api/admin/templates') {
    const templates = await repo.listAllTemplates()
    return json(templates)
  }

  // POST /api/admin/promotional-gifts — cortesías y material promocional.
  if (method === 'POST' && pathname === '/api/admin/promotional-gifts') {
    const body = (await readJson(request)) as Record<string, unknown> | null
    const templateSlug = typeof body?.['templateSlug'] === 'string' ? body['templateSlug'].trim() : ''
    const template = templateSlug ? await repo.getTemplateBySlug(templateSlug) : null
    if (!template) return jsonError('Plantilla no encontrada', 404)

    const personalization = validatePersonalization({
      recipientName: body?.['recipientName'],
      senderName: body?.['senderName'],
      dedication: body?.['dedication'],
      theme: body?.['theme'],
      primaryColor: body?.['primaryColor'],
      secondaryColor: body?.['secondaryColor'],
      difficulty: body?.['difficulty'] ?? 'easy',
    })
    if (!personalization) return jsonError('La personalización no es válida', 422)

    const created = await repo.createPromotionalGift(template, personalization)
    return json({
      ok: true,
      orderNumber: created.order.order_number,
      publicSlug: created.gift.public_slug,
      buyerToken: created.gift.buyer_token,
      templateName: template.name,
    }, 201)
  }

  // PATCH /api/admin/templates/:id
  const tplMatch = pathname.match(/^\/api\/admin\/templates\/([A-Z0-9]+)$/i)
  if (method === 'PATCH' && tplMatch) {
    const template = await repo.getTemplateById(tplMatch[1]!)
    if (!template) return jsonError('Plantilla no encontrada', 404)

    const body = (await readJson(request)) as Record<string, unknown> | null
    if (!body) return jsonError('Body requerido', 400)

    const updates: Record<string, unknown> = {}
    if (typeof body['price_mxn'] === 'number' && Number.isSafeInteger(body['price_mxn']) && body['price_mxn'] > 0 && body['price_mxn'] <= 100_000_000) {
      updates['price_mxn'] = body['price_mxn']
    }
    if (typeof body['active'] === 'number' && (body['active'] === 0 || body['active'] === 1)) updates['active'] = body['active']
    if (typeof body['name'] === 'string' && body['name'].length > 0) updates['name'] = body['name'].slice(0, 100)
    if (typeof body['description'] === 'string' && body['description'].length > 0) updates['description'] = body['description'].slice(0, 500)

    if (Object.keys(updates).length === 0) return jsonError('Sin cambios válidos', 400)

    await repo.updateTemplate(template.id, updates)
    await repo.auditLog('template.updated', 'template', template.id, 'admin', updates)
    return json({ ok: true })
  }

  // GET /api/admin/audit
  if (method === 'GET' && pathname === '/api/admin/audit') {
    const logs = await repo.listAuditLog(50)
    return json(logs)
  }

  return null
}
