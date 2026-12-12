import {ownerAuth} from '../config/ownerAuth'
import {settings,settingsKey} from '../config/storeSettings'
import {brand} from '../config/brand'
import {store} from '../lib/store'
import {money,makeOrderId} from '../lib/format'
import {el} from '../lib/dom'
import {products} from '../data/products'
import {medallion} from '../brand/logo'
import {artwork,button,field,link,stepper,whatsappUrl,reduced} from '../components/shop-ui'
import {simplePage} from './storefront'

const methods=['Cash on delivery','Bank Transfer / Raast QR']
function lines(){
 return store.getCart().map(item=>{
  const p=products.find(p=>p.slug===item.slug)!
  return {...item,name:p.name,rate:p.sizes.find(s=>s.label===item.size)!.price}
 })
}
interface Order{
 id:string;createdAt:string;status:string;payment:string;notes:string;paymentRef?:string
 customer:{name:string;phone:string;email:string}
 delivery:{type:string;address:string;area:string;city:string;date:string;slot:string}
 items:ReturnType<typeof lines>;totals:ReturnType<typeof store.totals>
}
const sample:Order={
 id:'JJ-261212-7TTU',createdAt:'2026-12-12T12:00:00Z',status:'Placed',payment:methods[0],notes:'',
 customer:{name:'Ayesha Khan',phone:'',email:''},
 delivery:{type:'Delivery',address:'',area:'Gulberg',city:'Lahore',date:'2026-12-12',slot:'7:00 PM'},
 items:[{slug:'fudge-brownie-cake',name:'Fudge Brownie Cake',size:'1 lb',qty:1,rate:2900}],
 totals:{subtotal:2900,delivery:250,promo:0,total:3150,count:1}
}
const ordersKey='jj-orders'
let memory:Order[]=[]
function loadOrders(){
 try{
  const list=JSON.parse(localStorage.getItem(ordersKey)||'[]')
  if(Array.isArray(list))memory=list.filter(o=>typeof o?.id==='string'&&Array.isArray(o.items)&&o.customer&&o.delivery&&o.totals)
 }catch{}
}
function save(){
 try{localStorage.setItem(ordersKey,JSON.stringify(memory));return true}catch{return false}
}
loadOrders()
if(!memory.some(o=>o.id===sample.id)){memory.push(sample);save()}
window.addEventListener('storage',event=>{
 if(event.key!==ordersKey&&event.key!==null)return
 loadOrders()
 window.dispatchEvent(new Event('jj-orders-updated'))
})
function amounts(t:Order['totals']){
 const dl=el('dl','cart-summary')
 for(const [name,value] of [['Subtotal',t.subtotal],['Delivery',t.delivery],['Discount',-t.promo],['Kul · Total',t.total]] as const){
  const row=el('div')
  row.append(el('dt','',name),el('dd','',money(value)));dl.append(row)
 }
 return dl
}
function dateAt(offset:number){
 const now=new Date(Date.now()+5*3600000+offset*86400000)
 return now.toISOString().slice(0,10)
}
export function checkout(){
 if(!store.getCart().length)return simplePage('Your cart is empty.','Add cakes from the display.')
 const root=el('section','shell order-page')
 const form=el('form','order-layout'),left=el('div','steps'),summary=el('aside','order-summary')
 form.noValidate=true
 const progress=el('div','step-progress')
 left.append(progress)
 const sections=['Contact','Delivery','Payment'].map((title,i)=>{
  const section=el('details'),heading=el('summary','',i+1+' · '+title)
  section.open=i===0;section.append(heading);left.append(section)
  section.ontoggle=()=>{if(section.open)progress.style.transform='scaleX('+((i+1)/3)+')'}
  return section
 })
 function input(i:number,label:string,required=true,type='text'){
  const f=field(label,type,required)
  f.input.maxLength=180;sections[i].append(f.wrapper)
  return f.input
 }
 function choose(i:number,label:string,options:string[]){
  const wrap=el('label','field',label),select=el('select')
  options.forEach(value=>select.add(new Option(value,value)))
  wrap.append(select);sections[i].append(wrap);return select
 }
 const name=input(0,'Full name'),phone=input(0,'Phone',true,'tel'),email=input(0,'Email (optional)',false,'email')
 phone.placeholder='03XXXXXXXXX'
 const type=choose(1,'Fulfilment',['Delivery','Pickup']),address=input(1,'Address'),area=input(1,'Area',false)
 const city=choose(1,'City',['Lahore','Islamabad','Karachi','Faisalabad'])
 const date=choose(1,'Date',Array.from({length:8},(_,i)=>dateAt(i))),slot=choose(1,'Time · Pakistan',[])
 const notes=input(1,'Order notes',false)
 const payment=el('div','payment-note')
 const paymentRef=field('Transaction ID / Sender Name','text')
 paymentRef.input.maxLength=160
 const later=el('input'),laterLabel=el('label','payment-choice')
 later.type='checkbox'
 later.onchange=()=>{paymentRef.input.disabled=later.checked}
 laterLabel.append(later,document.createTextNode('I will pay on delivery / via QR after placing order'))
 let method=methods[0],submitting=false
 methods.forEach((value,i)=>{
  const label=el('label','payment-choice'),radio=el('input')
  radio.type='radio';radio.name='method';radio.checked=i===0;radio.value=value
  radio.onchange=()=>{method=value;refresh()}
  label.append(radio,document.createTextNode(value));sections[2].append(label)
 })
 sections[2].append(payment)
 const error=el('p','checkout-error')
 error.setAttribute('role','alert')
 const place=el('button','pill primary','Place order')
 const promo=field('Promo code','text'),reply=el('p','form-status')
 reply.setAttribute('role','status')
 const apply=button('Apply',()=>{reply.textContent=store.applyPromo(promo.input.value)?'Promo applied.':'Invalid code.'},'pill')
 const promoForm=el('div','promo-form')
 promoForm.append(promo.wrapper,apply)
 promo.input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();apply.click()}}
 function totals(){
  const t=store.totals()
  if(type.value==='Pickup'){t.total-=t.delivery;t.delivery=0}
  return t
 }
 function slots(){
  const previous=slot.value
  const lead=lines().some(i=>products.find(p=>p.slug===i.slug)?.category==='cake')?3:0
  slot.replaceChildren()
  for(let h=10;h<22;h++){
   if(Date.parse(date.value+'T'+h+':00:00+05:00')<Date.now()+lead*3600000)continue
   const format=(n:number)=>(n%12||12)+(n<12?' AM':' PM')
   slot.add(new Option(format(h)+' – '+format(h+1),String(h)))
  }
  if([...slot.options].some(o=>o.value===previous))slot.value=previous
  if(!slot.length)slot.add(new Option('Choose a later date',''))
 }
 function refresh(){
  if(!store.getCart().length){
   root.replaceChildren(simplePage('Your cart is empty.'));return
  }
  const pickup=type.value==='Pickup'
  for(const control of [address,area,city])control.parentElement!.hidden=pickup
  slots()
  const rows=lines().map(item=>{
   const row=el('article','cart-row')
   const info=el('div')
   info.append(el('strong','',item.name),el('p','',[item.size,item.message].filter(Boolean).join(' · ')),stepper(item.qty,n=>store.setQty(item.slug,item.size,n,item.message),0))
   row.append(artwork(products.find(p=>p.slug===item.slug)!),info,el('span','',money(item.qty*item.rate)))
   return row
  })
  const t=totals()
  payment.replaceChildren()
  if(method===methods[1])payment.append(bankDetails(),paymentRef.wrapper,laterLabel)
  summary.replaceChildren(el('h2','','Your order'),...rows,promoForm,reply,amounts(t),error,place)
 }
 date.onchange=slots;type.onchange=refresh
 function validate(i:number){
  const normalized=phone.value.trim().replace(/^\+/,'').replace(/^0/,'92')
  const errors:[HTMLElement,string][]=[]
  if(i===0){
   if(!name.value.trim())errors.push([name,'Enter your full name.'])
   if(!/^923\d{9}$/.test(normalized))errors.push([phone,'Enter a Pakistani mobile number, e.g. 03164338095.'])
   if(!email.validity.valid)errors.push([email,'Check your email address.'])
  }
  if(i===1){
   if(type.value==='Delivery'&&!address.value.trim())errors.push([address,'Enter a delivery address.'])
   const old=slot.value
   slots()
   if(!old||old!==slot.value)errors.push([date,'Choose an available date and time. Cakes need three hours.'])
  }
  error.textContent=''
  if(!errors.length)return true
  const [field,message]=errors[0]
  sections[i].open=true
  error.textContent=message
  field.setAttribute('aria-invalid','true')
  field.addEventListener('input',()=>field.removeAttribute('aria-invalid'),{once:true})
  field.focus();field.scrollIntoView({block:'center'})
  return false
 }
 for(const i of [0,1])sections[i].append(button('Continue',()=>{
  if(validate(i)){sections[i].open=false;sections[i+1].open=true;sections[i+1].querySelector('summary')?.focus()}
 },'pill primary'))
 form.onsubmit=e=>{
  e.preventDefault()
  if(submitting||!store.getCart().length||!validate(0)||!validate(1))return
  submitting=true;place.disabled=true
  const pickup=type.value==='Pickup'
  const order:Order={id:makeOrderId(),createdAt:new Date().toISOString(),status:'Placed',payment:method,paymentRef:method===methods[1]?(later.checked?'Payment deferred':paymentRef.input.value.trim()):undefined,notes:notes.value.trim(),
   customer:{name:name.value.trim(),phone:phone.value.trim().replace(/^\+/,'').replace(/^0/,'92'),email:email.value.trim()},
   delivery:{type:type.value,address:pickup?brand.address:address.value.trim(),area:pickup?'':area.value.trim(),city:pickup?'Lahore':city.value,date:date.value,slot:slot.selectedOptions[0].text},
   items:lines(),totals:totals()}
  loadOrders()
  memory.unshift(order)
  if(!save()){
   memory.shift()
   submitting=false;place.disabled=false
   error.textContent='Could not save your order on this device. Your cart is still available.'
   return
  }
  window.dispatchEvent(new Event('jj-orders-updated'))
  store.clear()
  location.hash='/order/'+order.id

 }
 form.append(left,summary);root.append(el('h1','','Checkout'),form)
 refresh()
 const unsubscribe=store.subscribe(()=>{if(!submitting)refresh()})
 const syncSettings=(event:StorageEvent)=>{if(event.key===settingsKey&&!submitting)refresh()}
 window.addEventListener('storage',syncSettings)
 root.addEventListener('storydispose',()=>{unsubscribe();window.removeEventListener('storage',syncSettings)},{once:true})
 return root
}

