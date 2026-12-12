import type {SceneConfig} from './scenes'
import {clamp} from './scenes'
import {el} from '../lib/dom'
import {button} from '../components/shop-ui'

export function calibrator(stage:HTMLElement,active:()=>SceneConfig,project:(u:number,v:number)=>{x:number,y:number}){
 if(!new URLSearchParams(location.search).has('calibrate')&&!location.hash.includes('?calibrate'))return
 const layer=el('div','calibration'),panel=el('section'),output=el('pre')
 const handles:(()=>void)[]=[]
 const copy=button('Copy',async()=>{
  try{await navigator.clipboard.writeText(output.textContent??'');copy.textContent='Copied'}
  catch{window.getSelection()?.selectAllChildren(output)}
 })
 panel.append(copy,output);stage.append(layer,panel);panel.className='cal-panel'
 function reset(){
  handles.length=0;layer.replaceChildren()
  const scene=active()
  function print(){output.textContent=JSON.stringify(scene,null,2);copy.textContent='Copy'}
  function point(label:string,obj:object,x:string,y:string){
   const item=obj as Record<string,number>
   const control=button(label,()=>{})
   layer.append(control)
   function move(dx:number,dy:number){
    item[x]=clamp(item[x]+dx);item[y]=clamp(item[y]+dy);print()
   }
   control.onpointerdown=e=>control.setPointerCapture(e.pointerId)
   control.onpointermove=e=>{
    if(!control.hasPointerCapture(e.pointerId))return
    const p=project(0,0),q=project(1,1)
    move(2*e.movementX/innerWidth/(q.x-p.x),2*e.movementY/innerHeight/(p.y-q.y))
   }
   control.onkeydown=e=>{
    if(!e.key.startsWith('Arrow'))return
    e.preventDefault()
    const n=e.shiftKey?.01:.002
    move(e.key==='ArrowLeft'?-n:e.key==='ArrowRight'?n:0,e.key==='ArrowUp'?-n:e.key==='ArrowDown'?n:0)
   }
   handles.push(()=>{
    const p=project(item[x],item[y])
    control.style.transform='translate('+((p.x+1)*innerWidth/2)+'px,'+((1-p.y)*innerHeight/2)+'px) translate(-50%,-50%)'
   })
  }
  for(const [name,a] of Object.entries(scene.anchors))point(name,a,'u','v')
  for(const rect of [...scene.signs,...scene.decals,...(scene.shutterRect?[scene.shutterRect]:[])]){
   const name='name' in rect?String(rect.name):'shutter'
   if('corners' in rect && Array.isArray(rect.corners))rect.corners.forEach((corner,i)=>point(name+i,corner,'u','v'))
   else {point(name+' 0',rect,'u0','v0');point(name+' 1',rect,'u1','v1')}
  }
  print()
 }
 return {reset,update:()=>handles.forEach(fn=>fn()),dispose(){layer.remove();panel.remove()}}
}
