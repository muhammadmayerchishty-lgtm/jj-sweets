import { brand } from '../config/brand'
import { medallion, lockup, signage, sticker } from '../brand/logo'
import { el } from '../lib/dom'

export function brandView(): HTMLElement {
  const view = el('section', 'shell')
  view.append(el('h1', '', brand.ui.brandPreview))
  for (const background of ['cream', 'emerald', 'cocoa']) {
    const strip = el('div', `brand-strip on-${background}`)
    const variants = [medallion, lockup, signage, sticker]
    variants.forEach((render, i) => {
      const figure = el('figure')
      const artwork = el('div')
      artwork.innerHTML = render()
      figure.append(artwork, el('figcaption', '', brand.ui.variants[i]))
      strip.append(figure)
    })
    view.append(strip)
  }
  const palette = el('ul', 'swatches')
  for (const token of ['emerald', 'emerald-deep', 'gold', 'gold-light', 'cream', 'cocoa', 'strawberry', 'ink', 'muted', 'hairline']) {
    const item = el('li', '', token)
    const swatch = el('span', 'swatch')
    swatch.style.backgroundColor = `var(--${token})`
    item.prepend(swatch)
    palette.append(item)
  }
  view.append(el('h2', '', brand.ui.palette), palette)
  return view
}
