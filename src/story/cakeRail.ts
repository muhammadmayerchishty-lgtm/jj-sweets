import {products} from '../data/products'
import {artwork,button,link,productUrl,addProduct} from '../components/shop-ui'
import {el} from '../lib/dom'
import {money} from '../lib/format'
import {store} from '../lib/store'

export function cakeRail(){
 const root=el('section','counter-shop')
 root.setAttribute('aria-label','Shop the cake counter')
 const track=el('div','counter-track')
 const cards=products.filter(p=>p.category==='cake').map(p=>{
  const node=el('article','counter-card')
  const photo=link('',productUrl(p),'counter-photo')
  photo.setAttribute('aria-label',p.name)
  photo.append(artwork(p,true))
  const info=el('div','counter-info')
  const size=p.sizes[0]
  const add=button('+',()=>addProduct(p,size.label,1,photo),'counter-add')
  add.setAttribute('aria-label','Add '+p.name+' to cart')
  const buy=button('Buy now',()=>{
   store.add(p.slug,size.label,1,'')
   location.hash='/checkout'
  },'counter-buy')
  buy.setAttribute('aria-label','Buy '+p.name+' now')
  const actions=el('div','counter-actions')
  actions.append(buy,add)
  info.append(link(p.name,productUrl(p),'counter-name'),el('span','counter-price',money(size.price)+' · '+size.label),actions)
  node.append(photo,info)
  track.append(node)
  return node
 })
 const prev=button('‹',()=>move(-1),'counter-arrow')
 const next=button('›',()=>move(1),'counter-arrow')
 prev.setAttribute('aria-label','Previous cake')
 next.setAttribute('aria-label','Next cake')
 root.append(prev,track,next)
 let last=-1,manual=false
 function move(step:number){
  manual=true
  track.scrollBy({left:step*(cards[0].offsetWidth+12),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
 }
 track.addEventListener('pointerdown',()=>manual=true)
 track.addEventListener('focusin',()=>manual=true)
 track.addEventListener('wheel',e=>{if(e.deltaX)manual=true},{passive:true})
 function update(p:number){
  if(p<0){root.hidden=true;last=-1;manual=false;return}
  root.hidden=false
  if(manual)return
  const t=Math.max(0,Math.min(1,(p-.09)/.63))
  const visible=innerWidth<=720?1:innerWidth<=1050?2:3
  const index=Math.round(t*(cards.length-visible))
  if(last===index)return
  const width=(track.clientWidth+12)/visible
  track.scrollTo({left:width*index,behavior:last<0?'instant':'smooth'})
  last=index
 }
 return {root,update}
}
