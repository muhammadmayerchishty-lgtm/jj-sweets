import * as T from 'three'
import {products} from '../data/products'
import {brand} from '../config/brand'
import {store} from '../lib/store'




import {disposeTree,type Actor} from '../story/mascot'
import {canvas,ease,type SceneConfig} from '../story/scenes'
import {medallion} from '../brand/logo'
import {modelFor} from './cakes'
import {cakeRail} from '../story/cakeRail'

function gift(){
 const root=new T.Group(),lid=new T.Group(),ribbon=new T.Group()
 const cream=new T.MeshStandardMaterial({color:0xfff6e5}),foil=new T.MeshStandardMaterial({color:0xd9a441,metalness:.6,roughness:.3})
 const satin=new T.MeshPhysicalMaterial({color:0x0f3d2e,sheen:1,sheenColor:0x547c52})
 function part(parent:T.Group,w:number,h:number,d:number,m:T.Material,x=0,y=0,z=0){
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),m)
  mesh.position.set(x,y,z);parent.add(mesh);return mesh
 }
 part(root,2,.06,2,cream)
 const sides=Array.from({length:4},(_,i)=>{
  const pivot=new T.Group(),edge=new T.Group()
  pivot.rotation.y=i*Math.PI/2;root.add(pivot);pivot.add(edge);edge.position.z=1
  part(edge,2,1.3,.035,cream,0,.65);part(edge,2,.034,.045,foil,0,1.29)
  return edge
 })
 lid.position.set(0,1.32,-1);root.add(lid)
 part(lid,2.08,.1,2.08,cream,0,0,1)
 lid.add(ribbon);ribbon.position.set(0,.07,1)
 part(ribbon,.14,.02,2.11,satin);part(ribbon,2.11,.025,.14,satin)
 for(const sign of [-1,1]){
  const loop=new T.Mesh(new T.TorusGeometry(.19,.046,6,24),satin)
  loop.position.set(.19*sign,.085,0);loop.scale.y=.54;loop.rotation.z=sign*.35;ribbon.add(loop)
 }
 const seal=canvas(256,256),ctx=seal.getContext('2d')!
 const map=new T.CanvasTexture(seal);map.colorSpace=T.SRGBColorSpace
 const img=new Image(),svg=medallion()
 const url=URL.createObjectURL(new Blob([svg.replace('viewBox=','width="256" height="256" viewBox=')],{type:'image/svg+xml'}))
 img.onload=()=>{ctx.drawImage(img,0,0,256,256);map.needsUpdate=true;URL.revokeObjectURL(url)}
 img.onerror=()=>URL.revokeObjectURL(url);img.src=svg.startsWith('<img')?'/brand/logo.svg':url
 const decal=new T.Mesh(new T.PlaneGeometry(.5,.5),new T.MeshStandardMaterial({map,transparent:true,metalness:.6}))
 decal.position.set(-.46,.06,1.5);decal.rotation.x=-Math.PI/2;lid.add(decal)
 const sticker=decal.clone();sticker.rotation.x=0;sticker.position.set(0,.77,1.04);root.add(sticker)
 const tag=canvas(512,320),pen=tag.getContext('2d')!
 pen.fillStyle='#fff6e5';pen.fillRect(0,0,512,320)
 pen.fillStyle='#513521';pen.font='italic 39px cursive'
 const names=store.getCart().map(i=>products.find(p=>p.slug===i.slug)!.name)
 if(!names.length)names.push(products[0].name)
 names.slice(0,3).forEach((name,i)=>pen.fillText(name,20,68+i*64,465))
 if(names.length>3)pen.fillText('and more',20,266)
 const paper=new T.CanvasTexture(tag);paper.colorSpace=T.SRGBColorSpace
 const note=new T.Mesh(new T.PlaneGeometry(.93,.58),new T.MeshBasicMaterial({map:paper}))
 note.position.set(.59,.42,1.05);note.rotation.z=-.13;root.add(note)
 const title=canvas(512,120),g=title.getContext('2d')!
 g.fillStyle='white';g.font='bold 74px Georgia';g.fillText(brand.name,6,86,498)
 const stamp=new T.Mesh(new T.PlaneGeometry(.86,.21),new T.MeshStandardMaterial({map:new T.CanvasTexture(title),transparent:true,color:0xd9a441,metalness:.6}))
 stamp.position.set(.55,.062,1.5);stamp.rotation.x=-Math.PI/2;lid.add(stamp)
 const cake=modelFor(products.find(p=>p.slug===store.getCart()[0]?.slug)??products[0])
 cake.scale.setScalar(Math.min(.85,1.8/new T.Box3().setFromObject(cake).getSize(new T.Vector3()).x))
 root.add(cake)
 return {root,update(p:number){
  const fold=ease(p/.17),place=ease((p-.17)/.22),close=ease((p-.39)/.19)
  sides.forEach(edge=>edge.rotation.x=(1-fold)*Math.PI/2)
  lid.rotation.x=-(1-close)*2.25;lid.visible=fold>.92
  cake.position.set(1.7*(1-place),.5+1.65*(1-place),0);cake.visible=p>.12&&close<.94
  ribbon.scale.setScalar(ease((p-.57)/.12))
  const pop=ease((p-.68)/.09)
  sticker.scale.setScalar(pop+.15*Math.sin(pop*Math.PI))
  note.visible=pop>.65
 }}
}
export function display(stage:HTMLElement,scene:T.Scene,_camera:T.Camera,_renderer:T.WebGLRenderer,actor:Actor,world:(u:number,v:number,z?:number)=>T.Vector3){
 const layer=new T.Group();scene.add(layer)

 const rail=cakeRail()
 rail.root.hidden=true
 stage.append(rail.root)
 let current=-1,box:ReturnType<typeof gift>|undefined
 let dirty=true
 const unsubscribe=store.subscribe(()=>{dirty=true})
 function clear(){
  box=undefined
  for(const child of [...layer.children])disposeTree(child)
 }
 function update(s:SceneConfig,p:number,_time:number,_sheet:HTMLCanvasElement){
  if(current!==s.copy||(dirty&&s.copy>=4)){
   clear();current=s.copy;dirty=false
   stage.dataset.beat=String(current)
   if(current===4){box=gift();layer.add(box.root)}
  }
  rail.update(current===2&&p<.97?p:-1)
  if(current===2)rail.root.style.opacity=String(1-ease((p-.77)/.2))
  if(box){
   const a=s.anchors.box,lift=ease((p-.77)/.2)
   box.root.position.copy(world(a.u+.15*lift,a.v+.1*lift-.04*Math.sin(Math.PI*lift),.42+lift*.4))
   box.root.rotation.set(.49,-.24,0);box.root.scale.setScalar(.62+.15*lift)
   box.update(p)
   if(p>.09&&p<.4)actor.setPose('carry')
  }
 }
 return {update,dispose(){clear();unsubscribe();rail.root.remove();layer.removeFromParent()}}
}
