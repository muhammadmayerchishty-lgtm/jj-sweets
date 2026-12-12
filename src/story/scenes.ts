import {brand} from '../config/brand'
import {products} from '../data/products'
export type Anchor={u:number,v:number,z?:number,scale?:number}
export type Rect={u0:number,v0:number,u1:number,v1:number}
export type SceneConfig={
 id:string, background:string, closed?:string, focus:Anchor, range:[number,number], copy:number,
 camera:{t:number,x:number,y:number,z:number,fov:number}[],
 anchors:Record<string,Anchor>, signs:(Rect & {name:string})[], decals:(Rect & {name:string,corners?:Anchor[]})[],
 shutterRect?:Rect, lights:Anchor[], painter:(closed?:boolean)=>HTMLCanvasElement
}
export const clamp=(x:number)=>Math.max(0,Math.min(1,x))
export function ease(x:number){const t=clamp(x);return t*t*(3-2*t)}
export function canvas(w=1536,h=1024){
 const c=document.createElement('canvas')
 c.width=w
 c.height=h
 return c
}
export function paint(id:string,closed=false){
 const c=canvas(), g=c.getContext('2d')!
 const street=id==='street'
 const sky=g.createLinearGradient(0,0,0,1024)
 sky.addColorStop(0,street?'#829dc1':'#ab7242')
 sky.addColorStop(1,'#ffe2b5')
 g.fillStyle=sky
 g.fillRect(0,0,1536,1024)
 function box(x:number,y:number,w:number,h:number,color:string){
  g.fillStyle=color
  g.fillRect(x,y,w,h)
 }
 function arch(x:number,y:number,w:number,h:number,color:string){
  g.fillStyle=color
  g.beginPath()
  g.roundRect(x,y,w,h,[w/2,w/2,0,0])
  g.fill()
 }
 if(street){
  box(0,280,1536,610,'#c88e72')
  box(0,280,345,600,'#ccab63')
  for(const x of [0,1190]){
   box(x,480,345,400,'#57464a')
   for(let y=480;y<880;y+=12)box(x,y,345,2,'#332c34')
  }
  box(346,70,844,810,'#edcb9e')
  for(const y of [66,120,376,505])box(334,y,868,15,'#0f3d2e')
  for(const x of [475,685,895]){
   arch(x-9,151,174,222,'#bc874d')
   arch(x,163,156,209,'#103f32')
   for(let y=239;y<365;y+=10)box(x+9,y,138,3,'#23604b')
   box(x+76,202,4,165,'#092b21')
  }
  box(374,389,788,116,'#0a2a20')
  box(382,395,772,104,'#dfb368')
  box(0,877,1536,147,'#817377')
  for(let y=895;y<1024;y+=38)box(0,y,1536,2,'#6b5f60')
  box(458,526,620,348,'#102d24')
  box(470,548,596,316,closed?'#164438':'#9c5827')
  if(closed)for(let y=550;y<864;y+=9)box(470,y,596,2,'#275245')
  else{
   for(const x of [510,660,810])arch(x,564,126,180,'#492c1e')
   box(496,689,442,156,'#dca35e')
   box(507,700,420,132,'#60442a')
   for(const y of [736,778,820]){
    box(507,y,420,4,'#ffe5a3')
    for(let x=520;x<910;x+=60)box(x,y-18,44,18,x%120?'#fff0bd':'#e0ae90')
   }
  }
  box(293,719,119,166,'#9f6936')
  box(302,728,101,146,'#29272b')
 }else{
  for(const x of [275,645,1015]){
   arch(x,85,270,510,'#0f3d2e')
   for(let y=265;y<590;y+=105){
    box(x,y,270,6,'#d9a441')
    for(let i=0;i<3;i++)box(x+24+i*80,y-52,62,52,'#fff6e5')
   }
  }
  box(152,574,1232,360,'#3b2314')
  box(164,586,1208,205,'#b39065')
  for(const y of [591,657,723,789])box(164,y,1208,5,'#ffe2a1')
 }
 if(id==='kitchen'){
  box(0,0,1536,1024,'#efdab7')
  for(let x=0;x<1536;x+=84)box(x,0,2,1024,'#d3ba91')
  for(let y=0;y<1024;y+=84)box(0,y,1536,2,'#d3ba91')
  box(350,170,320,140,'#d9a441')
  arch(1120,115,480,800,'#66391e');arch(1200,320,320,240,'#2a170d')
  arch(1260,395,195,140,'#f68825')
  box(0,675,628,240,'#aaa59b');arch(60,385,230,280,'#0f3d2e')
  box(126,476,187,94,'#efdab7');arch(130,544,195,120,'#c9bdaa')
  for(let j=0;j<6;j++)box(763,318+j*70,279,16,'#8d8273')
  for(const x of [612,805])arch(x,703,184,225,'#fff6e5')
 }else if(id==='packing'){
  box(0,603,1536,421,'#56311d');box(0,754,1536,16,'#d9a441')
  for(let j=0;j<3;j++){box(67,398+j*98,292,92,'#fff6e5');box(67,408+j*98,292,4,'#d4aa6c')}
  box(747,592,140,105,'#d9a441');box(1180,450,260,216,'#fff6e5');box(1210,475,200,51,'#10392e')
 }else if(!street){
  box(150,437,1236,499,'#462a1d');box(169,455,1198,268,'#956943')
  for(let y=533;y<730;y+=87){box(169,y,1198,6,'#ffde9d');box(169,y+6,1198,3,'#fff6e5')}
 }
 const shade=g.createRadialGradient(790,490,210,790,490,950)
 shade.addColorStop(0,'transparent')
 shade.addColorStop(1,'#150c235e')
 g.fillStyle=shade
 g.fillRect(0,0,1536,1024)
 if(import.meta.env.DEV){g.fillStyle='#fff6e5';g.fillText(id,24,996)}
 return c
}
export function scenes():SceneConfig[]{
 const ids=['street','street','interior-counter','kitchen','packing','packing']
 const ranges=[0,.17,.34,.51,.68,.84,1]
 const list=ids.map((id,i):SceneConfig=>{
  const street=i<2
  return {id:i===1?'opening':i===5?'billing':id,copy:i,range:[ranges[i],ranges[i+1]],
   background:i===2?'/images/stocked-counter.webp':'/image/scenes/'+(street?'street-open':id)+'.webp',
   closed:street?'/image/scenes/street-closed.webp':undefined,
   focus:{u:.5,v:.51},painter:closed=>paint(id,closed),
   camera:[{t:0,x:0,y:0,z:10,fov:35},{t:1,x:0,y:street?-.07:0,z:9.85,fov:35}],
   anchors:street?{start:{u:.02,v:.874,scale:.31},lock:{u:.61,v:.825,z:.08,scale:.055},keeper:{u:.557,v:.874,scale:.31},handle:{u:.49,v:.862,scale:.31},welcome:{u:.565,v:.874,scale:.31},door:{u:.5,v:.825,scale:.31}}:{counter:{u:.5,v:.74,scale:.32}},
   signs:street?[{name:'board',u0:.25,v0:.387,u1:.748,v1:.486},{name:'chalk',u0:.2,v0:.714,u1:.26,v1:.84}]:[],
   decals:street?[{name:'sticker',u0:.624,v0:.61,u1:.657,v1:.66}]:[],
   shutterRect:street?{u0:.303,v0:.528,u1:.698,v1:.848}:undefined,
   lights:street?[{u:.236,v:.5},{u:.50,v:.548},{u:.762,v:.5}]:[]}
 })
 for(const [i,s] of list.entries()){
  if(i<2)continue
  const anchor=(u:number,v:number,scale=.29,z=.18)=>({u,v,scale,z})
  const decal=(name:string,u:number,v:number,w=.026,h=.039)=>{
   const u0=u-w/2,u1=u+w/2,v0=v-h/2,v1=v+h/2
   s.decals.push({name,u0,u1,v0,v1,corners:[{u:u0,v:v0},{u:u1,v:v0+.002},{u:u0,v:v1},{u:u1,v:v1-.002}]})
  }
  if(i===2){
   s.camera[1].z=9.18
   s.anchors={start:anchor(.44,.432,.27),counter:anchor(.51,.432,.27),scale:anchor(.07,.58),bell:anchor(.68,.41,.052)}
   for(let j=0;j<12;j++)s.anchors['cake'+(j+1)]=anchor(.24+j%4*.206,.522+Math.floor(j/4)*.085,.073,.08)
  }else if(i===3){
   s.focus.u=.34
   s.camera[1].x=.23
   s.anchors={start:anchor(.51,.81,.39),mixer:anchor(.29,.81,.39),exit:anchor(.7,.81,.39),oven:anchor(.89,.43),steam:anchor(.18,.54)}
   for(let j=0;j<4;j++)s.anchors['tray'+j]=anchor(.586,.31+j*.068,.058,.09)
   decal('plaque',.333,.24,.15,.048)
   decal('flour',.46,.79,.045,.067);decal('sack',.572,.83,.041,.06)
   decal('tray',.59,.38,.014,.021)
  }else{
   s.camera[1].z=9.35
   s.anchors={start:anchor(.66,.56),desk:anchor(.54,.56),box:anchor(.29,.66),ribbon:anchor(.53,.65),bell:anchor(.93,.66),register:anchor(.84,.61),memo:anchor(.648,.74),spike:anchor(.78,.69)}
   for(let j=0;j<3;j++)decal('box'+j,.138,.433+j*.095,.031,.046)
   decal('spool',.53,.64);decal('boxTop',.452,.527);decal('boxBase',.452,.61);decal('tissue',.674,.63)
  }
 }
 return list
}
export const storyCopy=brand.scenes
export const chalk='Aaj taaza: '+products[0].name.replace(' Cake','')+', '+products[3].name.replace(' Cake','')
