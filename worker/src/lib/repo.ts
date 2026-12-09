import { ulid, generateOrderNumber, generatePublicSlug, generateBuyerToken } from './ulid'
import type { EventOrderInput, PersonalizationInput } from './validate'

export interface Template {
  id: string
  slug: string
  name: string
  description: string
  price_mxn: number
  active: number
  game_type: string
  default_config: string
  created_at: string
  updated_at: string
}

export interface Order {
  id: string
  order_number: string
  buyer_id: string
  template_id: string
  personalization: string
  price_mxn: number
  status: string
  payment_date: string | null
  payment_note: string | null
  created_at: string
  updated_at: string
  order_kind?: string
  occasion?: string | null
  duration_key?: string | null
  shared_message?: string | null
  cover_image?: string | null
}

export interface Gift {
  id: string
  order_id: string
  order_item_id?: string | null
  public_slug: string
  buyer_token: string
  config: string
  active: number
  play_count: number
  created_at: string
  updated_at: string
}

export interface OrderItem {
  id: string
  order_id: string
  template_id: string
  recipient_name: string
  icon: string
  personalization: string
  created_at: string
}

export interface Buyer {
  id: string
  name: string
  email: string
  created_at: string
}

export class Repo {
  private db: D1Database
  constructor(db: D1Database) {
    this.db = db
  }

  async listActiveTemplates(): Promise<Template[]> {
    const r = await this.db.prepare('SELECT * FROM templates WHERE active = 1 ORDER BY created_at').all<Template>()
    return r.results
  }

  async getTemplateBySlug(slug: string): Promise<Template | null> {
    return this.db.prepare('SELECT * FROM templates WHERE slug = ?').bind(slug).first<Template>()
  }

  async getTemplateById(id: string): Promise<Template | null> {
    return this.db.prepare('SELECT * FROM templates WHERE id = ?').bind(id).first<Template>()
  }

  async findOrCreateBuyer(name: string, email: string): Promise<Buyer> {
    const id = ulid()
    const now = new Date().toISOString()
    await this.db
      .prepare('INSERT INTO buyers (id, name, email, created_at) VALUES (?, ?, ?, ?)')
      .bind(id, name, email, now)
      .run()
    return { id, name, email, created_at: now }
  }

