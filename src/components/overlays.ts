import {settings} from '../config/storeSettings'
import { el } from '../lib/dom'
import { brand } from '../config/brand'
import { copy } from '../config/storefront'
import { products } from '../data/products'
import { money } from '../lib/format'
import { store } from '../lib/store'
import { artwork, button, field, link, productUrl, reduced, stepper } from './shop-ui'

export function overlay(label: string, style: string) {
  const dialog = el('dialog', 'shop-dialog ' + style)
  dialog.setAttribute('aria-label', label)
  const panel = el('section', 'overlay-panel')
  const header = el('header', 'dialog-heading')
  const title = el('h2', '', label)
  const close = () => dialog.close()
  const closeButton = button('×', close, 'icon-button')
  closeButton.setAttribute('aria-label', copy.close)
  header.append(title, closeButton)
  panel.append(header)
  dialog.append(panel)
  let opener: HTMLElement | null = null
  dialog.addEventListener('click', event => { if (event.target === dialog) close() })
  dialog.addEventListener('close', () => {
    const another = document.querySelector('dialog[open]')
    document.body.classList.toggle('dialog-open', Boolean(another))
    if (!another) (opener?.getClientRects().length ? opener : [...document.querySelectorAll<HTMLElement>('.nav-menu, .desktop-search')].find(node => node.getClientRects().length))?.focus()
  })
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return
    const controls = [...dialog.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input:not(:disabled), select, textarea')].filter(node => node.getClientRects().length)
    const first = controls[0]
    const last = controls.at(-1)
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
  })
  return { dialog, panel, title, close, open() {
    if (dialog.open) return
    opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialog.showModal()
    document.body.classList.add('dialog-open')
  } }
}

export function searchOverlay() {
  const modal = overlay(copy.search, 'search-dialog')
  const search = field(copy.searchHint, 'search')
  const results = el('div', 'search-results')
  const caption = el('p', 'eyebrow')
  const status = el('p', 'sr-only')
  status.setAttribute('role', 'status')
  search.input.autocomplete = 'off'
  modal.panel.append(search.wrapper, caption, status, results)
  let links: HTMLAnchorElement[] = []
  function render() {
    const query = search.input.value.trim().toLowerCase()
    const matches = query ? products.filter(product => [product.name, ...product.tags].join(' ').toLowerCase().includes(query)) : products.slice(0, 4)
    caption.textContent = query ? '' : copy.suggestions
    status.textContent = matches.length + ' results'
    links = matches.map(product => {
      const item = link(product.name, productUrl(product), 'search-result')
      item.append(el('span', 'product-tags', product.tags.join(' · ')))
      item.addEventListener('click', modal.close)
      return item
    })
    results.replaceChildren(...(links.length ? links : [el('p', '', copy.searchEmpty)]))
  }
  search.input.addEventListener('input', render)
  modal.panel.addEventListener('keydown', event => {
    if (!links.length) return
    const index = links.indexOf(document.activeElement as HTMLAnchorElement)
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const down = event.key === 'ArrowDown'
      links[(index < 0 ? (down ? 0 : links.length - 1) : (index + (down ? 1 : -1) + links.length) % links.length)].focus()
    } else if (event.key === 'Enter' && event.target === search.input) {
      event.preventDefault()
      links[0].click()
    }
  })
  return { ...modal, open() { search.input.value = ''; render(); modal.open(); search.input.focus() } }
}

