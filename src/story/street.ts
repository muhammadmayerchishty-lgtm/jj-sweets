import {canvas,clamp,ease,chalk,type SceneConfig,type Anchor} from './scenes'
import {signage,sticker} from '../brand/logo'
import {brand} from '../config/brand'
import type {Actor,Pose} from './mascot'

export interface StreetController {setShutter(p:number):void;setLights(p:number):void}
function logo(svg:string){
 const img=new Image()
 const url=URL.createObjectURL(new Blob([svg.replace('viewBox=', 'width="540" height="351" viewBox=').replaceAll('currentColor','#103b2b').replaceAll('var(--font-heading)','Georgia').replaceAll('var(--font-urdu)','serif')],{type:'image/svg+xml'}))
 img.onload=img.onerror=()=>URL.revokeObjectURL(url)
 img.src=svg.startsWith('<img')?'/brand/logo.svg':url
 return img
}
export class Street implements StreetController{
 sheet=canvas()
 private board=logo(signage())
 private seal=logo(sticker())
 private shutter=0
 private light=0
 private dust=Array.from({length:60},()=>[Math.random(),Math.random(),Math.random()])
 setShutter(p:number){this.shutter=clamp(p)}
 setLights(p:number){this.light=clamp(p)}
 draw(s:SceneConfig,closed:CanvasImageSource,actor:Actor,p:number,intro:number,time:number,start:number){
  const g=this.sheet.getContext('2d')!
  g.clearRect(0,0,1536,1024)
  const a=s.anchors,r=s.shutterRect!
  const pull=ease((p-.17)/.092)
  this.setShutter(pull+.009*Math.sin(pull*65)*Math.sin(Math.PI*pull)*(1-pull))
  this.setLights(ease((this.shutter-.4)/.32))
  const x=r.u0*1536,y=r.v0*1024,w=(r.u1-r.u0)*1536,h=(r.v1-r.v0)*1024*(1-this.shutter)
  if(h>0){
   g.save();g.beginPath();g.rect(x,y,w,h);g.clip()
   g.drawImage(closed,0,0,1536,1024)
   g.fillStyle='#00000019'
   for(let i=0;i<14;i++)g.fillRect(x,y+h-i*22,w,1.6)
   g.restore()
   const shade=g.createLinearGradient(0,y+h,0,y+h+20)
   shade.addColorStop(0,'#13080080');shade.addColorStop(1,'transparent')
   g.fillStyle=shade;g.fillRect(x,y+h,w,20)
  }
  for(const b of [...s.signs,...s.decals]){
   const width=(b.u1-b.u0)*1536,height=(b.v1-b.v0)*1024
   g.save();g.translate(b.u0*1536,b.v0*1024);g.transform(1,0,b.name==='chalk'?-.05:.008,1,0,0)
   g.textAlign='center'
   if(b.name==='board'){
    g.fillStyle='#103c30'
    if(this.board.naturalWidth)g.drawImage(this.board,width*.13,1,height*1.48,height)
    g.font='600 42px Georgia';g.fillText(brand.name,width*.59,height*.51,width*.5)
    g.font='24px serif';g.fillText(brand.urduName,width*.59,height*.86)
   }else if(b.name==='chalk'){
    g.fillStyle='#fff6e5';g.font='italic 15px Georgia'
    chalk.replace(': ',':|').replace(', ','|').split('|').forEach((line,i)=>g.fillText(line,width/2,26+i*26,width))
   }else if(this.seal.naturalWidth){g.globalAlpha=this.shutter;g.drawImage(this.seal,0,0,width,height)}
   g.restore()
  }
  function glow(x:number,y:number,r:number,alpha:number){
   const grad=g.createRadialGradient(x,y,0,x,y,r)
   grad.addColorStop(0,'#ffc873');grad.addColorStop(1,'transparent')
   g.globalAlpha=clamp(alpha);g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r);g.globalAlpha=1
  }
  g.fillStyle='rgba(43,77,145,'+(.14*(1-this.light))+')';g.fillRect(0,0,1536,1024)
  g.globalCompositeOperation='lighter'
  glow(768,695,320,.23*this.light);glow(768,275,180,.18*this.light)
  s.lights.slice(1).forEach((end,i)=>{
   const from=s.lights[i]
   for(let j=0;j<25;j++){
    const t=j/25
    glow((from.u+(end.u-from.u)*t)*1536,(from.v+(end.v-from.v)*t)*1024,10,this.light*(.62+.36*Math.sin(time*3+j*73)))
   }
  })
  this.dust.forEach(([u,v,k],i)=>{
   glow(u*1536,1024*((v+time*.014)%1),2+k*3,.25)
   if(i<30&&pull>0&&pull<1)glow(x+w*u,867-v*pull*120,9+k*22,.28*Math.sin(pull*Math.PI))
  })
  g.globalCompositeOperation='source-over'
  const cloud=g.createLinearGradient(0,0,1536,0)
  cloud.addColorStop(0,'transparent');cloud.addColorStop(.5+.35*Math.sin(time*.09),'#12223b17');cloud.addColorStop(1,'transparent')
  g.fillStyle=cloud;g.fillRect(0,0,1536,1024)

