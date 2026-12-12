import {confirmationMessage} from './confirmation.js'
import { env } from '../lib/env'

export const brand = {
  name: 'JJ SWEETS',
  urduName: 'جے جے سوئیٹس',
  tagline: 'Cakes & Patisserie · Lahore',
  mascotName: 'Chacha JJ',
  whatsapp: env('VITE_WHATSAPP_NUMBER', '923164338095'),
  phoneDisplay: '0316 4338095',
  address: 'MM Alam Road, Gulberg III, Lahore',
  hours: 'Daily, 10:00 AM to 11:00 PM',
  social: { instagram: '#', facebook: '#' },
  shipping: { fee: 250, freeOver: 5000 },
  promo: { code: 'JJ10', percent: 10 },
  currency: 'Rs.',
  confirmationMessage,
  demoAccount:'JJ SWEETS · DEMO ACCOUNT 0000',
  scenes: [
    { eyebrow: 'JJ SWEETS · LAHORE', title: 'Cake, jaisa dil chahe.', sub: 'Har subah ke taaze cakes. Shutter uthne se pehle hi oven garam hota hai.' },
    { eyebrow: '01 · DUKAAN KHUL GAYI', title: 'Aaiye, andar aaiye.', sub: 'Makhan ki khushboo, chocolate ki garmi, aur Chacha JJ ki muskaan.' },
    { eyebrow: '02 · THE DISPLAY', title: 'Har cake, ek kahani.', sub: 'Chocolate, coffee, fudge aur pastries, sab yahin.' },
    { eyebrow: '03 · KARKHANA', title: 'Oven se seedha aap tak.', sub: 'Taaza bake, taaza cream, taaza decoration.' },
    { eyebrow: '04 · PACKING', title: 'Dil se pack, JJ ke naam.', sub: 'Har dabba ribbon aur JJ sticker ke saath.' },
    { eyebrow: '05 · OUR STORY', title: 'Lahore, 1992.', sub: 'Chacha JJ opened a little bakery in Lahore in 1992. His first order was a chocolate cake for a neighbour’s birthday. By evening, three more families had put their names in his notebook.' },
  ],
  footer: ['Cakes & Patisserie · Lahore', 'Demo storefront'],
  ui: { demo: 'Demo storefront', brandPreview: 'Brand preview', variants: ['Medallion', 'Lockup', 'Signage', 'Sticker'], palette: 'Palette' },
} as const