export function cartOverlay() {
  const modal = overlay(copy.cart, 'cart-dialog')
  const chip = el('span', 'count-chip')
  modal.title.append(chip)
  const rows = el('div', 'cart-rows')
  const empty = el('div', 'cart-empty')
  const browse = link(copy.browse, '#/menu', 'pill primary')
  browse.addEventListener('click', modal.close)
  empty.append(artwork(products[0]), el('p', '', copy.emptyCart), browse)
  const pricing = el('div', 'cart-pricing')
  const goal = el('p', 'delivery-goal')
  const meter = el('div', 'delivery-meter')
  meter.setAttribute('role', 'progressbar')
  meter.setAttribute('aria-label', copy.delivery)
  const fill = el('span')
  meter.append(fill)
  const form = el('form', 'promo-form')
  const promo = field(copy.promo, 'text')
  promo.input.placeholder = brand.promo.code
  form.append(promo.wrapper, el('button', 'pill', copy.apply))
  const status = el('p', 'form-status')
  status.setAttribute('role', 'status')
  const summary = el('dl', 'cart-summary')
  const values = [copy.subtotal, copy.delivery, copy.discount, copy.total].map(label => {
    const row = el('div')
    const value = el('dd')
    row.append(el('dt', '', label), value)
    summary.append(row)
    return value
  })
  const checkout = link(copy.checkout, '#/checkout', 'pill primary')
  checkout.addEventListener('click', modal.close)
  pricing.append(goal, meter, form, status, summary, checkout)
  modal.panel.append(empty, rows, pricing)
  let totalFrame = 0
  let shownTotal = 0
  let target = 0
  function finishTotal() {
    cancelAnimationFrame(totalFrame)
    shownTotal = target
    values[3].textContent = money(target)
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) finishTotal() })
  modal.dialog.addEventListener('close', finishTotal)
  function render() {
    const active = document.activeElement as HTMLElement | null
    const index = [...rows.children].indexOf(active?.closest('.cart-row') as Element)
    const action = active?.getAttribute('aria-label')
    const totals = store.totals()
    chip.textContent = String(totals.count)
    empty.hidden = totals.count > 0
    pricing.hidden = totals.count === 0
    if (!totals.count) {
      promo.input.value = ''
      promo.input.removeAttribute('aria-invalid')
      status.textContent = ''
    }
    rows.replaceChildren(...store.getCart().flatMap(({slug, size, qty, message}) => {
      const product = products.find(item => item.slug === slug)
      const option = product?.sizes.find(item => item.label === size)
      if (!product || !option) return []
      const row = el('article', 'cart-row')
      const info = el('div')
      const name = link(product.name, productUrl(product))
      name.addEventListener('click', modal.close)
      info.append(name, el('p', '', size))
      if (message) info.append(el('p', 'cart-note', message))
      const controls = el('div', 'cart-row-controls')
      const remove = button('⌫', () => store.remove(slug, size, message), 'icon-button')
      remove.setAttribute('aria-label', copy.remove)
      controls.append(stepper(qty, next => store.setQty(slug, size, next, message), 0), remove)
      info.append(controls)
      row.append(artwork(product), info, el('strong', '', money(option.price * qty)))
      return [row]
    }))
    if (index >= 0) {
      const row = rows.children[Math.min(index, rows.children.length - 1)]
      const controls = [...(row?.querySelectorAll('button') ?? [])]
      ;(controls.find(node => node.getAttribute('aria-label') === action) ?? browse).focus()
    }
    const remaining = Math.max(0, settings().freeOver - totals.subtotal)
    const fraction = Math.min(1, totals.subtotal / settings().freeOver)
    goal.textContent = remaining ? money(remaining) + ' ' + copy.untilFree : copy.freeDelivery
    meter.setAttribute('aria-valuenow', String(Math.round(fraction * 100)))
    meter.classList.toggle('unlocked', !remaining)
    fill.style.transform = `scaleX(${fraction})`
    values[0].textContent = money(totals.subtotal)
    values[1].textContent = money(totals.delivery)
    values[2].textContent = (totals.promo ? '−' : '') + money(totals.promo)
    cancelAnimationFrame(totalFrame)
    const previous = shownTotal
    target = totals.total
    const start = performance.now()
    function tick(now: number) {
      const t = Math.min(1, (now - start) / 330)
      shownTotal = Math.round(previous + (target - previous) * t)
      values[3].textContent = money(shownTotal)
      if (t < 1) totalFrame = requestAnimationFrame(tick)
    }
    if (document.hidden || reduced() || previous === target) finishTotal()
    else tick(start)
  }
  form.addEventListener('submit', event => {
    event.preventDefault()
    const valid = store.applyPromo(promo.input.value)
    promo.input.setAttribute('aria-invalid', String(!valid))
    status.textContent = valid ? copy.promoValid : copy.promoInvalid
    if (!valid && !reduced() && !document.hidden) form.animate([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], 260)
  })
  store.subscribe(() => { if (modal.dialog.open) render() })
  return { ...modal, open() { modal.open(); render() } }
}
