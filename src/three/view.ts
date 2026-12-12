import * as T from 'three'
import {products,type Product} from '../data/products'
import {disposeTree} from '../story/mascot'
import {modelFor,studio,shadow,labelTexture} from './cakes'
import {button,link,artwork,addProduct,reduced} from '../components/shop-ui'
import {el} from '../lib/dom'
import {money} from '../lib/format'

export function turntable(root:HTMLElement){
 const stage=root.querySelector<HTMLElement>('[data-turntable]')
 const product=products.find(p=>p.slug===stage?.dataset.turntable)
 if(!stage||!product)return
 const note=root.querySelector<HTMLInputElement>('input[maxlength="30"]')
 let cleanup:(()=>void)|undefined
 function stop(){cleanup?.();cleanup=undefined}
 function start(host:HTMLElement,p:Product){
  if(cleanup||document.hidden)return
  const scene=new T.Scene()
  const abort=new AbortController(),signal=abort.signal
  let renderer:T.WebGLRenderer|undefined,frame=0,release=()=>{}
  cleanup=()=>{
   abort.abort();cancelAnimationFrame(frame);release();disposeTree(scene)
   renderer?.domElement.remove();renderer?.dispose()
  }
  try{
   const gl=new T.WebGLRenderer({alpha:true,antialias:true})
   renderer=gl
   release=studio(gl,scene)
   const camera=new T.PerspectiveCamera(34,1,.01,90)
   const model=modelFor(p)
   const box=new T.Box3().setFromObject(model),width=box.max.x*2
   const base=new T.Mesh(new T.CylinderGeometry(width*.51,width*.5,.06,56),new T.MeshStandardMaterial({color:0xd9a441,metalness:.62,roughness:.34}))
   base.position.y=-.53
   const shade=shadow();shade.position.y=-.58;shade.scale.setScalar(width*.65)
   const spot=new T.SpotLight(0xffe0b4,60)
   spot.position.set(2,4,3)
   scene.add(model,base,shade,spot,new T.HemisphereLight(0xfff2d9,0x84563a,1.8))
   const surface=gl.domElement
   surface.setAttribute('aria-label',p.name+' · Drag to rotate')
   host.append(surface)
   let zoom=1,speed=0,last=0
   function resize(){
    const w=host.clientWidth,h=host.clientHeight
    if(!w||!h)return
    gl.setPixelRatio(Math.min(2,devicePixelRatio));gl.setSize(w,h,false)
    camera.aspect=w/h
    camera.position.set(0,.58,1).normalize().multiplyScalar(Math.max(width*2.35,width*2.1/camera.aspect,3)/zoom)
    camera.lookAt(0,0,0);camera.updateProjectionMatrix()
    gl.render(scene,camera)
   }
   const observer=new ResizeObserver(resize);observer.observe(host)
   signal.addEventListener('abort',()=>observer.disconnect())
   let decal:T.Mesh|undefined
   function write(){
    if(decal)disposeTree(decal)
    if(note?.value){
     const geo=new T.PlaneGeometry(width*.57,width*.14,36,1)
     const pos=geo.attributes.position
     for(let i=0;i<pos.count;i++)pos.setY(i,pos.getY(i)+pos.getX(i)**2*.23)
     decal=new T.Mesh(geo,new T.MeshBasicMaterial({map:labelTexture(note.value.slice(0,30),1024,200),transparent:true,depthWrite:false,side:T.DoubleSide}))
     decal.rotation.x=-Math.PI/2
     decal.position.y=p.spec.topping==='none'?.511:.505-(p.spec.topping==='cherries'?.275:p.spec.topping==='strawberries'?.235:.15)
     model.add(decal);model.rotation.y=0;speed=0
    }
    resize()
   }
   note?.addEventListener('input',write,{signal})
   write()
   const points=new Map<number,T.Vector2>()
   function distance(){const [a,b]=[...points.values()];return b?a.distanceTo(b):0}
   surface.onpointerdown=e=>{surface.setPointerCapture(e.pointerId);points.set(e.pointerId,new T.Vector2(e.clientX,e.clientY))}
   surface.onlostpointercapture=e=>{points.delete(e.pointerId)}
   surface.onpointermove=e=>{
    const point=points.get(e.pointerId)
    if(!point)return
    const before=distance()
    speed=(e.clientX-point.x)*.009
    point.set(e.clientX,e.clientY)
    if(before){zoom=T.MathUtils.clamp(zoom*distance()/before,.8,1.3);speed=0;resize()}
    else {model.rotation.y+=speed;gl.render(scene,camera)}
   }
   surface.onwheel=e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom-e.deltaY*.001,.8,1.3);resize()}
   surface.addEventListener('webglcontextlost',stop,{signal})
   function loop(now:number){
    if(!points.size){
     model.rotation.y+=speed+(note?.value?0:Math.min(50,now-last)*.00027)
     speed*=.93
    }
    last=now;gl.render(scene,camera)
    frame=requestAnimationFrame(loop)
   }
   if(!reduced())frame=requestAnimationFrame(loop)
  }catch{stop()}
 }
 let visible=false
 const sync=()=>visible&&!document.hidden&&(!stage.querySelector('.photo-switch')||stage.classList.contains('show-model'))?start(stage,product):stop()
 const mode=new MutationObserver(sync)
 mode.observe(stage,{attributes:true,attributeFilter:['class']})
 const io=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync()})
 io.observe(stage)
 document.addEventListener('visibilitychange',sync)
 root.addEventListener('storydispose',()=>{mode.disconnect();io.disconnect();document.removeEventListener('visibilitychange',sync);stop()},{once:true})
}
export function quick(p:Product){
 const modal=el('dialog','quick')
 const stage=el('div','product-stage')
 stage.dataset.turntable=p.slug
 const art=artwork(p)
 stage.append(art)
 const size=p.sizes[0]
 modal.append(button('Close',()=>modal.close(),'pill'),stage,el('h2','',p.name),el('p','',money(size.price)),button('Add to cart',()=>{addProduct(p,size.label,1,stage);modal.close()},'pill primary'),link('Sizes & details','#/product/'+p.slug,'pill'))
 document.body.append(modal);modal.showModal();turntable(modal)
 document.body.classList.add('dialog-open')
 window.dispatchEvent(new Event('panostate'))
 const leave=()=>modal.close()
 window.addEventListener('hashchange',leave)
 modal.onclose=()=>{
  window.removeEventListener('hashchange',leave)
  modal.dispatchEvent(new Event('storydispose'));modal.remove()
  document.body.classList.remove('dialog-open');window.dispatchEvent(new Event('panostate'))
 }
}
