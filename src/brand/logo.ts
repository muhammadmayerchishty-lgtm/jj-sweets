import { brand } from '../config/brand'

const badge = '<path d="M119 64Q125.47 72.09 117.13 78.24 Q121.28 87.73 111.63 91.50 Q113.19 101.74 102.89 102.89 Q101.74 113.19 91.50 111.63 Q87.73 121.28 78.24 117.13 Q72.09 125.47 64.00 119.00 Q55.91 125.47 49.76 117.13 Q40.27 121.28 36.50 111.63 Q26.26 113.19 25.11 102.89 Q14.81 101.74 16.37 91.50 Q6.72 87.73 10.87 78.24 Q2.53 72.09 9.00 64.00 Q2.53 55.91 10.87 49.76 Q6.72 40.27 16.37 36.50 Q14.81 26.26 25.11 25.11 Q26.26 14.81 36.50 16.37 Q40.27 6.72 49.76 10.87 Q55.91 2.53 64.00 9.00 Q72.09 2.53 78.24 10.87 Q87.73 6.72 91.50 16.37 Q101.74 14.81 102.89 25.11 Q113.19 26.26 111.63 36.50 Q121.28 40.27 117.13 49.76 Q125.47 55.91 119.00 64.00Z" fill="#D9A441"/><circle cx="64" cy="64" r="51" fill="#0F3D2E"/><circle cx="64" cy="64" r="46" fill="none" stroke="#D9A441"/><path d="M41 35h27v3h-6v36c0 19-15 23-23 14-5-5-2-11 2-11 5 0 7 5 4 8 6 4 10-2 10-11V38H41Z" fill="#FFF6E5" stroke="#FFF6E5" stroke-width=".6"/><path d="M41 35h27v3h-6v36c0 19-15 23-23 14-5-5-2-11 2-11 5 0 7 5 4 8 6 4 10-2 10-11V38H41Z" transform="translate(126 7) scale(-1 1)" fill="#D9A441" stroke="#D9A441" stroke-width=".6"/><path d="M64 19l1.5 4.5L70 25l-4.5 1.5L64 31l-1.5-4.5L58 25l4.5-1.5z" fill="#D9A441"/><path d="M64 19l1.5 4.5L70 25l-4.5 1.5L64 31l-1.5-4.5L58 25l4.5-1.5z" fill="#D9A441" transform="translate(0 79)"/><path d="M64 19l1.5 4.5L70 25l-4.5 1.5L64 31l-1.5-4.5L58 25l4.5-1.5z" fill="#D9A441" transform="translate(-34 39)"/><path d="M64 19l1.5 4.5L70 25l-4.5 1.5L64 31l-1.5-4.5L58 25l4.5-1.5z" fill="#D9A441" transform="translate(34 39)"/>'
const svg = (viewBox: string, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img" aria-label="${brand.name}">${body}</svg>`
const name = (x: number, y: number, anchor = 'start') => `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="currentColor" font-family="var(--font-heading)" font-weight="600" font-size="38" letter-spacing=".14em">${brand.name}</text>`
const logoPath = '/brand/logo.svg'
let hasOverride = false

export async function loadLogoOverride(): Promise<boolean> {
  try {
    if(!Object.keys(import.meta.glob('/public/brand/logo.svg',{query:'?url'})).length)return false
    const image = new Image()
    image.src = logoPath
    await image.decode()
    hasOverride = true
  } catch {
    hasOverride = false
  }
  return hasOverride
}

const variant = (render: () => string) => hasOverride ? `<img src="${logoPath}" alt="${brand.name}">` : render()

export function medallion(): string {
  return variant(() => svg('0 0 128 128', badge))
}

export function lockup(): string {
  return variant(() => svg('0 0 390 108', `<g transform="translate(0 4) scale(.78)">${badge}</g>${name(112, 54)}<text x="113" y="76" fill="currentColor" font-family="var(--font-ui)" font-size="11" letter-spacing=".12em">${brand.tagline.toUpperCase()}</text>`))
}

export function signage(): string {
  return variant(() => svg('0 0 360 234', `<g transform="translate(116 0)">${badge}</g>${name(180, 162, 'middle')}<text x="180" y="201" text-anchor="middle" fill="currentColor" font-family="var(--font-urdu)" font-size="20" lang="ur" direction="rtl">${brand.urduName}</text>`))
}

export function sticker(): string {
  return variant(() => svg('0 0 128 128', `<circle cx="64" cy="64" r="62" fill="#D9A441"/><g transform="translate(5 5) scale(.922)">${badge}</g>`))
}
