import { brand } from '../config/brand'

export function money(n: number): string {
  return `${brand.currency} ${new Intl.NumberFormat('en-PK', { maximumFractionDigits: 2 }).format(n)}`
}

export function makeOrderId(): string {
  const date = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', year: '2-digit', month: '2-digit', day: '2-digit' }).formatToParts()
  const stamp = ['year', 'month', 'day'].map(part => date.find(item => item.type === part)?.value).join('')
  const suffix = Math.floor(Math.random() * 36 ** 4).toString(36).padStart(4, '0').toUpperCase()
  return `JJ-${stamp}-${suffix}`
}