function bankDetails(){
 const bank=settings(),panel=el('div','bank-details')
 for(const [label,value] of [['Bank',bank.bank],['Account title',bank.title],['Account / IBAN',bank.account],['Raast ID',bank.raast]]){
  if(value)panel.append(el('p','',label+' — '+value))
 }
 if(bank.qr){
  const img=el('img');img.src=bank.qr;img.alt='Payment QR';panel.append(img)
 }
 if(!panel.children.length)panel.append(el('p','','Bank details have not been configured.'))
 return panel
}
export function bill(o:Order){
 const paper=el('article','cash-memo')
 const logo=el('div','memo-logo');logo.innerHTML=medallion()
 paper.append(logo,el('strong','',brand.name+' · '+brand.tagline),el('h2','','Cash Memo'),el('p','','Memo no. '+o.id),el('p','',new Date(o.createdAt).toLocaleString('en-PK',{timeZone:'Asia/Karachi'})),el('p','',o.customer.name))
 const table=el('table')
 const heading=table.createTHead().insertRow()
 for(const label of ['Item','Size','Qty','Rate','Amount'])heading.append(el('th','',label))
 const body=table.createTBody()
 o.items.forEach((item,i)=>{
  const row=body.insertRow()
  row.style.animationDelay=i*.14+'s'
  for(const value of [item.name,item.size,item.qty,money(item.rate),money(item.rate*item.qty)])row.insertCell().textContent=String(value)
  if(item.message)row.cells[0].append(el('small','',item.message))
 })
 paper.append(table,amounts(o.totals),el('p','',o.payment),el('p','hand','Shukriya! Phir aaiye.'))
 if(o.payment===methods[1]||o.payment==='Bank transfer')paper.append(bankDetails())
 return paper
}
export function success(id:string){
 const o=memory.find(item=>item.id===id)
 if(!o)return simplePage('Order not found.','Check the order number on this device.')
 const root=el('section','shell success')
 const icon=el('div','check')
 icon.innerHTML='<svg width="62" height="62" viewBox="0 0 64 64"><path d="M10 33L25 48 55 15" fill="none" stroke="currentColor" stroke-width="5"/></svg>'
 const copy=button('Copy',async()=>{try{await navigator.clipboard.writeText(id);copy.textContent='Copied'}catch{copy.textContent=id}},'pill')
 root.append(icon,el('h1','','Shukriya, '+o.customer.name.split(/\s/)[0]+'!'),el('strong','',id),copy,el('p','','Order received.'))
 const support=link('Need help with your order? Chat on WhatsApp',whatsappUrl('Assalam o Alaikum JJ SWEETS! I need help with order '+id+'.'),'pill')
 support.target='_blank';support.rel='noopener noreferrer'
 const currentStatus=el('p','','Status — '+ownerStatus(o.status))
 const refreshStatus=()=>{currentStatus.textContent='Status — '+ownerStatus(memory.find(order=>order.id===id)?.status??o.status)}
 window.addEventListener('jj-orders-updated',refreshStatus)
 root.addEventListener('storydispose',()=>window.removeEventListener('jj-orders-updated',refreshStatus),{once:true})
 root.append(currentStatus,bill(o),button('Print / save bill',()=>window.print(),'pill'),link('Track this order','#/track?id='+id,'pill primary'),support,link('Continue shopping','#/menu','pill'))
 return root
}
export function track(){
 const root=el('section','shell order-page')
 const form=el('form','track-form'),id=field('Order ID','text',true),result=el('section')
 const params=new URLSearchParams(location.hash.split('?')[1])
 id.input.value=params.get('id')??memory.find(o=>o.id!==sample.id)?.id??''
 function show(){
  const order=memory.find(o=>o.id===id.input.value.trim().toUpperCase())
  result.replaceChildren()
  if(!order){result.textContent='No matching order on this device.';return}
  const list=el('ol','timeline'),index=ownerStates.indexOf(ownerStatus(order.status))
  result.append(el('strong','',ownerStatus(order.status)))
  if(index<4)ownerStates.slice(0,4).forEach((state,i)=>list.append(el('li',i<=index?'done':'',state)))
  result.append(list)
 }
 form.append(id.wrapper,el('button','pill primary','Track order'))
 form.onsubmit=e=>{e.preventDefault();show()}
 root.append(el('h1','','Track your order'),form,result)
 window.addEventListener('jj-orders-updated',show)
 root.addEventListener('storydispose',()=>window.removeEventListener('jj-orders-updated',show),{once:true})
 if(id.input.value)show()
 return root
}

