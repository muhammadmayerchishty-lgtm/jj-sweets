import {settings} from '../config/storeSettings'
import { brand } from '../config/brand'
import { copy } from '../config/storefront'
import { products, type Product } from '../data/products'
import { el } from '../lib/dom'
import { money } from '../lib/format'
import {turntable} from '../three/view'
import { addProduct, artwork, button, card, field, link, minSize, reduced, stepper, whatsappUrl } from '../components/shop-ui'

export function simplePage(title: string, description = '', home = false) {
  const view = el('section', 'shell simple-page' + (home ? ' home-hero' : ''))

  view.append(el('h1', '', title), el('p', '', description), link(copy.browse, '#/menu', 'pill primary'))
  return view
}

const flavours = [
  /chocolate|cocoa|fudge|brownie/i, /coffee/i, /fruit|strawberr|cherr/i, /walnut|pistachio/i,
]

function selectField(label: string, options: readonly string[]) {
  const wrapper = el('label', 'filter-select', label)
  const select = el('select')
  options.forEach((text, i) => {
    const option = el('option', '', text)
    option.value = String(i)
    select.append(option)
  })
  wrapper.append(select)
  return { wrapper, select }
}

export function menuView() {
  const view = el('section', 'shell shop-menu')
  const heading = el('header', 'page-heading')
  heading.append(el('h1', '', copy.collection), el('p', '', copy.collectionSub))
  const filterBar = el('section', 'filter-bar')
  const group = el('div', 'filter-pills')
  const flavour = selectField(copy.flavour, [copy.allFlavours, ...copy.flavours])
  const sort = selectField(copy.sort, copy.sorts)
  const count = el('p', 'result-count')
  count.setAttribute('aria-live', 'polite')
  const grid = el('div', 'product-grid')
  const cards = new Map(products.map(product => [product.slug, card(product)]))
  let category = ['', 'cake', 'pastry', 'box'].indexOf(new URLSearchParams(location.hash.split('?')[1] ?? '').get('category') ?? '')
  category = Math.max(0, category)
  const filters = copy.categories.map((label, i) => button(label, () => { category = i; update() }, 'pill'))
  group.append(...filters)
  filterBar.append(group, flavour.wrapper, sort.wrapper)
  view.append(heading, filterBar, count, grid)

  function update() {
    filters.forEach((option, i) => option.setAttribute('aria-pressed', String(i === category)))
    const before = new Map([...grid.children].map(node => [node, node.getBoundingClientRect()]))
    const flavourRule = flavours[Number(flavour.select.value) - 1]
    const matches = products.filter(product =>
      (!category || product.category === ['cake', 'pastry', 'box'][category - 1]) &&
      (!flavourRule || flavourRule.test([product.name, product.description, ...product.tags].join(' '))))
    const direction = Number(sort.select.value)
    if (direction) matches.sort((a, b) => (minSize(a).price - minSize(b).price) * (direction === 1 ? 1 : -1))
    const nodes = matches.map(product => cards.get(product.slug)!)
    count.textContent = matches.length + (matches.length === 1 ? ' product' : ' products')
    grid.replaceChildren(...(nodes.length ? nodes : [el('p', 'empty-results', copy.emptyResults)]))
    if (reduced() || document.hidden || !grid.isConnected) return
    for (const node of nodes) {
      node.getAnimations().forEach(animation => animation.cancel())
      const previous = before.get(node)
      const current = node.getBoundingClientRect()
      const transform = previous ? `translate(${previous.left - current.left}px,${previous.top - current.top}px)` : 'translateY(8px)'
      node.animate([{ transform, opacity: previous ? 1 : .55 }, { transform: 'none', opacity: 1 }], { duration: 210, easing: 'ease-out' })
    }
  }

  flavour.select.addEventListener('change', update)
  sort.select.addEventListener('change', update)
  update()
  return view
}

