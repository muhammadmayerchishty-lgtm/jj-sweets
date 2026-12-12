import * as T from 'three'
import {medallion} from '../brand/logo'
import {el} from '../lib/dom'
import {store} from '../lib/store'
import {button,reduced} from '../components/shop-ui'
import {paint} from '../story/scenes'
import {disposeTree} from '../story/mascot'
import './viewer.css'

export const panorama={fullSphere:true,image:'/images/stocked-counter.webp'}
const spots=[

 {label:'Kitchen',yaw:-90,pitch:5,path:'/?beat=3'},
 {label:'Packing counter',yaw:90,pitch:1,path:'/?beat=4'},

]
const rad=T.MathUtils.degToRad
const limit=T.MathUtils.clamp
function direction(yaw:number,pitch:number){
 return new T.Vector3(Math.sin(rad(yaw))*Math.cos(rad(pitch)),Math.sin(rad(pitch)),-Math.cos(rad(yaw))*Math.cos(rad(pitch)))
}
export function openPano(origin=document.activeElement){
 if(document.querySelector('.pano'))return
 const dialog=el('dialog','pano')
 dialog.setAttribute('aria-label','Look inside')
 const abort=new AbortController(),signal=abort.signal
 const closeButton=button('Close',()=>close(),'pill primary')
 const mark=el('div','pano-logo')
 mark.innerHTML=medallion()
 const hint=el('p','pano-hint','Drag to look around')
 const tilt=button('Tilt to look',enableTilt,'pill primary pano-tilt')
 const rect=origin?.getBoundingClientRect()
 const center=rect?.width?(rect.left+rect.width/2)+'px '+(rect.top+rect.height/2)+'px':'50% 50%'
 const frames=['circle(0 at '+center+')','circle(150vmax at '+center+')']
 let disposed=false,raf=0,finish=()=>{}
 const links=spots.map(spot=>button(spot.label,()=>close(spot.path==='/checkout'&&!store.totals().count?'/menu':spot.path),'hotspot'))
 dialog.append(mark,closeButton,hint,tilt,...links)
 document.body.append(dialog)
 dialog.showModal()
 document.body.classList.add('dialog-open')
 window.dispatchEvent(new Event('panostate'))
 if(!reduced())dialog.animate(frames.map(clipPath=>({clipPath})),{duration:600,easing:'ease-out'})
 async function close(path?:string,immediate=false){
  if(disposed)return
  disposed=true
  cancelAnimationFrame(raf)
  if(!immediate&&!reduced())await dialog.animate([...frames].reverse().map(clipPath=>({clipPath})),600).finished.catch(()=>{})
  abort.abort();finish();dialog.close();dialog.remove()
  document.body.classList.remove('dialog-open')
  window.dispatchEvent(new Event('panostate'))
  if(path){
   if(location.hash==='#'+path)window.dispatchEvent(new Event('hashchange'))
   else location.hash=path
  }
  else if(!immediate&&location.hash.startsWith('#/look'))location.hash='/'
  else if(origin instanceof HTMLElement)origin.focus()
 }
 window.addEventListener('hashchange',()=>close(undefined,true),{signal})
 dialog.oncancel=e=>{e.preventDefault();void close()}
 dialog.onkeydown=e=>{
  if(e.key!=='Tab')return
  const nodes=[...dialog.querySelectorAll('button')].filter(b=>b.getClientRects().length)
  if(e.shiftKey&&document.activeElement===nodes[0]){e.preventDefault();nodes.at(-1)?.focus()}
  else if(!e.shiftKey&&document.activeElement===nodes.at(-1)){e.preventDefault();nodes[0].focus()}
 }
 let yaw=0,pitch=0,vx=0,vy=0,px=0,py=0,drag=false,last=performance.now()
 async function enableTilt(){
  try{
   const api=DeviceOrientationEvent as typeof DeviceOrientationEvent & {requestPermission?:()=>Promise<string>}
   if(api.requestPermission&&await api.requestPermission()!=='granted')throw Error()
   let initial:number|undefined
   window.addEventListener('deviceorientation',e=>{
    if(e.beta===null||e.gamma===null)return
    initial??=e.beta
    yaw=e.gamma*1.7;pitch=initial-e.beta;last=performance.now()
   },{signal})
   tilt.hidden=true
  }catch{tilt.textContent='Tilt unavailable'}
 }
 const image=new Image()
 image.alt=''
 image.src=panorama.image
 const turn=(degrees:number)=>{
  yaw+=degrees;vx=vy=px=py=0;last=performance.now()
  redraw()
 }
 let redraw=()=>{}
 const controls=el('div','pano-controls')
 controls.append(button('←',()=>turn(-45),'pill primary'),hint,button('→',()=>turn(45),'pill primary'))
 controls.firstElementChild?.setAttribute('aria-label','Look left')
 controls.lastElementChild?.setAttribute('aria-label','Look right')
 dialog.append(controls)
 dialog.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){turn(e.key==='ArrowRight'?15:-15);e.preventDefault()}
 })
 let flat=false
 function still(){
  if(flat||disposed)return
  flat=true
  cancelAnimationFrame(raf)
  tilt.hidden=true
  const canvas=el('canvas')
  dialog.prepend(canvas)
  const ctx=canvas.getContext('2d')
  if(!ctx){
   canvas.replaceWith(image);controls.hidden=true;dialog.classList.add('pano-still')
   links.forEach(node=>{node.hidden=false;node.style.transform=''})
   return
  }
  const panels=['interior-counter','packing','street-open','kitchen'].map((name,i)=>{
   const frame=i===0?image:new Image()
   if(i)frame.src='/image/scenes/'+name+'.webp'
   return frame
  })
  const placeholder=paint('interior-counter')
  let width=1
  redraw=()=>{
   if(disposed||document.hidden)return
   const w=canvas.width,h=canvas.height
   width=Math.max(w,h*1.42)
   const center=yaw/90,nearest=Math.round(center)
   for(let j=nearest-1;j<=nearest+1;j++){
    const frame=panels[(j%4+4)%4]
    const src=frame.naturalWidth?frame:placeholder
    const x=Math.round((w-width)/2+(j-center)*width)
    const scale=Math.max(width/src.width,h/src.height)
    const sw=width/scale,sh=h/scale
    ctx.drawImage(src,(src.width-sw)/2,(src.height-sh)/2,sw,sh,x,0,Math.ceil(width)+1,h)
   }
   links.forEach((node,i)=>{
    const spot=spots[i],delta=T.MathUtils.euclideanModulo(spot.yaw-yaw+180,360)-180
    const x=(.5+delta*width/(90*w))*innerWidth
    node.hidden=x<0||x>innerWidth
    node.style.transform='translate('+limit(x,82,innerWidth-82)+'px,'+(.5-spot.pitch/90)*innerHeight+'px) translate(-50%,-50%)'
   })
  }
  const resize=()=>{
   const ratio=Math.min(devicePixelRatio,1.5)
   canvas.width=innerWidth*ratio;canvas.height=innerHeight*ratio;redraw()
  }
  let start=0
  canvas.onpointerdown=e=>{start=e.clientX;canvas.setPointerCapture(e.pointerId)}
  canvas.onpointermove=e=>{
   if(!canvas.hasPointerCapture(e.pointerId))return
   turn((start-e.clientX)*90*canvas.width/(innerWidth*width));start=e.clientX
  }
  panels.forEach(frame=>frame.decode().then(redraw).catch(()=>{}))
  window.addEventListener('resize',resize,{signal})
  document.addEventListener('visibilitychange',redraw,{signal})
  resize()
 }
 if(reduced()){still();return}
 try{
  const renderer=new T.WebGLRenderer({antialias:false})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.1,50)
  finish=()=>{disposeTree(scene);renderer.dispose();renderer.domElement.remove()}
  const surface=renderer.domElement
  dialog.prepend(surface)
  const room=paint('interior-counter'),g=room.getContext('2d')!
  g.drawImage(paint('kitchen'),1100,40,435,913,0,220,315,642)
  g.drawImage(paint('packing'),45,350,410,545,1200,392,336,450)
  const texture=new T.CanvasTexture(room)
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
  let full=false
  function sphere(){
   const geo=new T.SphereGeometry(10,96,48,rad(full?90:170),rad(full?360:200),rad(full?0:45),rad(full?180:90))
   geo.scale(-1,1,1)
   return geo
  }
  const wall=new T.Mesh(sphere(),new T.MeshBasicMaterial({map:texture}))
  scene.add(wall,new T.Mesh(new T.SphereGeometry(23,32,16),new T.MeshBasicMaterial({side:T.BackSide,color:0x25180f})))
  scene.fog=new T.Fog(0x25180f,11,22)
  void image.decode().then(async ()=>{
   if(disposed)return
   full=panorama.fullSphere
   let source:HTMLImageElement|HTMLCanvasElement=image
   if(full&&image.width!==image.height*2){
    const wrap=document.createElement('canvas')
    wrap.width=3072;wrap.height=1536
    const pen=wrap.getContext('2d')!
    pen.fillStyle='#3b2417';pen.fillRect(0,0,3072,1536)
    const load=async(name:string)=>{
     const frame=new Image()
     frame.src='/image/scenes/'+name+'.webp'
     try{await frame.decode();return frame}catch{return image}
    }
    const [left,right,back]=await Promise.all([load('kitchen'),load('packing'),load('street-open')])
    if(disposed)return
    const walls=[back,left,image,right,back]
    walls.forEach((wall,i)=>{
     const x=i*768-384
     pen.drawImage(wall,x,468,768,600)
     const edge=pen.createLinearGradient(x,0,x+768,0)
     edge.addColorStop(0,'#27180f');edge.addColorStop(.09,'transparent');edge.addColorStop(.91,'transparent');edge.addColorStop(1,'#27180f')
     pen.fillStyle=edge;pen.fillRect(x,468,768,600)
    })
    const shade=pen.createLinearGradient(0,0,0,1536)
    shade.addColorStop(.195,'#3b2417');shade.addColorStop(.32,'transparent');shade.addColorStop(.68,'transparent');shade.addColorStop(.805,'#3b2417')
    pen.fillStyle=shade;pen.fillRect(0,0,3072,1536)
    source=wrap
   }
   texture.image=source;texture.needsUpdate=true
   wall.geometry.dispose();wall.geometry=sphere()
  }).catch(()=>{})
  function resize(){
   camera.aspect=innerWidth/innerHeight
   camera.fov=Math.min(58,T.MathUtils.radToDeg(2*Math.atan(2.1/camera.aspect)))
   camera.updateProjectionMatrix()
   renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight)
  }
  resize();window.addEventListener('resize',resize,{signal})
  surface.onpointerdown=e=>{drag=true;vx=vy=0;surface.setPointerCapture(e.pointerId)}
  surface.onlostpointercapture=()=>{drag=false}
  surface.onpointermove=e=>{
   last=performance.now()
   if(drag){
    vx=-e.movementX*.17;vy=e.movementY*.14
    yaw+=vx;pitch+=vy
   }else if(e.pointerType==='mouse'){
    px=(e.clientX/innerWidth-.5)*6;py=(.5-e.clientY/innerHeight)*6
   }
  }
  if((location.search+location.hash).includes('?debug')){
   const panel=el('div','pano-picker'),value=el('output')
   panel.append(value,button('Copy',()=>navigator.clipboard.writeText(value.value).catch(()=>{}),'pill primary'))
   dialog.append(panel)
   surface.onclick=e=>{
    const ray=new T.Vector3(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2,.5).unproject(camera).normalize()
    value.value=JSON.stringify({yaw:+T.MathUtils.radToDeg(Math.atan2(ray.x,-ray.z)).toFixed(2),pitch:+T.MathUtils.radToDeg(Math.asin(ray.y)).toFixed(2)})
   }
  }
  let lastView=""
  function render(){
   if(flat||disposed||document.hidden||!dialog.open)return
   if(!drag){
    yaw+=vx;pitch+=vy;vx=Math.abs(vx)<.001?0:vx*.9;vy=Math.abs(vy)<.001?0:vy*.9
    
   }
   const half=camera.fov/2
   pitch=limit(pitch,full?-5:half-44,full?5:44-half)
   const y=limit(pitch+py,full?-5:half-44,full?5:44-half)
   const edge=99-T.MathUtils.radToDeg(Math.atan2(Math.tan(rad(half))*camera.aspect,Math.cos(rad(y))-Math.sin(rad(Math.abs(y)))*Math.tan(rad(half))))
   if(!full)yaw=limit(yaw,-edge,edge)
   const view=[yaw+px,y,innerWidth,innerHeight,texture.version].join('/')
   if(lastView===view){raf=requestAnimationFrame(render);return}
   lastView=view
   camera.lookAt(direction(full?yaw+px:limit(yaw+px,-edge,edge),y))
   renderer.render(scene,camera)
   links.forEach((node,i)=>{
    const spot=spots[i],point=direction(spot.yaw,spot.pitch).multiplyScalar(9).project(camera)
    node.hidden=point.z>1||Math.abs(point.x)>1||Math.abs(point.y)>1
    if(!node.hidden)node.style.transform='translate('+limit((1+point.x)*innerWidth/2,85,innerWidth-85)+'px,'+limit((1-point.y)*innerHeight/2,95,innerHeight-80)+'px) translate(-50%,-50%)'
   })
   raf=requestAnimationFrame(render)
  }
  document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(raf);render()},{signal})
  surface.addEventListener('webglcontextlost',()=>{finish();still()},{signal})
  render()
 }catch{finish();still()}
}