const ownerStates=['New','Preparing','Out for Delivery','Delivered','Cancelled']
function ownerStatus(status:string){
 if(ownerStates.includes(status))return status
 if(status==='Out for delivery'||status===ownerStates[2])return ownerStates[2]
 return status==='Placed'||status==='New'?ownerStates[0]:ownerStates[1]
}
function updateStatus(id:string,status:string){
 loadOrders()
 const order=memory.find(o=>o.id===id)
 if(!order)return false
 const previous=order.status
 order.status=status
 if(save())return true
 order.status=previous
 return false
}
function cashMessage(o:Order){
 return ['*JJ SWEETS · Cash Memo*',o.id,'Assalam o Alaikum '+o.customer.name+'!', '',
  ...o.items.map(i=>i.qty+' × '+i.name+' ('+i.size+') — '+money(i.qty*i.rate)+(i.message?'\n   '+i.message:'')),
  '', 'Subtotal  '+money(o.totals.subtotal),'Delivery  '+money(o.totals.delivery),
  ...(o.totals.promo?['Discount  −'+money(o.totals.promo)]:[]),
  '*Total  '+money(o.totals.total)+'*',o.payment,'',
  [o.delivery.type,o.delivery.date,o.delivery.slot].filter(Boolean).join(' · '),
  'Status — '+ownerStatus(o.status),'','Shukriya! Phir aaiye.'].join('\n')
}
function dashboard(){
 const root=el('section','shell owner-orders')
 const layout=el('div','owner-layout'),list=el('div','owner-list'),preview=el('aside','owner-preview')
 const title=el('h1','','Orders'),notice=el('p','owner-notice')
 notice.setAttribute('role','status')
 const text=el('pre')
 text.setAttribute('aria-live','polite')
 const copy=button('Copy message',async()=>{
  try{await navigator.clipboard.writeText(text.textContent||'');copy.textContent='Copied'}
  catch{copy.textContent='Select and copy the message'}
 },'pill primary')
 preview.append(el('h2','','WhatsApp Cash Memo'),el('small','','Message preview'),text,copy)
 layout.append(list,preview)
 const stats=el('div','owner-stats')
 const alert=el('p','owner-notice');alert.setAttribute('role','alert')
 const simulate=button('Simulate New Order',()=>{
  loadOrders()
  memory.unshift({...sample,id:makeOrderId(),createdAt:new Date().toISOString(),customer:{...sample.customer,name:'Sample Customer'}})
  save()
  render()
 },'pill')
 root.append(title,stats,simulate,alert,notice,layout)
 let seen=new Set(memory.map(o=>o.id))
 let selected=''
 function render(){
  const fresh=memory.filter(order=>!seen.has(order.id))
  seen=new Set(memory.map(order=>order.id))
  if(fresh.length){
   alert.textContent='New order received · '+fresh[0].id
   chime()
  }
  const today=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Karachi'})
  const active=memory.filter(o=>ownerStatus(o.status)!=='Cancelled')
  const completed=active.filter(o=>ownerStatus(o.status)==='Delivered')
  const values=[['Today’s Orders',String(memory.filter(o=>new Date(o.createdAt).toLocaleDateString('en-CA',{timeZone:'Asia/Karachi'})===today).length)],['Total Revenue',money(completed.reduce((sum,o)=>sum+o.totals.total,0))],['Pending Orders',String(active.length-completed.length)],['Completed Orders',String(completed.length)]]
  stats.replaceChildren(...values.map(([label,value])=>{const card=el('div');card.append(el('small','',label),el('strong','',value));return card}))
  const orders=[...memory].sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt))
  if(!orders.some(o=>o.id===selected))selected=orders[0]?.id??''
  notice.textContent='Live updates across tabs in this browser · '+orders.length+' order'+(orders.length===1?'':'s')
  list.replaceChildren()
  preview.hidden=!orders.length
  if(!orders.length)list.append(el('p','','No orders yet.'))
  for(const order of orders){
   const row=el('article','owner-row')
   const head=el('div','owner-line')
   const date=el('small','',new Date(order.createdAt).toLocaleString('en-PK',{timeZone:'Asia/Karachi',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}))
   head.append(link(order.id,'#/order/'+order.id),date)
   const details=el('div','owner-line')
   details.append(el('h2','',order.customer.name),el('strong','',money(order.totals.total)))
   const items=el('ul')
   for(const item of order.items)items.append(el('li','',item.qty+' × '+item.name+' · '+item.size))
   const actions=el('div','owner-line')
   const status=el('select')
   status.setAttribute('aria-label','Status for '+order.id)
   const current=ownerStatus(order.status)

   for(const state of status.disabled?[current]:ownerStates)status.add(new Option(state,state,false,state===current))
   const pick=button('Preview memo',()=>{
    selected=order.id
    render()
    if(innerWidth<861)preview.scrollIntoView({block:'start'})
   },'owner-pick')
   pick.setAttribute('aria-pressed',String(selected===order.id))
   status.onchange=()=>{
    selected=order.id
    const saved=updateStatus(selected,status.value)
    render()
    if(!saved)notice.textContent='Could not save this change on this device.'
    list.querySelector<HTMLSelectElement>('.is-selected select')?.focus({preventScroll:true})
   }
   actions.append(status,pick)
   const phone=order.customer.phone?link(order.customer.phone,'tel:+'+order.customer.phone):el('span','','No phone')
   const address=[order.delivery.type,order.delivery.address,order.delivery.area,order.delivery.city].filter(Boolean).join(' · ')
   const print=button('Print Kitchen Slip / Cash Memo',()=>printMemo(order),'pill')
   actions.append(print)
   row.append(head,details,phone,el('p','',address),items,el('p','',[order.payment,order.paymentRef].filter(Boolean).join(' · ')),actions)
   if(order.id===selected){
    row.classList.add('is-selected')
    text.textContent=cashMessage(order)
    copy.textContent='Copy message'
   }
   list.append(row)
  }
 }
 window.addEventListener('jj-orders-updated',render)
 root.addEventListener('storydispose',()=>window.removeEventListener('jj-orders-updated',render),{once:true})
 render()
 return root
}

