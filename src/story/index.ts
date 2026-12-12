import {cakeRail} from './cakeRail'
import {display} from '../three/display'
import {interior} from './interior'
import {openPano} from '../pano/PanoViewer'
import * as T from 'three'
import {scenes,storyCopy,clamp,ease,type SceneConfig} from './scenes'
import {Actor,disposeTree,portrait} from './mascot'
import {Street} from './street'
import {el} from '../lib/dom'
import {link,button} from '../components/shop-ui'
import {calibrator} from './tools'
import './story.css'

function words(i:number){
 const copy=storyCopy[i],group=el('section','story-copy')
 const title=el(i===0?'h1':'h2')
 copy.title.split(' ').forEach((word,index)=>{
  const part=el('span','',word+' ')
  part.style.animationDelay=index*80+'ms'
  title.append(part)
 })
 group.append(el('p','eyebrow',copy.eyebrow),title,el('p','',copy.sub))
 return group
}
export function story(){
 const root=el('div','journey')
 const stage=el('div','story-stage')
 const skip=link('Skip to menu','#/menu','story-skip')
 const configs=scenes()
 const beats=configs.map((_,i)=>words(i))
 const cue=el('p','story-cue','Scroll to open the shop ↓')
 const rail=el('nav','story-rail')
 const flash=el('div','story-flash')
 const dots=configs.map((scene,i)=>{
  const dot=button('',()=>window.scrollTo(0,root.offsetTop+(root.offsetHeight-innerHeight)*(i===1?.273:i===2?.35:scene.range[0]+.025)))
  dot.setAttribute('aria-label',storyCopy[i].title)
  return dot
 })
 rail.append(...dots)
 const tour=button('360° · Look inside',()=>openPano(tour),'tour-launch')
 const menu=link('Explore cakes  ›','#/menu','story-menu')
 stage.append(...beats,rail,cue,flash,skip,tour,menu)
 root.append(stage)
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 let teardown=()=>{}
 function still(){
  teardown()
  root.className='story-stills'
  root.replaceChildren(skip,...configs.map((s,i)=>{
   const panel=el('section','story-still')
   const photo=el('img')
   photo.alt=''
   photo.onerror=()=>{
    photo.onerror=null
    s.painter().toBlob(blob=>{
     if(!blob)return
     const url=URL.createObjectURL(blob)
     photo.onload=()=>URL.revokeObjectURL(url);photo.src=url
    })
   }
   photo.src=s.background
   panel.append(photo,words(i))
   if(i===0)panel.append(tour)
   if(i===2)panel.append(cakeRail().root)
   if(i===2)panel.append(button('Look around',()=>openPano(),'story-action'))
   if(i<2){
    const man=el('img','still-man')
    man.alt='Chacha JJ'
    portrait('idle').toBlob(blob=>{
     if(!blob)return
     const url=URL.createObjectURL(blob)
     man.onload=()=>URL.revokeObjectURL(url)
     man.src=url
    })
    panel.append(man)
   }
   return panel
  }))
 }
 function mount(){
  if(!root.isConnected)return
  if(motion.matches){still();return}
  try{
   const renderer=new T.WebGLRenderer({antialias:false,alpha:false})
   let raf=0,alive=true,visible=true,last=0,clock=0,intro=0,first=true,progress=0,index=-1
   const graph=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.01,80)
   const abort=new AbortController(),signal=abort.signal
   const textures=new Map<string,T.Texture>()
   const street=new Street()
   const surface=new T.CanvasTexture(street.sheet)
   surface.colorSpace=T.SRGBColorSpace
   surface.generateMipmaps=false;surface.minFilter=T.LinearFilter
   function plane(z:number){
    const mesh=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({transparent:true,depthWrite:false}))
    mesh.position.z=z;mesh.renderOrder=z*100
    graph.add(mesh)
    return mesh
   }
   const base=plane(0),effect=plane(.001),next=plane(.65)
   base.material.transparent=false
   base.material.depthWrite=true
   effect.renderOrder=1
   const key=new T.DirectionalLight(0xffe1bc,2.3),rim=new T.DirectionalLight(0xb7dfff,2)
   key.position.set(-3,5,4);rim.position.set(4,2,-2)
   graph.add(key,rim,new T.AmbientLight(0xfff3da,1))
   let width=1,height=1,cx=0,cy=0
   function sceneToWorld(u:number,v:number,zOffset=0){
    return new T.Vector3(cx+(u-.5)*width,cy+(.5-v)*height,zOffset)
   }
   const actor=new Actor(graph,sceneToWorld,()=>height)
   actor.root.renderOrder=5
   const showcase=display(stage,graph,camera,renderer,actor,sceneToWorld)
   const rooms=interior(stage,graph,camera,actor,sceneToWorld)
   const tools=calibrator(stage,()=>configs[Math.max(0,index)],(u,v)=>sceneToWorld(u,v).project(camera))
   const observer=new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting
    restart()
   })
   teardown=()=>{
    alive=false;cancelAnimationFrame(raf);abort.abort();observer.disconnect()
    showcase.dispose();rooms.dispose();tools?.dispose();actor.dispose();disposeTree(graph)
    textures.forEach(t=>t.dispose());textures.clear();surface.dispose()
    renderer.dispose();renderer.domElement.remove()
   }
   renderer.domElement.addEventListener('webglcontextlost',still,{signal})
   stage.prepend(renderer.domElement)
   if(location.hash.includes('beat='))stage.classList.add('ready')
   function resize(){
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.4,Math.sqrt(2100000/(innerWidth*innerHeight))));renderer.setSize(innerWidth,innerHeight)
    camera.aspect=innerWidth/innerHeight
   }
   resize()
   window.addEventListener('resize',resize,{signal})
   let lastPaint=-1,paintProgress=-1,paintIntro=-1
   let mx=0,my=0,px=0,py=0
   stage.addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse'&&innerWidth>820){mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5}
   },{signal})
   function texture(s:SceneConfig,closed=false){
    const path=closed?s.closed!:s.background
    const cached=textures.get(path)
    if(cached)return cached
    const t=new T.CanvasTexture(s.painter(closed))
    t.colorSpace=T.SRGBColorSpace;t.anisotropy=2
    textures.set(path,t)
    const img=new Image()
    img.onload=()=>{if(alive&&textures.get(path)===t){t.image=img;t.needsUpdate=true;if(closed||index>0)stage.classList.add('ready');lastPaint=-1}}
    img.onerror=()=>stage.classList.add('ready')
    img.src=path
    return t
   }
   function select(i:number){
    index=i
    if(i>0)stage.classList.add('ready')
    menu.hidden=i!==0&&i!==5
    tour.hidden=i!==0
    const near=configs.slice(Math.max(0,i-1),i+2).flatMap(s=>[s.background,s.closed])
    textures.forEach((t,path)=>{if(!near.includes(path)){t.dispose();textures.delete(path)}})
    const s=configs[i]
    base.material.map=texture(s)
    effect.material.map=surface
    if(configs[i+1])next.material.map=texture(configs[i+1])
    for(const mesh of [base,effect,next])mesh.material.needsUpdate=true
    dots.forEach((dot,j)=>dot.setAttribute('aria-current',String(j===i)))
    beats.forEach((group,j)=>group.hidden=j!==i)
    tools?.reset()
   }
   function tick(now:number){
    if(!alive||!visible||document.hidden)return
    try{
     const dt=last?Math.min(.08,(now-last)/1000):0
     last=now;clock+=dt
     const top=root.getBoundingClientRect().top
     const target=clamp(-top/Math.max(1,root.offsetHeight-innerHeight))
     if(first){progress=target;if(target>0)intro=1;first=false}
     progress+=(target-progress)*(1-Math.exp(-11*dt))
     intro=Math.max(intro,clamp(intro+dt/4.5),ease(progress/.024))
     let i=0;while(i+1<configs.length&&progress>=configs[i+1].range[0])i++
     if(i!==index)select(i)
     const s=configs[i],local=clamp((progress-s.range[0])/(s.range[1]-s.range[0]))
     const transition=i>0&&i<4?ease((local-.74)/.26):0
     const a=s.camera[0],b=s.camera[1]
     const fov=T.MathUtils.lerp(a.fov,b.fov,local)-7*transition
     camera.fov=fov
     px+=(mx-px)*(1-Math.exp(-5*dt));py+=(my-py)*(1-Math.exp(-5*dt))
     camera.position.set(T.MathUtils.lerp(a.x,b.x,local)+px*.05+.01*Math.sin(clock*.4),T.MathUtils.lerp(a.y,b.y,local)+py*.03-.83*transition,T.MathUtils.lerp(a.z,b.z,local)-1.65*transition)
     const pan=i===2||i===3
     if(pan){
      camera.position.x+=(i===2?1:-1)*transition*.33
      camera.position.y+=.83*transition
      camera.position.z+=1.65*transition
      camera.fov+=7*transition
     }
     camera.updateProjectionMatrix();camera.updateMatrixWorld()
     if(i<2&&innerWidth<=820){camera.position.y=-.065-.65*transition;camera.updateMatrixWorld()}
     const aspect=base.material.map!.image.width/base.material.map!.image.height
     const vh=20*Math.tan(35*Math.PI/360)*1.045
     height=Math.max(vh,vh*camera.aspect/aspect);width=height*aspect
     cx=(.5-s.focus.u)*(width-vh*camera.aspect)+(innerWidth>820&&i<2?width*.125:innerWidth<=820&&i<2?-width*.038:0);cy=(s.focus.v-.5)*(height-vh)
     for(const mesh of [base,effect,next]){
      mesh.position.x=cx;mesh.position.y=cy;mesh.scale.set(width,height,1)
     }
     effect.visible=true;actor.setVisible(i!==2)
     rooms.draw(s,local,clock,dt,street.sheet)
     showcase.update(s,local,clock,street.sheet)
     if(i>=2)effect.visible=false
     if(i<2){
      if(Math.abs(progress-paintProgress)>.00005||intro!==paintIntro||clock-lastPaint>.08){
       paintProgress=progress;paintIntro=intro;lastPaint=clock
       surface.needsUpdate=true
       street.draw(s,texture(s,true).image,actor,progress,intro,clock,.5-vh*camera.aspect/(2*width)-.06)
      }
      actor.update(dt)
     }
     next.visible=transition>0;next.material.opacity=transition
     flash.classList.toggle('whip',pan)
     flash.style.opacity=String((pan?1:.76)*Math.sin(Math.PI*transition))
     const alpha=i===2?1:i===0?ease(intro*5):i===1?ease((progress-.241)/.022):ease(local*7)
     beats[i].style.opacity=String(alpha*(i===5?1:1-ease((local-.78)/.21)))
     cue.hidden=i!==0||intro<1||progress>.026
     renderer.render(graph,camera);tools?.update()
     raf=requestAnimationFrame(tick)
    }catch(error){console.warn('Story fallback',error);still()}
   }
   function restart(){
    cancelAnimationFrame(raf);last=0
    if(visible&&!document.hidden&&alive&&!document.querySelector('.pano,.quick'))raf=requestAnimationFrame(tick)
   }
   window.addEventListener('panostate',restart,{signal})
   observer.observe(root)
   document.addEventListener('visibilitychange',restart,{signal})
   restart()
  }catch{still()}
 }
 const refresh=()=>{teardown();root.className='journey';root.replaceChildren(stage);stage.append(skip,tour);mount()}
 motion.addEventListener('change',refresh)
 root.addEventListener('storydispose',()=>{motion.removeEventListener('change',refresh);teardown()},{once:true})
 root.addEventListener('storymount',mount,{once:true})
 return root
}
