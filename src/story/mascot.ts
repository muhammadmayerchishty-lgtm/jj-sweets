import * as T from 'three'
import {canvas,type Anchor} from './scenes'
export type Pose='idle'|'walk'|'reach'|'keys'|'carry'|'pack'|'mix'|'wave'
export interface MascotActor {
 place(a:Anchor):void
 setPose(p:Pose):void
 update(dt:number):void
 faceDirection(d:-1|1):void
 setVisible(v:boolean):void
 dispose():void
 goTo(a:Anchor,speed:number,from?:Anchor):void
 play(p:Pose):void
 carryBox(on:boolean):void
}
export function disposeTree(root:T.Object3D){
 root.traverse(obj=>{
  if(obj instanceof T.Mesh || obj instanceof T.Sprite){
   obj.geometry.dispose()
   for(const m of [obj.material].flat()){
    for(const v of Object.values(m))if(v instanceof T.Texture)v.dispose()
    m.dispose()
   }
   if(obj instanceof T.SkinnedMesh)obj.skeleton.dispose()
  }
 })
 root.removeFromParent()
}
export function portrait(p:Pose,step=0){
 const c=canvas(280,460),g=c.getContext('2d')!
 function oval(x:number,y:number,w:number,h:number,color:string){
  g.fillStyle=color
  g.beginPath()
  g.ellipse(x,y,w,h,0,0,7)
  g.fill()
 }
 const cream='#fff1d4',skin='#ce824e',green='#104934'
 for(const side of [-1,1]){
  const x=140+side*(36+step)
  oval(x,378,29,68,cream)
  oval(x+7,438,38,16,'#512c1c')
  const y=p==='reach'?72:p==='wave'&&side===1?122:p==='keys'&&side===1?235:308+side*step
  g.lineCap='round'
  g.lineWidth=40
  g.strokeStyle=cream
  g.beginPath()
  g.moveTo(140+side*66,215)
  g.lineTo(140+side*105,y)
  g.stroke()
  oval(140+side*105,y,21,24,skin)
 }
 oval(140,286,95,93,cream)
 oval(140,255,93,100,green)
 for(let y=213;y<340;y+=28)oval(140,y,5,5,'#edbf67')
 oval(140,122,81,81,skin)
 oval(140,61,81,38,cream)
 g.fillStyle=cream
 g.fillRect(60,50,160,28)
 for(let x=66;x<218;x+=12)oval(x,65,4,6,'#c79446')
 for(const side of [-1,1]){
  oval(140+side*28,113,10,13,'#261a14')
  oval(143+side*28,108,3,4,'white')
  oval(140+side*30,148,36,16,'#635953')
 }
 oval(140,133,17,13,'#e19d67')
 oval(140,170,16,5,cream)
 if(p==='carry'){g.fillStyle=cream;g.fillRect(28,230,224,90)}
 return c
}
async function sheet(name:string){
 const img=new Image()
 img.src='/image/mascot/'+name+'.webp'
 await img.decode()
 const bounds=name==='walk'&&img.width===1536?[0,296,516,752,1041,1266,1536]:Array.from({length:7},(_,i)=>Math.floor(i*img.width/6))
 const h=img.height
 return Array.from({length:6},(_,i)=>{
  const w=bounds[i+1]-bounds[i]
  const cell=canvas(w,h),ctx=cell.getContext('2d')!
  ctx.drawImage(img,-bounds[i],0)
  const data=ctx.getImageData(0,0,w,h).data
  let l=w,r=0,t=h,b=0
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   if(data[(y*w+x)*4+3]<120)continue
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
  }
  if(r<=l||b<=t||data[3]>200)throw Error()
  const frame=canvas(r-l+1,b-t+1)
  frame.getContext('2d')!.drawImage(cell,-l,-t)
  return frame
 })
}
const poses:Pose[]=['idle','reach','keys','carry','pack','mix','wave','walk']
async function model(name:string){
 for(const ext of ['glb','fbx']){
  const path='/models/mascot/'+name+'.'+ext
  try{
   const response=await fetch(path,{method:'HEAD'})
   if(!response.ok||response.headers.get('content-type')?.includes('html'))continue
   if(ext==='glb'){
    const {GLTFLoader}=await import('three/examples/jsm/loaders/GLTFLoader.js')
    const file=await new GLTFLoader().loadAsync(path)
    file.scene.animations=file.animations
    return file.scene as T.Object3D
   }
   const {FBXLoader}=await import('three/examples/jsm/loaders/FBXLoader.js')
   return await new FBXLoader().loadAsync(path) as T.Object3D
  }catch{}
 }
}
export class Actor implements MascotActor{
 root=new T.Group()
 private body=new T.Group()
 private sprite=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false}))
 private frames=new Map<Pose,T.Texture[]>()
 private pose:Pose='idle'
 private direction=1
 private clock=0
 private distance=0
 private anchor:Anchor={u:0,v:0}
 private target?:Anchor
 private speed=.1
 private dead=false
 private mixer?:T.AnimationMixer
 private clips=new Map<string,T.AnimationAction>()
 private active?:T.AnimationAction
 private blinkers:((n:number)=>void)[]=[]
 private nextBlink=5
 private shadow:T.Mesh
 constructor(scene:T.Scene,private world:(u:number,v:number,z:number)=>T.Vector3,private height:()=>number){
  this.root.add(this.body)
  this.sprite.renderOrder=8
  this.body.renderOrder=5
  this.body.add(this.sprite)
  const c=canvas(128,32),g=c.getContext('2d')!
  g.scale(1,.25)
  const grad=g.createRadialGradient(64,64,0,64,64,64)
  grad.addColorStop(0,'#22180ec9');grad.addColorStop(1,'transparent')
  g.fillStyle=grad;g.fillRect(0,0,128,128)
  this.shadow=new T.Mesh(new T.PlaneGeometry(.72,.11),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}))
  this.shadow.position.z=-.025
  this.shadow.renderOrder=4
  this.root.add(this.shadow)
  scene.add(this.root)
  for(const p of poses)this.install(p,p==='walk'?[-16,-8,6,16,6,-8].map(n=>portrait(p,n)):[portrait(p)])
  void sheet('walk').then(frames=>this.install('walk',frames)).catch(()=>{})
  void sheet('actions').then(frames=>poses.slice(0,7).forEach((p,i)=>this.install(p,[frames[i%6]]))).catch(()=>{})
  if(Object.keys(import.meta.glob('/public/models/mascot/character.{glb,fbx}',{query:'?url'})).length)void this.rig().catch(()=>{})
 }
 private install(p:Pose,frames:HTMLCanvasElement[]){
  if(this.dead)return
  this.frames.get(p)?.forEach(t=>t.dispose())
  this.frames.set(p,frames.map(frame=>{
   const tex=new T.CanvasTexture(frame)
   tex.colorSpace=T.SRGBColorSpace
   return tex
  }))
 }
 private async rig(){
  const mesh=await model('character')
  if(!mesh)return
  const bones=new Map<string,string>()
  const clean=(name:string)=>name.replace(/^mixamorig:?/i,'').toLowerCase()
  mesh.traverse(node=>{if(node instanceof T.Bone)bones.set(clean(node.name),node.name)})
  if(!bones.size||this.dead){disposeTree(mesh);return}
  const mixer=new T.AnimationMixer(mesh)
  await Promise.all(poses.map(async pose=>{
   const file=await model('anim-'+pose)
   const clip=file?.animations[0]??mesh.animations.find(c=>c.name.toLowerCase().includes(pose))
   if(clip&&!this.dead){
    const tracks=clip.tracks.flatMap(track=>{
     const binding=T.PropertyBinding.parseTrackName(track.name)
     const bone=bones.get(clean(binding.nodeName||''))
     if(!bone)return []
     const copy=track.clone()
     copy.name=bone+'.'+binding.propertyName
     return [copy]
    })
    if(tracks.length)this.clips.set(pose,mixer.clipAction(new T.AnimationClip(pose,clip.duration,tracks)))
   }
   if(file)disposeTree(file)
  }))
  if(this.dead||!this.clips.has('idle')){disposeTree(mesh);return}
  const box=new T.Box3().setFromObject(mesh)
  const size=box.max.y-box.min.y
  if(!(size>0)){disposeTree(mesh);return}
  mesh.scale.multiplyScalar(1/size)
  mesh.position.set(-(box.min.x+box.max.x)/2,-box.min.y,-(box.min.z+box.max.z)/2).divideScalar(size)
  mesh.traverse(node=>{
   if(!(node instanceof T.Mesh))return
   const index=Object.entries(node.morphTargetDictionary??{}).find(([key])=>/blink/i.test(key))?.[1] as number|undefined
   if(index!==undefined)this.blinkers.push(n=>{node.morphTargetInfluences![index]=n})
   const standard=(m:T.MeshPhongMaterial)=>m instanceof T.MeshStandardMaterial?m:new T.MeshStandardMaterial({map:m.map,color:m.color,roughness:.8})
   node.material=Array.isArray(node.material)?node.material.map(standard):standard(node.material)
  })
  this.body.add(mesh)
  this.sprite.visible=false
  this.mixer=mixer
  this.play(this.pose)
 }
 place(a:Anchor){
  this.anchor=a
  this.root.position.copy(this.world(a.u,a.v,a.z??.36))
  this.root.scale.setScalar((a.scale??.31)*this.height())
 }
 goTo(a:Anchor,speed=.1,from?:Anchor){
  if(from){
   this.target=undefined
   this.place({...a,u:T.MathUtils.lerp(from.u,a.u,speed),v:T.MathUtils.lerp(from.v,a.v,speed)})
   return
  }
  this.target=a;this.speed=speed
 }
 setPose(p:Pose){if(this.pose!==p)this.play(p)}
 play(p:Pose){
  this.pose=p
  const next=this.clips.get(p)??this.clips.get('idle')
  if(next&&this.active!==next){
   this.active?.fadeOut(.25)
   this.active=next.reset().fadeIn(.25).play()
  }
 }
 carryBox(on:boolean){this.play(on?'carry':'idle')}
 faceDirection(d:-1|1){this.direction=d}
 setVisible(v:boolean){this.root.visible=v}
 scrub(distance:number,bow:number,opacity:number,light:number){
  this.distance=distance
  this.body.rotation.z=-this.direction*(bow+.035*Number(this.pose==='walk'))
  this.body.scale.x=1+.12*bow
  this.body.userData.crouch=bow
  this.body.traverse(o=>{
   if(o instanceof T.Mesh||o instanceof T.Sprite)for(const m of [o.material].flat()){m.transparent=true;m.opacity=opacity}
  })
  this.shadow.material instanceof T.MeshBasicMaterial&&(this.shadow.material.opacity=opacity)
  this.sprite.material.color.setRGB(1+.35*light,1+.12*light,1)
 }
 update(dt:number){
  this.clock+=dt
  if(this.target){
   const du=this.target.u-this.anchor.u,dv=this.target.v-this.anchor.v
   const length=Math.hypot(du,dv)
   const f=Math.min(1,this.speed*dt/Math.max(length,.00001))
   this.place({...this.target,u:this.anchor.u+du*f,v:this.anchor.v+dv*f})
   this.distance+=length*f
   this.faceDirection(du<0?-1:1)
   this.setPose(f===1?'idle':'walk')
   if(f===1)this.target=undefined
  }
  const walking=this.pose==='walk',cycle=this.distance*8
  this.body.position.y=walking?.009*Math.sin(cycle*4*Math.PI):0
  this.body.scale.y=walking?1:(1-.88*(this.body.userData.crouch||0))*(1+.007*Math.sin(this.clock*2))
  if(this.mixer){
   this.body.rotation.y=walking?this.direction*1.45:0
   this.mixer.update(dt)
   if(walking&&this.active===this.clips.get('walk')&&this.active)this.active.time=(cycle%1)*this.active.getClip().duration
   this.blinkers.forEach(blink=>blink(Number(this.clock>=this.nextBlink)))
   if(this.clock>this.nextBlink+.12)this.nextBlink=this.clock+4+Math.random()*2
  }else{
   const frames=this.frames.get(this.pose)!
   const frame=frames[Math.floor(cycle*frames.length)%frames.length]
   this.sprite.material.map=frame
   this.sprite.material.rotation=this.body.rotation.z
   this.sprite.center.set(.5,0)
   this.sprite.scale.set(frame.image.width/frame.image.height,1,1)
   frame.repeat.x=this.direction
   frame.offset.x=this.direction<0?1:0
  }
 }
 dispose(){
  this.dead=true
  this.mixer?.stopAllAction()
  this.frames.forEach(list=>list.forEach(t=>t.dispose()))
  disposeTree(this.root)
 }
}
