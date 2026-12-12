import * as T from 'three'
import {brand} from '../config/brand'
import {medallion} from '../brand/logo'
import {button,reduced} from '../components/shop-ui'
import {openPano} from '../pano/PanoViewer'
import {canvas,ease,type SceneConfig} from './scenes'
import {disposeTree,type Actor} from './mascot'

export function interior(stage:HTMLElement,graph:T.Scene,camera:T.Camera,actor:Actor,world:(u:number,v:number,z?:number)=>T.Vector3){
 const group=new T.Group()
 group.renderOrder=2
 graph.add(group)
 const fill=new T.PointLight(0xffca8a,0,5,2)
 group.add(fill)
 const around=button('Look around',()=>openPano(around),'story-action')
 let waveUntil=0
 const bell=button('♢',()=>{
  waveUntil=performance.now()+1550
  bell.textContent='Ding!'
  if(!reduced())bell.animate([{opacity:.5},{opacity:1}],400)
 },'story-bell')
 bell.setAttribute('aria-label','Ring service bell')
 bell.innerHTML='<svg width="25" viewBox="0 0 32 32" fill="currentColor"><path d="M3 25h26v3H3zm2-2a11 11 0 0 1 22 0zm9-16h4v5h-4z"/></svg>'
 const bellArt=bell.innerHTML
 const label=document.createElement('span')
 label.className='scene-pill'
 document.querySelector('.desktop-links')?.append(label)
 stage.append(around,bell)
 const art=new Image()
 const raw=medallion()
 const url=URL.createObjectURL(new Blob([raw.replace('viewBox=', 'width="128" height="128" viewBox=')],{type:'image/svg+xml'}))
 art.src=raw.startsWith('<img')?'/brand/logo.svg':url
 const apronCanvas=canvas(144,160)
 const apronMap=new T.CanvasTexture(apronCanvas)
 apronMap.colorSpace=T.SRGBColorSpace
 const apron=new T.Sprite(new T.SpriteMaterial({map:apronMap,transparent:true,depthTest:false,depthWrite:false}))
 apron.scale.set(.235,.26,1);apron.position.set(0,.46,.06);apron.renderOrder=3
 apron.visible=false
 actor.root.add(apron)
 art.onload=()=>{
  const g=apronCanvas.getContext('2d')!
  g.fillStyle='#154331';g.fillRect(0,0,144,160);g.drawImage(art,20,8,104,104)
  apronMap.needsUpdate=true
 }
 let active:SceneConfig|undefined
 const placements:(()=>void)[]=[]

 function select(s:SceneConfig){
  if(active===s)return
  active=s
  label.textContent=['street','opening'].includes(s.id)?'':brand.scenes[s.copy].eyebrow.split(' · ').at(-1)??''
  around.hidden=s.copy!==2;bell.hidden=true
  placements.length=0
  for(const child of [...group.children])if(child!==fill)disposeTree(child)
  fill.intensity=s.copy===3?3:0
  for(const decal of s.decals){
   if(!decal.corners)continue
   const plaque=decal.name==='plaque'
   const tile=canvas(plaque?640:128,128),ctx=tile.getContext('2d')!
   const map=new T.CanvasTexture(tile)
   map.colorSpace=T.SRGBColorSpace
   const geometry=new T.PlaneGeometry()
   const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({map,transparent:true,opacity:.83,depthWrite:false,blending:T.MultiplyBlending}))
   mesh.renderOrder=2;mesh.frustumCulled=false
   group.add(mesh)
   let painted=false
   placements.push(()=>{
    if(!painted&&(plaque||art.naturalWidth)){
     ctx.fillStyle='white';ctx.fillRect(0,0,tile.width,128)
     if(plaque){
      ctx.font='600 46px Georgia';ctx.textAlign='center';ctx.shadowColor='#a8813a';ctx.shadowOffsetY=3;ctx.fillStyle='#432b13'
      ctx.fillText(brand.scenes[0].eyebrow,320,80,620)
     }else ctx.drawImage(art,0,0,128,128)
     map.needsUpdate=true;painted=true
    }
    mesh.visible=painted
    const pos=geometry.attributes.position
    decal.corners!.forEach((point,i)=>{
     const v=world(point.u,point.v,.015)
     pos.setXYZ(i,v.x,v.y,v.z)
    })
    pos.needsUpdate=true
   })
  }
 }
 function draw(s:SceneConfig,p:number,_time:number,dt:number,_sheet:HTMLCanvasElement){
  select(s)
  placements.forEach(update=>update())
  apron.visible=false
  if(s.copy<2)return


  if(s.copy===2){
   const point=world(.775,.405,.05).project(camera)
   const x=(1+point.x)*innerWidth/2
   bell.hidden=x>innerWidth-65||x<65
   bell.style.transform='translate('+x+'px,'+((1-point.y)*innerHeight/2)+'px) translate(-50%,-50%)'
   const wave=performance.now()<waveUntil
   actor.setVisible(wave)
   if(wave){
    actor.place({u:.5,v:.445,scale:.23})
    actor.setPose('wave');actor.scrub(0,0,1,.4);actor.update(dt)
   }else if(bell.textContent==='Ding!')bell.innerHTML=bellArt
   return
  }
  const a=s.anchors,kitchen=s.copy===3
  const arrive=ease(p/(kitchen?.38:.23)),leave=kitchen?ease((p-.72)/.28):0
  const dest=kitchen?a.mixer:a.desk
  const walking=arrive<1||leave>0
  actor.goTo(leave?a.exit:dest,leave||arrive,leave?dest:a.start)
  actor.faceDirection(leave?1:-1)
  const wave=performance.now()<waveUntil
  actor.setPose(walking?'walk':kitchen?'mix':'idle')
  actor.scrub(arrive*Math.abs(dest.u-a.start.u)+leave*.41,0,1,kitchen?1.25:.4)
  if(kitchen)fill.position.copy(actor.root.position).addScalar(1.1)

  actor.update(dt)

 }
 return {draw,dispose(){URL.revokeObjectURL(url);disposeTree(group);label.remove();around.remove();bell.remove()}}
}