let audio:AudioContext|undefined
function enableAudio(){
 try{audio??=new AudioContext();void audio.resume().catch(()=>{})}catch{}
}
function chime(){
 if(audio?.state!=='running')return
 const tone=audio.createOscillator(),volume=audio.createGain(),now=audio.currentTime
 tone.frequency.setValueAtTime(660,now)
 tone.frequency.setValueAtTime(880,now+.13)
 volume.gain.setValueAtTime(.12,now)
 volume.gain.exponentialRampToValueAtTime(.001,now+.32)
 tone.connect(volume).connect(audio.destination)
 tone.start();tone.stop(now+.33)
}
function printMemo(order:Order){
 const modal=el('dialog','owner-print')
 const close=button('Close',()=>modal.close(),'pill')
 const slip=bill(order)
 slip.append(el('p','',[order.delivery.address,order.delivery.area,order.delivery.city].filter(Boolean).join(' · ')),el('p','',order.notes),el('p','',order.paymentRef??''))
 modal.append(close,button('Print / save',()=>window.print(),'pill primary'),slip)
 modal.addEventListener('close',()=>modal.remove(),{once:true})
 document.body.append(modal);modal.showModal()
}
function settingsView(){
 const form=el('form','owner-preview owner-settings'),current=settings()
 const bank=field('Bank Name','text'),title=field('Account Title','text'),account=field('Account Number / IBAN','text'),raast=field('Raast ID','text')
 const fee=field('Delivery Fee','number',true),threshold=field('Free Delivery Threshold','number',true)
 const upload=field('Payment QR image','file'),preview=el('img'),notice=el('p')
 notice.setAttribute('role','status')
 upload.input.accept='image/png,image/jpeg,image/webp'
 preview.alt='Saved payment QR'
 let qr=current.qr
 let qrLoading=false
 const showQR=()=>{preview.hidden=!qr;if(qr)preview.src=qr;else preview.removeAttribute('src')}
 showQR()
 for(const [input,value] of [[bank.input,current.bank],[title.input,current.title],[account.input,current.account],[raast.input,current.raast],[fee.input,String(current.fee)],[threshold.input,String(current.freeOver)]] as const)input.value=value
 fee.input.min='0';threshold.input.min='1'
 upload.input.onchange=()=>{
  const file=upload.input.files?.[0]
  if(!file)return
  if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>1500000){notice.textContent='Choose a PNG, JPG or WebP image under 1.5 MB.';return}
  const reader=new FileReader()
  qrLoading=true
  reader.onload=()=>{qrLoading=false;qr=String(reader.result);showQR();notice.textContent='QR ready to save.'}
  reader.onerror=()=>{qrLoading=false;notice.textContent='Could not read the image.'}
  reader.readAsDataURL(file)
 }
 form.onsubmit=event=>{
  event.preventDefault()
  if(qrLoading){notice.textContent='The QR is still loading.';return}
  try{
   localStorage.setItem(settingsKey,JSON.stringify({bank:bank.input.value.trim(),title:title.input.value.trim(),account:account.input.value.trim(),raast:raast.input.value.trim(),fee:Number(fee.input.value),freeOver:Number(threshold.input.value),qr}))
   window.dispatchEvent(new Event('jj-settings-updated'))
   notice.textContent='Settings saved.'
  }catch{notice.textContent='Could not save settings on this device.'}
 }
 form.append(el('h2','','Store & Bank Settings'),bank.wrapper,title.wrapper,account.wrapper,raast.wrapper,upload.wrapper,preview,
  button('Remove QR',()=>{qr='';showQR()},'pill'),fee.wrapper,threshold.wrapper,el('button','pill primary','Save settings'),notice)
 return form
}
export function ownerOrders(){
 const root=el('section','shell owner-portal')
 const key='jj-owner-session'
 let signedIn=false
 try{signedIn=sessionStorage.getItem(key)==='active'}catch{}
 let active:HTMLElement|undefined
 function disposePane(){active?.dispatchEvent(new Event('storydispose'));active=undefined}
 function render(){
  disposePane()
  root.replaceChildren()
  if(!signedIn){
   const form=el('form','owner-preview owner-login')
   const name=field('Email / Username','text',true),password=field('Password','password',true),notice=el('p')
   name.input.autocomplete='username';password.input.autocomplete='current-password'
   notice.setAttribute('role','status')
   form.onsubmit=event=>{
    event.preventDefault()
    if(name.input.value.trim().toLowerCase()!==ownerAuth.username||password.input.value!==ownerAuth.password){
     notice.textContent='Check your username and password.';return
    }
    try{sessionStorage.setItem(key,'active')}catch{}
    signedIn=true;enableAudio();render()
   }
   form.append(el('p','eyebrow','JJ SWEETS'),el('h1','','Owner Portal'),name.wrapper,password.wrapper,
    el('button','pill primary','Log in'),button('Demo Owner Login',()=>{
     name.input.value=ownerAuth.username;password.input.value=ownerAuth.password
     form.requestSubmit()
    },'pill'),notice)
   root.append(form)
   return
  }
  const tabs=el('nav','owner-line')
  tabs.setAttribute('aria-label','Store Manager')
  const orders=button('Live Orders',()=>show(false),'pill'),bank=button('Store & Bank Settings',()=>show(true),'pill')
  tabs.append(orders,bank,button('Logout',()=>{
   try{sessionStorage.removeItem(key)}catch{}
   signedIn=false;render()
  },'pill'))
  const content=el('div')
  function show(showSettings:boolean){
   disposePane()
   orders.setAttribute('aria-pressed',String(!showSettings))
   bank.setAttribute('aria-pressed',String(showSettings))
   active=showSettings?settingsView():dashboard()
   content.replaceChildren(active)
  }
  root.append(el('h1','','Store Manager'),tabs,content)
  show(false)
 }
 root.addEventListener('storydispose',disposePane,{once:true})
 root.addEventListener('pointerdown',enableAudio,{once:true})
 render()
 return root
}