  const blend=(from:Anchor,to:Anchor,t:number)=>({...to,u:from.u+(to.u-from.u)*t,v:from.v+(to.v-from.v)*t})
  const arrive=1-(1-clamp(intro/.92))**2
  const crouch=ease((p-.022)/.029)*(1-ease((p-.112)/.034))
  const handle=ease((p-.132)/.038),back=ease((p-.235)/.035),enter=ease((p-.285)/.055)
  let at=blend({...a.start,u:Math.max(start,a.start.u)},a.keeper,arrive)
  at=blend(at,a.handle,handle)
  at=blend(at,a.welcome,back)
  at=blend(at,a.door,enter)
  at.scale=(a.keeper.scale??.31)*(1-.15*enter)*(1-.22*crouch)
  at.v+=.028*(1-enter)
  at.u-=.013*crouch
  const moving=arrive<1||handle>0&&handle<1||back>0&&back<1||enter>0
  const pose:Pose=moving?'walk':p<.026?'idle':p<.15?'keys':p<.25?'reach':'wave'
  actor.place(at);actor.faceDirection(handle>0&&back===0||enter>0?-1:1);actor.setPose(pose)
  const distance=arrive*(a.keeper.u-Math.max(start,a.start.u))+handle*.067+back*.075+enter*.065
  actor.scrub(Math.abs(distance),crouch*.54+(intro>.92?.10*Math.sin((intro-.92)*Math.PI/.08):0),1-enter,this.light)
  if(moving)for(let i=0;i<6;i++)glow(at.u*1536-15-i*6,at.v*1024-8-i,10,.18*Math.abs(Math.sin(distance*50)))
  const turn=ease((p-.071)/.024),unlock=ease((p-.094)/.012),drop=clamp((p-.106)/.035)
  const lx=a.lock.u*1536,ly=a.lock.v*1024
  if(p>.026&&drop<1){
   g.save();g.globalAlpha=ease((p-.026)/.018)*(1-ease((drop-.7)/.3))
   g.translate(lx,ly+Math.min(1,(drop/.64)**2)*48-(drop>.64?12*Math.sin((drop-.64)*Math.PI/.36):0))
   g.save();g.translate(8*unlock,-15*unlock);g.rotate(.54*unlock)
   g.strokeStyle='#efce85';g.lineWidth=6;g.beginPath();g.arc(0,-13,12,Math.PI,2*Math.PI);g.stroke();g.restore()
   g.fillStyle='#d9a441';g.fillRect(-21,-14,42,35);g.fillStyle='#0f3d2e';g.fillRect(-16,-10,32,26)
   g.fillStyle='#fff6e5';g.font='bold 17px Georgia';g.textAlign='center';g.fillText('JJ',0,9);g.restore()
  }
  if(p>.026&&p<.146){
   const reach=ease((p-.03)/.04)*(1-ease((p-.107)/.036))
   g.save();g.translate(lx-40*(1-reach),ly-12*(1-reach));g.rotate(turn*Math.PI/2+.045*Math.sin(30*turn))
   g.strokeStyle='#ffdc7c';g.lineWidth=4;g.beginPath();g.arc(0,0,12,0,7);g.stroke()
   for(const angle of [-.5,0,.5]){g.save();g.rotate(angle);g.beginPath();g.moveTo(0,12);g.lineTo(0,43);g.lineTo(8,43);g.stroke();g.restore()}
   g.restore()
  }
 }
}
