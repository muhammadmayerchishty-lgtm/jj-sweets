import type { CakeSpec } from '../data/products'

const safeColor = (color: string) => /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(color) ? color : '#3B2314'
const toppings: Record<CakeSpec['topping'], string> = {
  cherries: '#a21c39', strawberries: '#c0394b', shavings: '#432519',
  'gold-flakes': '#d9a441', 'rose-petals': '#d46983', pistachio: '#789044',
  'coffee-beans': '#714224', brownie: '#552d21', none: 'none',
}

export function cakeSvg(spec: CakeSpec, w = 240): string {
  const sponge = safeColor(spec.spongeColor)
  const cream = safeColor(spec.creamColor)
  const frosting = safeColor(spec.frostingColor)
  const topping = toppings[spec.topping]
  const layers = Array.from({ length: spec.layers - 1 }, (_, i) =>
    `<path d="M54 ${92 + i * 38 / spec.layers}h132" stroke="${cream}" stroke-width="5"/>`).join('')
  const shapes = {
    round: `<path d="M54 76h132v51c0 26-132 26-132 0z" fill="${sponge}"/>${layers}<ellipse cx="120" cy="76" rx="66" ry="21" fill="${frosting}"/>`,
    slice: `<path d="m59 105 115-42v65L59 147z" fill="${sponge}"/><path d="m59 125 115-34" stroke="${cream}" stroke-width="6"/><path d="m59 105 25-36 90-6z" fill="${frosting}"/>`,
    cupcake: `<path d="M80 101h80l-13 43H93z" fill="${sponge}"/><path d="M76 101q-6-18 22-24 0-16 24-23 7 12 21 15 17 5 10 15 17 4 12 17z" fill="${frosting}"/>`,
    eclair: `<rect x="45" y="82" width="150" height="54" rx="25" fill="${sponge}"/><path d="M57 106h126" stroke="${cream}" stroke-width="5"/><rect x="49" y="80" width="142" height="24" rx="12" fill="${frosting}"/>`,
    tart: `<path d="M54 91h132l-14 33q-52 30-104 0z" fill="${sponge}"/><ellipse cx="120" cy="91" rx="66" ry="19" fill="${cream}"/>`,
    box: `<rect x="53" y="82" width="134" height="60" rx="5" fill="${frosting}"/><path d="M53 96h134m-67-14v60" stroke="${topping}" stroke-width="8"/><path d="M120 82c-67-6-27-45 0 0 27-45 67-6 0 0z" fill="none" stroke="${topping}" stroke-width="5"/>`,
  }
  const garnish = spec.topping === 'none' || spec.kind === 'box' ? '' :
    [97, 120, 143].map((x, i) => `<ellipse cx="${x}" cy="${spec.kind === 'cupcake' ? 80 : spec.kind === 'eclair' || spec.kind === 'tart' ? 90 : 72 + i % 2 * 5}" rx="6" ry="4" fill="${topping}"/>`).join('')
  const drip = spec.kind === 'round' && spec.drip ? `<path d="M61 86q13 9 25 8v10q6 8 10 0V94q20 4 43 0v9q6 8 10 0v-10q16-2 30-9" fill="${safeColor(spec.drip)}"/>` : ''
  const candle = spec.candle ? '<path d="M117 72V47h6v25z" fill="#C0394B"/><path d="M120 44q-9-4 0-15 9 11 0 15" fill="#D9A441"/>' : ''
  const width = Number.isFinite(w) && w > 0 ? w : 240
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" viewBox="0 0 240 180" role="img" aria-label="Pastry illustration"><ellipse cx="120" cy="147" rx="88" ry="13" fill="#d9a441" opacity=".26"/>${shapes[spec.kind]}${drip}${garnish}${candle}</svg>`
}
