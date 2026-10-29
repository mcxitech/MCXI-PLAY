import { ulid, generateOrderNumber, generatePublicSlug, generateBuyerToken } from './ulid'
import type { PersonalizationInput } from './validate'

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
}

export interface Gift {
  id: string
  order_id: string
  public_slug: string
  buyer_token: string
  config: string
  active: number
  play_count: number
  created_at: string
  updated_at: string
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
    const existing = await this.db.prepare('SELECT * FROM buyers WHERE email = ? LIMIT 1').bind(email).first<Buyer>()
    if (existing) {
      if (existing.name !== name) {
        await this.db.prepare('UPDATE buyers SET name = ? WHERE id = ?').bind(name, existing.id).run()
        existing.name = name
      }
      return existing
    }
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
  ): Promise<Order> {
    const id = ulid()
    const orderNumber = generateOrderNumber()
    const now = new Date().toISOString()
    const persJson = JSON.stringify(personalization)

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

  async getOrderByNumber(orderNumber: string): Promise<Order | null> {
    return this.db.prepare('SELECT * FROM orders WHERE order_number = ?').bind(orderNumber).first<Order>()
  }

  async getOrderById(id: string): Promise<Order | null> {
    return this.db.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first<Order>()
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

  async getGiftByPublicSlug(slug: string): Promise<Gift | null> {
    return this.db.prepare('SELECT * FROM gifts WHERE public_slug = ? AND active = 1').bind(slug).first<Gift>()
  }

  async getGiftByBuyerToken(token: string): Promise<Gift | null> {
    return this.db.prepare('SELECT * FROM gifts WHERE buyer_token = ?').bind(token).first<Gift>()
  }

  async getGiftByOrderId(orderId: string): Promise<Gift | null> {
    return this.db.prepare('SELECT * FROM gifts WHERE order_id = ?').bind(orderId).first<Gift>()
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
}
