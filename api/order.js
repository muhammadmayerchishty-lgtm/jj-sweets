import {confirmationMessage} from '../src/config/confirmation.js'

const text=(v,max=200)=>typeof v==='string'&&v.length<=max
const amount=n=>Number.isSafeInteger(n)&&n>=0
function valid(o){
 const c=o?.customer,d=o?.delivery,t=o?.totals
 if(!c||!d||!t||!text(o.id)||!/^JJ-\d{6}-[A-Z0-9]{4}$/.test(o.id)||!text(c.name)||!c.name.trim()||!text(c.phone)||!/^923\d{9}$/.test(c.phone))return false
 if(!text(c.email)||!text(o.notes)||!text(o.createdAt)||!Number.isFinite(Date.parse(o.createdAt))||o.status!=='Placed')return false
 if(!['Cash on delivery','Bank transfer','Easypaisa','JazzCash','Card (DEMO)'].includes(o.payment))return false
 if(!['Delivery','Pickup'].includes(d.type)||![d.date,d.slot,d.address,d.city].every(v=>text(v)&&v.trim())||!text(d.area))return false
 if(!Array.isArray(o.items)||!o.items.length||o.items.length>80)return false
 if(!o.items.every(i=>i&&[i.slug,i.name,i.size].every(v=>text(v)&&v.trim())&&text(i.message??'',30)&&amount(i.rate)&&i.rate>0&&amount(i.qty)&&i.qty>0))return false
 return [t.subtotal,t.delivery,t.promo,t.total,t.count].every(amount)&&t.count===o.items.reduce((n,i)=>n+i.qty,0)&&t.subtotal===o.items.reduce((n,i)=>n+i.rate*i.qty,0)&&t.total===t.subtotal+t.delivery-t.promo
}
async function send(url,data,headers={}){
 const response=await fetch(url,{method:'POST',signal:AbortSignal.timeout(5000),headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(data)})
 return response.ok
}
export default async function handler(req,res){
 const reply=(code,data)=>res.status(code).json(data)
 try{
  if(req.method!=='POST')return reply(405,{ok:false})
  if(Number(req.headers?.['content-length'])>20480)return reply(413,{ok:false})
  const raw=typeof req.body==='string'?req.body:JSON.stringify(req.body??null)
  if(Buffer.byteLength(raw)>20480)return reply(413,{ok:false})
  let order
  try{order=JSON.parse(raw)}catch{return reply(400,{ok:false})}
  if(!valid(order))return reply(400,{ok:false})
  const {ORDER_WEBHOOK_URL,WHATSAPP_TOKEN,WHATSAPP_PHONE_ID,WHATSAPP_TEMPLATE_NAME}=process.env
  const fields={name:order.customer.name,id:order.id,total:'Rs. '+order.totals.total.toLocaleString('en-US')}
  const confirmationText=confirmationMessage.replace(/\{(name|id|total)\}/g,(_,key)=>fields[key])
  const jobs=[]
  if(ORDER_WEBHOOK_URL)jobs.push(send(ORDER_WEBHOOK_URL,{...order,confirmationText}))
  if(WHATSAPP_TOKEN&&WHATSAPP_PHONE_ID&&WHATSAPP_TEMPLATE_NAME){
   const parameters=Object.values(fields).map(text=>({type:'text',text}))
   jobs.push(send('https://graph.facebook.com/v23.0/'+WHATSAPP_PHONE_ID+'/messages',{messaging_product:'whatsapp',to:order.customer.phone,type:'template',template:{name:WHATSAPP_TEMPLATE_NAME,language:{code:'en_US'},components:[{type:'body',parameters}]}},{Authorization:'Bearer '+WHATSAPP_TOKEN}))
  }
  if(!jobs.length)return reply(200,{ok:true,mode:'demo'})
  if(!(await Promise.all(jobs)).every(Boolean))return reply(502,{ok:false})
  return reply(200,{ok:true,mode:'connected'})
 }catch{return reply(502,{ok:false})}
}
