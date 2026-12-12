import {openPano} from '../pano/PanoViewer'
import { brand } from '../config/brand'
import { copy } from '../config/storefront'
import { lockup } from '../brand/logo'
import { el } from '../lib/dom'
import { money } from '../lib/format'
import { store } from '../lib/store'
import { phoneUrl } from '../views/storefront'
import { cartOverlay, overlay, searchOverlay } from './overlays'
import { button, field, items, link, toast, whatsappUrl } from './shop-ui'

function logoLink() {
  const logo = link('', '#/', 'nav-logo')
  logo.setAttribute('aria-label', brand.name)
  logo.dataset.logo = ''
  logo.innerHTML = lockup()
  return logo
}

function navLinks() {
  return [
    link(copy.nav[0], '#/menu', 'pill'),
    button(copy.nav[1], () => queueMicrotask(()=>openPano()), 'pill'),
    link(copy.nav[2], '#/contact', 'pill'),
  ]
}

export function mountChrome(app: HTMLElement) {
  const cart = cartOverlay()
  const search = searchOverlay()
  const mobile = overlay(copy.nav[0], 'mobile-dialog')
  mobile.panel.classList.add('mobile-menu')
  for (const item of navLinks()) {
    item.addEventListener('click', mobile.close)
    mobile.panel.append(item)
  }
  mobile.panel.append(button(copy.search, () => { mobile.close(); search.open() }, 'pill'), button(copy.cart, () => { mobile.close(); cart.open() }, 'pill'))

  const header = el('header', 'site-nav')
  const inner = el('div', 'nav-inner')
  const nav = el('nav', 'desktop-links')
  nav.setAttribute('aria-label', 'Main navigation')
  nav.append(...navLinks())
  const tools = el('div', 'nav-tools')
  const searchButton = button('', search.open, 'icon-button desktop-search')
  searchButton.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>'
  searchButton.setAttribute('aria-label', copy.search)
  const cartPill = button('', cart.open, 'pill cart-pill')
  cartPill.dataset.cartTarget = ''
  const mobileCart = button('', cart.open, 'pill mobile-cart')
  mobileCart.dataset.cartTarget = ''
  const hamburger = button('☰', mobile.open, 'icon-button nav-menu')
  hamburger.setAttribute('aria-label', copy.menuButton)
  tools.append(searchButton, cartPill, mobileCart, hamburger)
  inner.append(logoLink(), nav, tools)
  header.append(inner)

  function renderCart() {
    const { count, total } = store.totals()
    cartPill.textContent = items(count) + ' · ' + money(total)
    mobileCart.textContent = String(count)
    mobileCart.setAttribute('aria-label', copy.cart + ' · ' + items(count))
    cartPill.hidden = mobileCart.hidden = count === 0
  }
  store.subscribe(renderCart)
  renderCart()

  const toastNode = el('div', 'shop-toast')
  toastNode.setAttribute('role', 'status')
  app.before(header)
  app.after(footer(), toastNode, cart.dialog, search.dialog, mobile.dialog)
  document.addEventListener('keydown', event => {
    if (event.key !== '/' || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]') || (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]'))) return
    event.preventDefault()
    search.open()
  })

  return {
    update(path: string) {
      for (const dialog of [cart.dialog, search.dialog, mobile.dialog]) if (dialog.open) dialog.close()
      for (const item of document.querySelectorAll<HTMLAnchorElement>('.desktop-links a, .mobile-menu a')) {
        if (item.hash === '#' + path || (item.hash === '#/menu' && path.startsWith('/product/'))) item.setAttribute('aria-current', 'page')
        else item.removeAttribute('aria-current')
      }
    },
    updateLogos() {
      for (const logo of document.querySelectorAll('[data-logo]')) logo.innerHTML = lockup()
    },
  }
}

function footer() {
  const footer = el('footer', 'site-footer')
  const grid = el('div', 'footer-grid')
  const details = el('div', 'footer-details')
  details.append(logoLink(), el('p', '', brand.address), link(brand.phoneDisplay, phoneUrl()), el('p', '', brand.hours))
  grid.append(details)
  const columns = [
    [copy.nav[0], [link(copy.categories[1], '#/menu?category=cake'), link(copy.categories[2], '#/menu?category=pastry'), link(copy.categories[3], '#/menu?category=box')]],
    [copy.help, [link(copy.nav[2], '#/contact'), link(copy.contactWhatsapp, whatsappUrl('Assalam o Alaikum JJ SWEETS! I have a question about a custom cake or an existing order.'))]],
    [copy.company, [link(brand.name, '#/'), button(copy.nav[1], () => queueMicrotask(()=>openPano()), 'footer-link')]],
  ] as const
  for (const [title, links] of columns) {
    const column = el('div', 'footer-column')
    column.append(el('h2', '', title), ...links)
    grid.append(column)
  }
  const form = el('form', 'newsletter')
  const email = field(copy.email, 'email', true)
  email.input.autocomplete = 'email'
  const status = el('p', 'form-status')
  status.setAttribute('role', 'status')
  form.append(el('h2', '', copy.newsletter), email.wrapper, el('button', 'pill gold-button', copy.subscribe), status)
  form.addEventListener('submit', event => {
    event.preventDefault()
    try {
      localStorage.setItem('jj-newsletter-email', email.input.value.trim())
      status.textContent = copy.subscribed
    } catch {
      status.textContent = copy.saveFailed
    }
  })
  grid.append(form)
  grid.querySelectorAll('.footer-column')[1]?.append(link('Track order','#/track'))
  const base = el('div', 'footer-base')
  const payments = el('ul', 'payment-badges')
  payments.append(...copy.payments.map(label => el('li', '', label)))
  base.append(payments, el('p', '', '(c) 2026 ' + brand.name + ' · ' + 'Lahore'))
  footer.append(grid, base)
  return footer
}
