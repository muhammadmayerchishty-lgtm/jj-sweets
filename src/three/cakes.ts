import * as T from 'three'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type {CakeSpec,Product} from '../data/products'
import {canvas} from '../story/scenes'
import {disposeTree} from '../story/mascot'

export function studio(renderer:T.WebGLRenderer,scene:T.Scene){
 const generator=new T.PMREMGenerator(renderer)
 const room=new RoomEnvironment()
 const target=generator.fromScene(room,.04)
 scene.environment=target.texture
 scene.environmentIntensity=.46
 room.dispose()
 generator.dispose()
 return ()=>{scene.environment=null;target.dispose()}
}
export function labelTexture(text:string,w=512,h=128){
 const c=canvas(w,h),g=c.getContext('2d')!
 g.textAlign='center';g.textBaseline='middle'
 g.font='italic bold '+Math.round(h*.48)+'px Georgia'
 g.shadowColor='#542713';g.shadowBlur=5;g.shadowOffsetY=4
 g.fillStyle='#fff4d8';g.fillText(text,w/2,h/2,w*.95)
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace
 return map
}
export function normalize(group:T.Group){
 const box=new T.Box3().setFromObject(group)
 const size=box.max.y-box.min.y
 if(!Number.isFinite(size)||size<=0)throw Error('Empty model')
 const center=box.getCenter(new T.Vector3())
 group.position.sub(center)
 const result=new T.Group()
 result.add(group);result.scale.setScalar(1/size)
 const holder=new T.Group()
 holder.add(result)
 return holder
}
export function buildCake(s:CakeSpec){
 const group=new T.Group()
 const tau=Math.PI*2
 const material=(color:string,roughness=.47,clearcoat=0)=>new T.MeshPhysicalMaterial({color,roughness,clearcoat,side:T.DoubleSide})
 const cream=material(s.creamColor,.42);cream.sheen=.3
 const icing=material(s.frostingColor,.31,.42),gold=material('#d9a441',.25);gold.metalness=.65
 const sponge=material(s.spongeColor,.83)
 const noise=new T.DataTexture(Uint8Array.from({length:4096},()=>Math.random()*255),64,64,T.RedFormat)
 noise.needsUpdate=true;sponge.bumpMap=noise;sponge.bumpScale=.018
 const red=material('#b71932',.32,.36),green=material('#689038'),dark=material('#351916')
 const sphere=new T.SphereGeometry(1,10,7)
 function put(geometry:T.BufferGeometry,m:T.Material,x=0,y=0,z=0){
  const mesh=new T.Mesh(geometry,m)
  mesh.position.set(x,y,z);group.add(mesh);return mesh
 }
 function blob(m:T.Material,x:number,y:number,z:number,w:number,h=w,d=w){
  const mesh=put(sphere,m,x,y,z);mesh.scale.set(w,h,d);return mesh
 }
 function disc(m:T.Material,r:number,h:number,y:number){
  return put(new T.CylinderGeometry(r,r,h,48),m,0,y)
 }
 function lathe(m:T.Material,profile:number[][],flute=0){
  const geo=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),80)
  const pos=geo.attributes.position
  for(let i=0;i<pos.count;i++){
   const angle=Math.atan2(pos.getX(i),pos.getZ(i))
   const scale=1+flute*Math.sin(20*angle)+.003*Math.sin(7*angle)
   pos.setXYZ(i,pos.getX(i)*scale,pos.getY(i),pos.getZ(i)*scale)
  }
  geo.computeVertexNormals();return put(geo,m)
 }
 function tube(points:T.Vector3[],radius:number,m:T.Material,segments=14){
  return put(new T.TubeGeometry(new T.CatmullRomCurve3(points),segments,radius,6),m)
 }
 disc(cream,1.19,.06,-.06);disc(gold,1.2,.018,-.035);disc(gold,1.025,.035,0)
 let top=1
 const step=.94/s.layers
 if(s.kind==='round'){
  for(let i=0;i<s.layers;i++){
   const y=.02+i*step
   lathe(sponge,[[0,y],[.94,y],[1,y+.03],[1,y+step-.08],[.97,y+step-.05],[0,y+step-.05]])
   disc(cream,1.004,.055,y+step-.026)
  }
  lathe(icing,[[1.008,.025],[1.012,.84],[1.01,.95],[.99,.985],[.94,1],[0,1]])
  if(s.drip){
   const drip=material(s.drip,.21,.65)
   disc(drip,.994,.036,1)
   for(let i=0;i<32;i++){
    const a=tau*i/32,h=.06+.16*(.5+.5*Math.sin(i*31.9))
    put(new T.CapsuleGeometry(.042,h,3,6),drip,Math.sin(a)*.997,.97-h/2,Math.cos(a)*.997)
   }
  }
 }else if(s.kind==='slice'){
  const shape=new T.Shape()
  shape.moveTo(0,.88);shape.lineTo(-.72,-.63);shape.quadraticCurveTo(0,-.97,.72,-.63);shape.closePath()
  for(let i=0;i<s.layers;i++)for(const filling of [false,true]){
   const mesh=put(new T.ExtrudeGeometry(shape,{depth:filling?.07:step-.07,bevelEnabled:false}),filling?cream:sponge,0,.02+step*i+(filling?step-.07:0))
   mesh.rotation.x=-Math.PI/2
  }
  top=.96
 }else if(s.kind==='cupcake'){
  lathe(sponge,[[0,0],[.55,0],[.8,.8],[0,.8]],.038)
  tube(Array.from({length:85},(_,i)=>{
   const t=i/84,r=.64*(1-t)
   return new T.Vector3(r*Math.cos(t*22),.83+t*.8,r*Math.sin(t*22))
  }),.16,icing,126)
  top=1.7
 }else if(s.kind==='eclair'){
  for(const [y,m,h] of [[.24,sponge,.21],[.39,cream,.095],[.52,sponge,.18],[.62,icing,.13]] as const)blob(m,0,y,0,1.04,h,.39)
  tube([new T.Vector3(-.72,.715,0),new T.Vector3(0,.76,0),new T.Vector3(.72,.715,0)],.025,cream)
  top=.74
 }else if(s.kind==='tart'){
  lathe(sponge,[[0,.02],[.87,.02],[1,.42],[.89,.46],[.82,.25],[0,.25]],.025)
  disc(cream,.89,.12,.335);top=.42
  for(let i=0;i<6;i++){
   blob(material('#34305d'),Math.cos(i)*.36,.49,Math.sin(i)*.36,.093)
   blob(green,Math.cos(i)*.61,.47,Math.sin(i)*.61,.16,.045,.15)
  }
 }else{
  put(new T.BoxGeometry(1.6,.86,1.42),cream,0,.45)
  put(new T.BoxGeometry(1.66,.12,1.47),gold,0,.92)
  put(new T.BoxGeometry(.18,1,1.5),material('#0f3d2e'),0,.51)
 }
 const radius=s.kind==='round'||s.kind==='tart'?.74:.1
 for(let i=0;i<(radius>.5?8:3);i++){
  const a=tau*i/8,x=radius*Math.cos(a),z=radius*Math.sin(a),y=top+.075
  switch(s.topping){
   case 'cherries':
    blob(red,x,y,z,.115);tube([new T.Vector3(x,y,z),new T.Vector3(x+.02,y+.17,z),new T.Vector3(x+.095,y+.26,z)],.011,green);break
   case 'strawberries':
    put(new T.ConeGeometry(.136,.29,12),red,x,y+.06,z)
    for(let j=0;j<7;j++)blob(gold,x+.091*Math.cos(j),y,z+.091*Math.sin(j),.012,.02,.012)
    break
   case 'coffee-beans':
    blob(dark,x,y,z,.135,.072,.094);blob(gold,x,y+.069,z,.1,.005,.007);break
   case 'brownie':put(new T.BoxGeometry(.21,.19,.22),sponge,x,y,z).rotation.y=a;break
   case 'rose-petals':case 'shavings':
    put(new T.CylinderGeometry(.1,.08,.12,10,1,true,0,4.3),s.topping==='shavings'?dark:red,x,y,z).rotation.set(1,a,.5);break
   case 'pistachio':case 'gold-flakes':
    for(let j=0;j<5;j++)put(new T.BoxGeometry(.06,.014,.049),s.topping==='pistachio'?green:gold,x+.12*Math.sin(j),top+.035,z+.13*Math.cos(j)).rotation.y=j
  }
 }
 if(s.candle){
  disc(red,.034,.42,top+.21)
  const flame=new T.Sprite(new T.SpriteMaterial({map:labelTexture('♦',128,128),color:0xffb344}))
  flame.position.y=top+.51;flame.scale.set(.22,.4,1);group.add(flame)
 }
 // Batch repeated toppings by material to keep twelve shelf models inexpensive.
 const batches=new Map<T.Material,T.BufferGeometry[]>()
 for(const mesh of [...group.children]){
  if(!(mesh instanceof T.Mesh))continue
  mesh.updateMatrix()
  const geo=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone()
  geo.applyMatrix4(mesh.matrix)
  if(!batches.has(mesh.material))batches.set(mesh.material,[])
  batches.get(mesh.material)!.push(geo)
  mesh.geometry.dispose();group.remove(mesh)
 }
 for(const [m,parts] of batches){
  put(mergeGeometries(parts),m)
  parts.forEach(part=>part.dispose())
 }
 if(!batches.has(sponge))noise.dispose()
 return normalize(group)
}
export function modelFor(product:Product){
 const root=new T.Group()
 root.add(buildCake(product.spec))
 const path=product.model
 if(path&&/^\/models\/cakes\/[a-z0-9-]+\.glb$/.test(path)){
  void import('three/examples/jsm/loaders/GLTFLoader.js').then(async({GLTFLoader})=>{
   const file=await new GLTFLoader().loadAsync(path)
   if(!root.parent){disposeTree(file.scene);return}
   const model=normalize(file.scene)
   disposeTree(root.children[0]);root.add(model)
  }).catch(()=>{})
 }
 return root
}
export function shadow(){
 const c=canvas(128,128),g=c.getContext('2d')!
 const grad=g.createRadialGradient(64,64,0,64,64,64)
 grad.addColorStop(0,'#32190799');grad.addColorStop(1,'transparent')
 g.fillStyle=grad;g.fillRect(0,0,128,128)
 const plane=new T.Mesh(new T.PlaneGeometry(2.6,2.6),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}))
 plane.rotation.x=-Math.PI/2;plane.position.y=-.53
 return plane
}
