import { el } from '../lib/dom'
import { cakeSvg } from '../lib/fallback'
import { store } from '../lib/store'
import { brand } from '../config/brand'
import { copy } from '../config/storefront'
import type { Product } from '../data/products'
import { money } from '../lib/format'

export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export const productUrl = (product: Product) => '#/product/' + product.slug
export const whatsappUrl = (message = '') => 'https://wa.me/' + brand.whatsapp.replace(/\D/g, '') + (message ? '?text=' + encodeURIComponent(message) : '')
export const minSize = (product: Product) => product.sizes.reduce((best, size) => size.price < best.price ? size : best)
export const items = (count: number) => count + (count === 1 ? ' item' : ' items')

export function link(label: string, href: string, style = '') {
  const node = el('a', style, label)
  node.href = href
  return node
}

export function button(label: string, action: () => void, style = '') {
  const node = el('button', style, label)
  node.type = 'button'
  node.addEventListener('click', action)
  return node
}

export function toast(message: string) {
  const node = document.querySelector('.shop-toast')
  if (node) node.textContent = message
  window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => { if (node) node.textContent = '' }, 3300)
}
let toastTimer = 0

export function artwork(product: Product, photos = true) {
  const image = el('div', 'cake-art')
  image.innerHTML = cakeSvg(product.spec, 480)
  if (photos && product.photo?.startsWith('/image/')) {
    const photo = el('img')
    photo.alt = product.name
    photo.decoding = 'async'
    photo.addEventListener('load', () => image.replaceChildren(photo), { once: true })
    photo.src = product.photo
  }
  return image
}

export function addProduct(product: Product, size: string, qty: number, source: HTMLElement, message = '') {
  store.add(product.slug, size, qty, message)
  toast(copy.added)
  const target = [...document.querySelectorAll<HTMLElement>('[data-cart-target]')].find(node => node.getClientRects().length)
  if (!target || reduced() || document.hidden) return
  const bounce = () => target.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], 360)
  const start = source.getBoundingClientRect()
  if (start.bottom <= 0 || start.top >= innerHeight) { bounce(); return }
  const end = target.getBoundingClientRect()
  const image = source.cloneNode(true) as HTMLElement
  image.classList.add('flying-cake')
  Object.assign(image.style, { left: start.left + 'px', top: start.top + 'px', width: start.width + 'px', height: start.height + 'px' })
  image.setAttribute('aria-hidden', 'true')
  document.body.append(image)
  const x = end.left + end.width / 2 - start.left - start.width / 2
  const y = end.top + end.height / 2 - start.top - start.height / 2
  const flight = image.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${x * .55}px,${y * .55 - 90}px) scale(.55)` }, { transform: `translate(${x}px,${y}px) scale(.08)`, opacity: 0 }], { duration: 700, easing: 'ease-in-out' })
  void flight.finished.then(() => { image.remove(); bounce() }, () => image.remove())
}

export function card(product: Product) {
  const node = el('article', 'cake-card')
  const art = artwork(product, true)
  const imageLink = link('', productUrl(product), 'card-picture')
  imageLink.setAttribute('aria-label', product.name)
  imageLink.append(art)
  const name = el('h2')
  name.append(link(product.name, productUrl(product)))
  const options = el('div', 'card-options')
  const size = minSize(product)
  const add = button(copy.addQuick, () => addProduct(product, size.label, 1, art), 'pill gold-button')
  add.setAttribute('aria-label', copy.add + ' · ' + product.name)
  options.append(el('span', '', copy.from + ' ' + money(size.price)), add)
  node.append(imageLink, name, el('p', 'product-tags', product.description), options)
  return node
}

export function stepper(qty: number, change: (qty: number) => void, min = 1) {
  const node = el('div', 'stepper')
  const down = button('−', () => change(qty - 1))
  const up = button('+', () => change(qty + 1))
  down.setAttribute('aria-label', copy.decrease)
  up.setAttribute('aria-label', copy.increase)
  down.disabled = qty <= min
  node.append(down, el('span', '', String(qty)), up)
  return node
}

export function field(label: string, type: string, required = false) {
  const wrapper = el('label', 'field', label)
  const input = el('input')
  input.type = type
  input.required = required
  wrapper.append(input)
  return { wrapper, input }
}
