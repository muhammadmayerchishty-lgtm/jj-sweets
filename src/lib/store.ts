import {settings} from '../config/storeSettings'
import { brand } from '../config/brand'
import { products } from '../data/products'

export interface CartItem { slug: string; size: string; qty: number; message?: string }
const key = 'jj-cart'
const listeners = new Set<() => void>()
const priceOf = (slug: string, size: string) => products.find(product => product.slug === slug)?.sizes.find(option => option.label === size)?.price
const validQty = (qty: number) => Number.isSafeInteger(qty) && qty > 0
let cart: CartItem[] = []
let promoApplied = false

try {
  const saved = JSON.parse(localStorage.getItem(key) ?? '[]') as unknown
  if (Array.isArray(saved)) {
    cart = saved.filter(item => item && typeof item.slug === 'string' && typeof item.size === 'string' && validQty(item.qty) && priceOf(item.slug, item.size) !== undefined).map(item => ({
      slug: item.slug, size: item.size, qty: item.qty,
      ...(typeof item.message === 'string' && item.message.trim() ? { message: item.message.trim().slice(0, 30) } : {}),
    }))
  }
} catch {
  // An unavailable or invalid saved cart starts empty.
}

const sameLine = (item: CartItem, slug: string, size: string, message: string) => item.slug === slug && item.size === size && (item.message ?? '') === message

function publish() {
  try { localStorage.setItem(key, JSON.stringify(cart)) } catch { /* In-memory cart remains usable. */ }
  for (const listener of listeners) {
    try { listener() } catch (error) { console.warn('Cart listener failed', error) }
  }
}

export function getCart(): CartItem[] {
  return cart.map(item => ({ ...item }))
}

export function add(slug: string, size: string, qty = 1, message = '') {
  message = message.trim().slice(0, 30)
  const existing = cart.find(item => sameLine(item, slug, size, message))
  if (validQty(qty)) setQty(slug, size, (existing?.qty ?? 0) + qty, message)
}

export function remove(slug: string, size: string, message = '') {
  cart = cart.filter(item => !sameLine(item, slug, size, message))
  if (!cart.length) promoApplied = false
  publish()
}

export function setQty(slug: string, size: string, qty: number, message = '') {
  if (qty === 0) return remove(slug, size, message)
  if (!validQty(qty) || priceOf(slug, size) === undefined) return
  message = message.trim().slice(0, 30)
  const existing = cart.find(item => sameLine(item, slug, size, message))
  if (existing) existing.qty = qty
  else cart.push({ slug, size, qty, ...(message ? { message } : {}) })
  publish()
}

export function clear() {
  cart = []
  promoApplied = false
  publish()
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function applyPromo(code: string): boolean {
  promoApplied = code.trim().toUpperCase() === brand.promo.code
  publish()
  return promoApplied
}

export function totals() {
  const subtotal = cart.reduce((sum, item) => sum + (priceOf(item.slug, item.size) ?? 0) * item.qty, 0)
  const delivery = subtotal > 0 && subtotal < settings().freeOver ? settings().fee : 0
  const promo = promoApplied ? Math.round(subtotal * brand.promo.percent / 100) : 0
  const count = cart.reduce((sum, item) => sum + item.qty, 0)
  return { subtotal, delivery, promo, total: subtotal + delivery - promo, count }
}

export const store = { getCart, add, remove, setQty, clear, subscribe, applyPromo, totals }