  async createOrder(
    buyerId: string,
    templateId: string,
    personalization: PersonalizationInput,
    priceMxn: number,
    gameType: string,
  ): Promise<Order> {
    const id = ulid()
    const orderNumber = generateOrderNumber()
    const now = new Date().toISOString()
    const persJson = JSON.stringify({ ...personalization, gameType })

    await this.db
      .prepare(
        `INSERT INTO orders (id, order_number, buyer_id, template_id, personalization, price_mxn, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
      )
      .bind(id, orderNumber, buyerId, templateId, persJson, priceMxn, now, now)
      .run()

    return {
      id, order_number: orderNumber, buyer_id: buyerId, template_id: templateId,
      personalization: persJson, price_mxn: priceMxn, status: 'pending',
      payment_date: null, payment_note: null, created_at: now, updated_at: now,
    }
  }

  async createEventOrder(buyerId: string, input: EventOrderInput): Promise<Order> {
    const templates = await Promise.all(input.guests.map((guest) => this.getTemplateBySlug(guest.gameSlug)))
    if (templates.some((template) => !template || !template.active)) throw new Error('TEMPLATE_NOT_FOUND')
    const durationMultiplier = input.duration === 'quick' ? 1 : input.duration === 'standard' ? 1.35 : 1.8
    const discount = input.guests.length >= 25 ? 0.25 : input.guests.length >= 10 ? 0.18 : input.guests.length >= 5 ? 0.1 : 0
    const priceMxn = Math.round(templates.reduce((sum, template) => sum + (template?.price_mxn ?? 0), 0) * durationMultiplier * (1 - discount))
    const id = ulid()
    const orderNumber = generateOrderNumber()
    const now = new Date().toISOString()
    const first = input.guests[0]!
    const firstPersonalization: PersonalizationInput = {
      recipientName: first.name,
      senderName: input.buyerName,
      dedication: input.sharedMessage,
      theme: input.occasion === 'romantic' ? 'romantic' : input.occasion === 'birthday' ? 'birthday' : 'friendship',
      primaryColor: '#e879f9',
      secondaryColor: '#8b5cf6',
      difficulty: 'easy',
      gameType: templates[0]!.game_type,
      eventTitle: input.eventTitle,
      eventDate: input.eventDate,
      eventTime: input.eventTime,
      eventLocation: input.eventLocation,
      eventMapUrl: input.eventMapUrl,
      eventOccasion: input.occasion,
      durationKey: input.duration,
    }
    const orderItems = input.guests.map((guest, index) => ({ id: ulid(), guest, template: templates[index]! }))
    const statements: D1PreparedStatement[] = [this.db.prepare(
      `INSERT INTO orders (id, order_number, buyer_id, template_id, personalization, price_mxn, status, order_kind, occasion, duration_key, shared_message, cover_image, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'pending', 'event', ?, ?, ?, ?, ?, ?)`,
    ).bind(id, orderNumber, buyerId, templates[0]!.id, JSON.stringify(firstPersonalization), priceMxn, input.occasion, input.duration, input.sharedMessage, input.coverImage || null, now, now)]
    orderItems.forEach(({ id: itemId, guest, template }) => {
      const personalization: PersonalizationInput = { ...firstPersonalization, recipientName: guest.name, gameType: template.game_type }
      statements.push(this.db.prepare(
        `INSERT INTO order_items (id, order_id, template_id, recipient_name, icon, personalization, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ).bind(itemId, id, template.id, guest.name, guest.icon, JSON.stringify(personalization), now))
    })
    await this.db.batch(statements)
    return { id, order_number: orderNumber, buyer_id: buyerId, template_id: templates[0]!.id, personalization: JSON.stringify(firstPersonalization), price_mxn: priceMxn, status: 'pending', payment_date: null, payment_note: null, created_at: now, updated_at: now, order_kind: 'event', occasion: input.occasion, duration_key: input.duration, shared_message: input.sharedMessage, cover_image: input.coverImage || null }
  }

  async getOrderByNumber(orderNumber: string): Promise<Order | null> {
    return this.db.prepare('SELECT * FROM orders WHERE order_number = ?').bind(orderNumber).first<Order>()
  }

  async setStripeCheckoutSession(orderId: string, sessionId: string): Promise<boolean> {
    const result = await this.db.prepare(
      `UPDATE orders SET stripe_checkout_session_id = ?, updated_at = ?
       WHERE id = ? AND status = 'pending' AND stripe_checkout_session_id IS NULL`,
    ).bind(sessionId, new Date().toISOString(), orderId).run()
    return result.meta.changes === 1
  }

  async processStripePayment(eventId: string, eventType: string, orderId: string, paymentIntentId: string): Promise<{ duplicate: boolean; paid: boolean }> {
    const now = new Date().toISOString()
    const results = await this.db.batch([
      this.db.prepare(
        'INSERT OR IGNORE INTO stripe_events (event_id, event_type, received_at) VALUES (?, ?, ?)',
      ).bind(eventId, eventType, now),
      this.db.prepare(
        `UPDATE orders SET status = 'paid', payment_date = ?, payment_note = ?,
         stripe_payment_intent_id = ?, updated_at = ?
         WHERE id = ? AND status = 'pending'`,
      ).bind(now, `stripe:${eventId}`, paymentIntentId, now, orderId),
    ])
    return { duplicate: results[0]!.meta.changes !== 1, paid: results[1]!.meta.changes === 1 }
  }

  async getOrderById(id: string): Promise<Order | null> {
    return this.db.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first<Order>()
  }

  async listOrderItems(orderId: string): Promise<OrderItem[]> {
    const result = await this.db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY created_at, id').bind(orderId).all<OrderItem>()
    return result.results
  }

  async listOrders(status?: string): Promise<Order[]> {
    if (status) {
      const r = await this.db.prepare('SELECT * FROM orders WHERE status = ? ORDER BY created_at DESC').bind(status).all<Order>()
      return r.results
    }
    const r = await this.db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all<Order>()
    return r.results
  }

  async updateOrderStatus(id: string, status: string, extra?: { payment_date?: string; payment_note?: string }): Promise<void> {
    const now = new Date().toISOString()
    await this.db
      .prepare('UPDATE orders SET status = ?, payment_date = COALESCE(?, payment_date), payment_note = COALESCE(?, payment_note), updated_at = ? WHERE id = ?')
      .bind(status, extra?.payment_date ?? null, extra?.payment_note ?? null, now, id)
      .run()
  }

  async confirmPaymentAtomically(id: string, paymentDate: string, paymentNote?: string): Promise<boolean> {
    const result = await this.db.prepare(
      `UPDATE orders SET status = 'paid', payment_date = ?, payment_note = ?, updated_at = ?
       WHERE id = ? AND status = 'pending'`,
    ).bind(paymentDate, paymentNote ?? null, new Date().toISOString(), id).run()
    return result.meta.changes === 1
  }

  async cancelOrderAtomically(id: string): Promise<boolean> {
    const now = new Date().toISOString()
    const results = await this.db.batch([
      this.db.prepare(
        `UPDATE orders SET status = 'cancelled', updated_at = ?
         WHERE id = ? AND status IN ('pending', 'paid', 'activated')`,
      ).bind(now, id),
      this.db.prepare(
        `UPDATE gifts SET active = 0, updated_at = ?
         WHERE order_id = ? AND active = 1`,
      ).bind(now, id),
    ])
    return results[0]?.meta.changes === 1
  }

  async createGift(orderId: string, config: PersonalizationInput): Promise<Gift> {
    const id = ulid()
    const publicSlug = generatePublicSlug()
    const buyerToken = generateBuyerToken()
    const now = new Date().toISOString()
    const configJson = JSON.stringify(config)

    await this.db
      .prepare(
        `INSERT INTO gifts (id, order_id, public_slug, buyer_token, config, active, play_count, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 1, 0, ?, ?)`,
      )
      .bind(id, orderId, publicSlug, buyerToken, configJson, now, now)
      .run()

    return {
      id, order_id: orderId, public_slug: publicSlug, buyer_token: buyerToken,
      config: configJson, active: 1, play_count: 0, created_at: now, updated_at: now,
    }
  }

  async createPromotionalGift(template: Template, config: PersonalizationInput): Promise<{ order: Order; gift: Gift }> {
    const buyerId = ulid()
    const orderId = ulid()
    const giftId = ulid()
    const orderNumber = generateOrderNumber()
    const publicSlug = generatePublicSlug()
    const buyerToken = generateBuyerToken()
    const now = new Date().toISOString()
    const finalConfig: PersonalizationInput = { ...config, gameType: template.game_type }
    const configJson = JSON.stringify(finalConfig)
    const statements: D1PreparedStatement[] = [
      this.db.prepare('INSERT INTO buyers (id, name, email, created_at) VALUES (?, ?, ?, ?)')
        .bind(buyerId, 'MCXI Play · Promoción', 'promos@mcxi.dev', now),
      this.db.prepare(
        `INSERT INTO orders (id, order_number, buyer_id, template_id, personalization, price_mxn, status, payment_note, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 0, 'activated', 'Regalo promocional: no requiere pago', ?, ?)`,
      ).bind(orderId, orderNumber, buyerId, template.id, configJson, now, now),
      this.db.prepare(
        `INSERT INTO gifts (id, order_id, public_slug, buyer_token, config, active, play_count, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 1, 0, ?, ?)`,
      ).bind(giftId, orderId, publicSlug, buyerToken, configJson, now, now),
      this.db.prepare(
        `INSERT INTO audit_log (id, action, entity_type, entity_id, details, performed_by, created_at)
         VALUES (?, 'gift.promotional_created', 'gift', ?, ?, 'admin', ?)`,
      ).bind(ulid(), giftId, JSON.stringify({ orderNumber, templateSlug: template.slug, publicSlug }), now),
    ]
    await this.db.batch(statements)
    return {
      order: {
        id: orderId, order_number: orderNumber, buyer_id: buyerId, template_id: template.id,
        personalization: configJson, price_mxn: 0, status: 'activated', payment_date: null,
        payment_note: 'Regalo promocional: no requiere pago', created_at: now, updated_at: now,
      },
      gift: {
        id: giftId, order_id: orderId, public_slug: publicSlug, buyer_token: buyerToken,
        config: configJson, active: 1, play_count: 0, created_at: now, updated_at: now,
      },
    }
  }

  async activateOrderAtomically(orderId: string, config: PersonalizationInput): Promise<Gift> {
    const id = ulid()
    const publicSlug = generatePublicSlug()
    const buyerToken = generateBuyerToken()
    const now = new Date().toISOString()
    const configJson = JSON.stringify(config)
    const auditId = ulid()

    const results = await this.db.batch([
      this.db.prepare(
        `UPDATE orders SET status = 'activated', updated_at = ? WHERE id = ? AND status = 'paid'`,
      ).bind(now, orderId),
      this.db.prepare(
        `INSERT INTO gifts (id, order_id, public_slug, buyer_token, config, active, play_count, created_at, updated_at)
         SELECT ?, ?, ?, ?, ?, 1, 0, ?, ? FROM orders WHERE id = ? AND status = 'activated'`,
      ).bind(id, orderId, publicSlug, buyerToken, configJson, now, now, orderId),
      this.db.prepare(
        `INSERT INTO audit_log (id, action, entity_type, entity_id, details, performed_by, created_at)
         SELECT ?, 'gift.activated', 'order', ?, ?, 'admin', ?
         WHERE EXISTS (SELECT 1 FROM gifts WHERE id = ?)`,
      ).bind(auditId, orderId, JSON.stringify({ giftId: id, publicSlug }), now, id),
    ])

    if (results[0]?.meta.changes !== 1 || results[1]?.meta.changes !== 1) {
      throw new Error('ORDER_STATE_CONFLICT')
    }

    return {
      id, order_id: orderId, public_slug: publicSlug, buyer_token: buyerToken,
      config: configJson, active: 1, play_count: 0, created_at: now, updated_at: now,
    }
  }

  async activateEventOrderAtomically(orderId: string, items: OrderItem[]): Promise<Gift[]> {
    if (items.length === 0) throw new Error('EVENT_ITEMS_MISSING')
    const now = new Date().toISOString()
    const gifts = items.map((item) => {
      const parsed = JSON.parse(item.personalization) as PersonalizationInput
      return {
        id: ulid(), orderId, orderItemId: item.id, publicSlug: generatePublicSlug(),
        buyerToken: generateBuyerToken(), config: JSON.stringify(parsed),
      }
    })
    const statements: D1PreparedStatement[] = [this.db.prepare(
      `UPDATE orders SET status = 'activated', updated_at = ? WHERE id = ? AND status = 'paid'`,
    ).bind(now, orderId)]

    for (const gift of gifts) {
      statements.push(this.db.prepare(
        `INSERT INTO gifts (id, order_id, order_item_id, public_slug, buyer_token, config, active, play_count, created_at, updated_at)
         SELECT ?, ?, ?, ?, ?, ?, 1, 0, ?, ?
         WHERE EXISTS (SELECT 1 FROM orders WHERE id = ? AND status = 'activated')`,
      ).bind(gift.id, orderId, gift.orderItemId, gift.publicSlug, gift.buyerToken, gift.config, now, now, orderId))
    }
    statements.push(this.db.prepare(
      `INSERT INTO audit_log (id, action, entity_type, entity_id, details, performed_by, created_at)
       VALUES (?, 'event.gifts.activated', 'order', ?, ?, 'admin', ?)`,
    ).bind(ulid(), orderId, JSON.stringify({ giftCount: gifts.length, giftIds: gifts.map((gift) => gift.id) }), now))

    const results = await this.db.batch(statements)
    const update = results[0]
    const inserts = results.slice(1, 1 + gifts.length)
    if (update?.meta.changes !== 1 || inserts.some((result) => result.meta.changes !== 1)) {
      throw new Error('ORDER_STATE_CONFLICT')
    }
    return gifts.map((gift) => ({
      id: gift.id, order_id: orderId, order_item_id: gift.orderItemId,
      public_slug: gift.publicSlug, buyer_token: gift.buyerToken,
      config: gift.config, active: 1, play_count: 0, created_at: now, updated_at: now,
    }))
  }

  async getGiftByPublicSlug(slug: string): Promise<Gift | null> {
    return this.db.prepare('SELECT * FROM gifts WHERE public_slug = ? AND active = 1').bind(slug).first<Gift>()
  }

  async getGiftByBuyerToken(token: string): Promise<Gift | null> {
    return this.db.prepare('SELECT * FROM gifts WHERE buyer_token = ?').bind(token).first<Gift>()
  }

  async getGiftByOrderId(orderId: string): Promise<Gift | null> {
    return this.db.prepare('SELECT * FROM gifts WHERE order_id = ?').bind(orderId).first<Gift>()
  }

  async getGiftsByOrderId(orderId: string): Promise<Gift[]> {
    const result = await this.db.prepare('SELECT * FROM gifts WHERE order_id = ? ORDER BY created_at, id').bind(orderId).all<Gift>()
    return result.results
  }

  async deactivateGift(giftId: string): Promise<void> {
    await this.db.prepare('UPDATE gifts SET active = 0, updated_at = ? WHERE id = ?')
      .bind(new Date().toISOString(), giftId).run()
  }

  async setGiftActive(giftId: string, active: boolean): Promise<boolean> {
    const result = await this.db.prepare(
      `UPDATE gifts SET active = ?, updated_at = ?
       WHERE id = ? AND (? = 0 OR EXISTS (
         SELECT 1 FROM orders WHERE orders.id = gifts.order_id AND orders.status = 'activated'
       ))`,
    ).bind(active ? 1 : 0, new Date().toISOString(), giftId, active ? 1 : 0).run()
    return result.meta.changes === 1
  }

  async rotateBuyerToken(giftId: string): Promise<Gift | null> {
    const token = generateBuyerToken()
    const result = await this.db.prepare('UPDATE gifts SET buyer_token = ?, updated_at = ? WHERE id = ?')
      .bind(token, new Date().toISOString(), giftId).run()
    if (result.meta.changes !== 1) return null
    return this.db.prepare('SELECT * FROM gifts WHERE id = ?').bind(giftId).first<Gift>()
  }

  async incrementPlayCount(giftId: string): Promise<void> {
    await this.db.prepare('UPDATE gifts SET play_count = play_count + 1, updated_at = ? WHERE id = ?')
      .bind(new Date().toISOString(), giftId).run()
  }

  async auditLog(action: string, entityType: string, entityId: string, performedBy: string, details?: unknown): Promise<void> {
    const id = ulid()
    const now = new Date().toISOString()
    await this.db
      .prepare('INSERT INTO audit_log (id, action, entity_type, entity_id, details, performed_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(id, action, entityType, entityId, details ? JSON.stringify(details) : null, performedBy, now)
      .run()
  }

  async getStats(): Promise<{ totalOrders: number; pending: number; paid: number; activated: number; cancelled: number; totalRevenue: number; totalGifts: number; totalPlays: number }> {
    const orders = await this.db.prepare(
      `SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) as paid,
        SUM(CASE WHEN status = 'activated' THEN 1 ELSE 0 END) as activated,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled,
        SUM(CASE WHEN status IN ('paid','activated') THEN price_mxn ELSE 0 END) as revenue
      FROM orders`
    ).first<{ total: number; pending: number; paid: number; activated: number; cancelled: number; revenue: number }>()

    const gifts = await this.db.prepare(
      'SELECT COUNT(*) as total, SUM(play_count) as plays FROM gifts'
    ).first<{ total: number; plays: number }>()

    return {
      totalOrders: orders?.total ?? 0,
      pending: orders?.pending ?? 0,
      paid: orders?.paid ?? 0,
      activated: orders?.activated ?? 0,
      cancelled: orders?.cancelled ?? 0,
      totalRevenue: orders?.revenue ?? 0,
      totalGifts: gifts?.total ?? 0,
      totalPlays: gifts?.plays ?? 0,
    }
  }

  async listOrdersAdmin(status?: string, search?: string): Promise<Order[]> {
    let sql = 'SELECT o.*, b.name as buyer_name, b.email as buyer_email FROM orders o JOIN buyers b ON o.buyer_id = b.id'
    const conditions: string[] = []
    const bindings: string[] = []

    if (status) {
      conditions.push('o.status = ?')
      bindings.push(status)
    }
    if (search) {
      conditions.push('(o.order_number LIKE ? OR b.name LIKE ? OR b.email LIKE ?)')
      const like = `%${search}%`
      bindings.push(like, like, like)
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ')
    }
    sql += ' ORDER BY o.created_at DESC LIMIT 100'

    const stmt = this.db.prepare(sql)
    const r = await (bindings.length > 0 ? stmt.bind(...bindings) : stmt).all<Order>()
    return r.results
  }

  async getBuyerById(id: string): Promise<Buyer | null> {
    return this.db.prepare('SELECT * FROM buyers WHERE id = ?').bind(id).first<Buyer>()
  }

  async listAllTemplates(): Promise<Template[]> {
    const r = await this.db.prepare('SELECT * FROM templates ORDER BY created_at').all<Template>()
    return r.results
  }

  async updateTemplate(id: string, updates: Record<string, unknown>): Promise<void> {
    const sets: string[] = []
    const vals: unknown[] = []
    for (const [key, val] of Object.entries(updates)) {
      if (['price_mxn', 'active', 'name', 'description'].includes(key)) {
        sets.push(`${key} = ?`)
        vals.push(val)
      }
    }
    if (sets.length === 0) return
    sets.push('updated_at = ?')
    vals.push(new Date().toISOString())
    vals.push(id)
    await this.db.prepare(`UPDATE templates SET ${sets.join(', ')} WHERE id = ?`).bind(...vals).run()
  }

  async listAuditLog(limit: number): Promise<unknown[]> {
    const r = await this.db.prepare('SELECT * FROM audit_log ORDER BY created_at DESC LIMIT ?').bind(limit).all()
    return r.results
  }

  async checkRateLimit(key: string, maxAttempts: number, windowMs: number): Promise<boolean> {
    const now = Date.now()
    const resetAt = now + windowMs
    const result = await this.db.prepare(
      `INSERT INTO rate_limits (key, count, reset_at) VALUES (?, 1, ?)
       ON CONFLICT(key) DO UPDATE SET
         count = CASE WHEN rate_limits.reset_at <= ? THEN 1 ELSE rate_limits.count + 1 END,
         reset_at = CASE WHEN rate_limits.reset_at <= ? THEN ? ELSE rate_limits.reset_at END
       RETURNING count`,
    ).bind(key, resetAt, now, now, resetAt).first<{ count: number }>()
    return Boolean(result && result.count <= maxAttempts)
  }
}
