
import './styles/tokens.css'
import './styles/base.css'
import './styles/storefront.css'
import {brand} from './config/brand'
import {copy} from './config/storefront'
import {products} from './data/products'
import {loadLogoOverride} from './brand/logo'
import {revealOnScroll} from './lib/reveal'
import {createRouter} from './router'
import {brandView} from './views/brand'
import {contactView,menuView,productView,simplePage} from './views/storefront'
import {mountChrome} from './components/chrome'
import {reduced} from './components/shop-ui'
import {story} from './story/index'
import {openPano} from './pano/PanoViewer'
import {checkout,success,track,ownerOrders} from './views/orders'
import {turntable} from './three/view'
import './styles/premium.css'

function updateUnit(){
 if(!innerWidth||!innerHeight)return
 const unit=innerWidth>820?Math.min(innerWidth/1440,innerHeight/900):Math.min(innerWidth/390,innerHeight/780)
 document.documentElement.style.setProperty('--u',unit+'px')
}
function view(path:string){
 if(path==='/'||path==='/look')return story()
 if(path==='/brand')return brandView()
 if(path==='/menu')return menuView()
 if(path==='/contact')return contactView()
 if(path==='/checkout')return checkout()
 if(path==='/owner'||path==='/orders')return ownerOrders()
 if(path==='/track')return track()
 if(path.startsWith('/order/'))return success(path.slice(7))
 const product=products.find(p=>path==='/product/'+p.slug)
 return product?productView(product):simplePage(copy.missing)
}
const app=document.querySelector<HTMLElement>('#app')!
try{
 updateUnit()
 window.addEventListener('resize',updateUnit)
 let chrome:ReturnType<typeof mountChrome>|undefined
 try{chrome=mountChrome(app)}catch(error){console.warn(error)}
 let revision=0
 let animation:Animation|undefined
 function render(path:string,animate=true){
  const current=++revision
  animation?.cancel()
  chrome?.update(path)
  const old=app.firstElementChild
  const motion=animate&&old&&!document.hidden&&!reduced()
  function commit(){
   if(current!==revision)return
   old?.dispatchEvent(new Event('storydispose'))
   try{
    const page=view(path)
    app.replaceChildren(page)
    const heading=page.querySelector('h1')
    document.title=path==='/'?brand.name:(path==='/look'?'Look inside':heading?.textContent??brand.name)+' | '+brand.name
    if(old&&animate){
     window.scrollTo(0,0)
     heading?.setAttribute('tabindex','-1')
     heading?.focus({preventScroll:true})
    }
    page.dispatchEvent(new Event('storymount'))
    turntable(page)
    if(path==='/look')openPano()
    const beat=Number(new URLSearchParams(location.hash.split('?')[1]??'').get('beat'))
    if(path==='/'&&(beat===2||beat===3||beat===4)){
     const still=page.querySelectorAll('.story-still')[beat]
     if(still)still.scrollIntoView()
     else window.scrollTo(0,page.offsetTop+(page.offsetHeight-innerHeight)*(beat===2?.35:beat===3?.59:.75))
    }
    revealOnScroll(page)
    if(motion)animation=page.animate([{opacity:0,transform:'translateY(calc(16 * var(--u)))'},{opacity:1,transform:'none'}],450)
   }catch(error){console.warn(error);app.replaceChildren(menuView())}
  }
  if(motion&&old){
   animation=old.animate([{opacity:1},{opacity:0}],{duration:250,fill:'forwards'})
   void animation.finished.then(commit,()=>{})
  }else commit()
 }
 createRouter(path=>render(path))
 void loadLogoOverride().then(active=>{
  if(!active)return
  const icon=document.querySelector<HTMLLinkElement>('link[rel=icon]')
  if(icon)icon.href='/brand/logo.svg'
  chrome?.updateLogos()
  if(location.hash==='#/brand')render('/brand',false)
 }).catch(console.warn)
}catch(error){console.warn(error);app.replaceChildren(simplePage(brand.name,brand.tagline,true))}