export function productView(product: Product) {
  const view = el('section', 'shell shop-product')
  const layout = el('div', 'product-layout')
  const stage = el('div', 'product-stage')
  if(!product.photo)stage.dataset.turntable = product.slug
  else {
    const toggle=button('View in 3D',()=>{
      if(!stage.dataset.turntable){
        stage.dataset.turntable=product.slug
        turntable(view)
      }
      const showPhoto=stage.classList.toggle('show-model')===false
      toggle.textContent=showPhoto?'View in 3D':'View photo'
    },'pill primary photo-switch')
    stage.append(toggle)
  }
  const art = artwork(product)
  stage.append(art)
  const detail = el('div', 'product-detail')
  const breadcrumb = el('p', 'eyebrow breadcrumb')
  breadcrumb.append(link(copy.nav[0], '#/menu'), document.createTextNode(' / ' + product.name))
  const title = el('h1', '', product.name)
  const price = el('p', 'product-price')
  price.setAttribute('aria-live', 'polite')
  const sizes = el('div', 'filter-pills')
  const quantity = el('div', 'quantity')
  const quantityControl = el('div')
  const note = field(copy.note, 'text')
  note.input.maxLength = 30
  const actions = el('div', 'product-actions')
  const whats = link(copy.whatsapp, '', 'pill')
  whats.target = '_blank'
  whats.rel = 'noopener noreferrer'
  let size = minSize(product)
  let qty = 1

  function add() {
    addProduct(product, size.label, qty, art, note.input.value)
  }

  const mobile = el('div', 'mobile-add')
  const mobilePrice = el('span')
  mobile.append(mobilePrice, button(copy.add, add, 'pill primary'))
  const sizeButtons = product.sizes.map(option => button(option.label, () => { size = option; update() }, 'pill'))
  sizes.append(...sizeButtons)
  const update = () => {
    price.textContent = money(size.price)
    mobilePrice.textContent = money(size.price * qty)
    sizeButtons.forEach((node, i) => node.setAttribute('aria-pressed', String(product.sizes[i] === size)))
    whats.href = whatsappUrl(`Assalam o Alaikum! I'd like to enquire about ${qty} × ${product.name} (${size.label}) for ${money(size.price * qty)}.${note.input.value.trim() ? ' Cake message: ' + note.input.value.trim() : ''}`)
  }
  function updateQuantity(next: number) {
    const focus = quantityControl.contains(document.activeElement) ? document.activeElement?.getAttribute('aria-label') : null
    qty = next
    quantityControl.replaceChildren(stepper(qty, updateQuantity))
    if (focus) [...quantityControl.querySelectorAll('button')].find(node => node.getAttribute('aria-label') === focus && !node.disabled)?.focus()
    update()
  }
  note.input.addEventListener('input', update)
  quantity.append(el('span', '', copy.quantity), quantityControl)
  actions.append(button(copy.add, add, 'pill primary'), whats)
  detail.append(breadcrumb, title)
  if (product.urdu) {
    const urdu = el('p', 'urdu', product.urdu)
    urdu.lang = 'ur'
    urdu.dir = 'rtl'
    detail.append(urdu)
  }
  detail.append(price, sizes, quantity)
  if (product.category === 'cake') detail.append(note.wrapper)
  detail.append(actions)
  const info = [
    [copy.ingredients, product.description],
    [copy.delivery, `${money(settings().fee)} delivery. Free for orders from ${money(settings().freeOver)}.`],
    [copy.care, copy.careDetail],
  ]
  for (const [label, description] of info) {
    const accordion = el('details')
    accordion.append(el('summary', '', label), el('p', '', description))
    detail.append(accordion)
  }
  updateQuantity(1)
  layout.append(stage, detail)
  const related = el('div', 'product-grid related-grid')
  related.dataset.reveal = ''
  const others = products.filter(item => item.slug !== product.slug)
  others.sort((a, b) => Number(b.category === product.category) - Number(a.category === product.category))
  related.append(...others.slice(0, 3).map(card))
  view.append(layout, el('h2', 'related-title', copy.related), related, mobile)
  return view
}

export const phoneUrl = () => 'tel:+92' + brand.phoneDisplay.replace(/\D/g, '').replace(/^0/, '')

export function contactView() {
  const view = el('section', 'shell contact-page')
  view.append(el('h1', '', copy.contactTitle))
  const layout = el('div', 'contact-layout')
  const info = el('div', 'contact-info')
  const whatsapp = link(copy.contactWhatsapp, whatsappUrl(), 'pill primary')
  whatsapp.target = '_blank'
  whatsapp.rel = 'noopener noreferrer'
  info.append(link(brand.phoneDisplay, phoneUrl()), el('p', '', brand.address), el('p', '', brand.hours), whatsapp)
  const map = el('div', 'shop-map')
  const directions = link(copy.directions, 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(brand.address.replace(' (demo address)', '')), 'pill')
  directions.target = '_blank'
  directions.rel = 'noopener noreferrer'
  map.append(el('span', 'map-pin', '●'), directions)
  info.append(map)
  const form = el('form', 'enquiry-form')
  const name = field(copy.name, 'text', true)
  name.input.autocomplete = 'name'
  const phone = field(copy.phone, 'tel', true)
  phone.input.autocomplete = 'tel'
  phone.input.pattern = '[+0-9\\s()\\-]{7,24}'.replace(/[()]/g, '\\$&')
  const messageLabel = el('label', 'field', copy.message)
  const message = el('textarea')
  message.required = true
  message.maxLength = 1000
  messageLabel.append(message)
  const send = el('button', 'pill primary', copy.send)
  const status = el('p', 'form-status')
  status.setAttribute('role', 'status')
  form.append(el('h2', '', copy.enquiry), name.wrapper, phone.wrapper, messageLabel, send, status)
  form.addEventListener('submit', event => {
    event.preventDefault()
    for (const input of [name.input, message]) {
      if (input.value.trim()) continue
      input.value = ''
      input.reportValidity()
      return
    }
    window.open(whatsappUrl(`Assalam o Alaikum! I'm ${name.input.value.trim()} (${phone.input.value.trim()}). ${message.value.trim()}`), '_blank', 'noopener,noreferrer')
    status.textContent = copy.enquirySuccess
  })
  layout.append(info, form)
  view.append(layout)
  return view
}
