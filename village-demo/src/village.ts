import * as T from 'three'
import {texture} from './textures'
export const ground=(x:number)=>Math.max(0,Math.min(1.2,(-x-5)*.2))
export function village(s:T.Scene){
 const pi=Math.PI,r=Math.random,cache=new Map<string,T.MeshStandardMaterial>(),blocks:T.Box3[]=[]
 function mat(k:string){
 if(!cache.has(k)){
 const map=k.startsWith('#')?null:texture(k)
 if(map&&['grass','floor','tile','stone'].includes(k))map.repeat.set(({grass:16,floor:3,tile:2,stone:2} as Record<string,number>)[k],k==='grass'?16:1)
 cache.set(k,new T.MeshStandardMaterial({color:map?'white':k,map,bumpMap:map,bumpScale:.07,roughness:k==='stone'?.42:.86,side:T.DoubleSide}))
 }return cache.get(k)!
 }
 function group(p:T.Object3D,x=0,y=0,z=0,a=0){const g=new T.Group();p.add(g);g.position.set(x,y,z);g.rotation.y=a;return g}
 const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,12,9),tube=new T.CylinderGeometry(.5,.5,1,18),rock=new T.DodecahedronGeometry(.5)
 function b(p:T.Object3D,k:string,x:number,y:number,z:number,w:number,h:number,d:number,geo:T.BufferGeometry=cube,solid=false){
 const m=new T.Mesh(geo,mat(k));p.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true
 if(solid)m.updateWorldMatrix(true,false);if(solid)blocks.push(new T.Box3().setFromObject(m).expandByScalar(.24))
 return m}
 function light(p:T.Object3D,x:number,y:number,z:number,power:number){const l=new T.PointLight(0xffbc68,power,8);p.add(l);l.position.set(x,y,z);return l}
 function plane(x:number,z:number,w:number,d:number,k:string,y:number){
 const g=new T.PlaneGeometry(w,d,80,1).rotateX(-pi/2),v=g.attributes.position
 for(let i=0;i<v.count;i++)v.setY(i,ground(x+v.getX(i))+y)
 g.computeVertexNormals();const m=new T.Mesh(g,mat(k).clone());s.add(m);m.position.set(x,0,z);m.receiveShadow=true
 m.material.map=m.material.map!.clone();m.material.map.repeat.set(w/4,d/4)
 }
 plane(0,0,80,80,'grass',-.06);plane(0,0,25,3.3,'stone',0);plane(2,-6,3,10,'stone',-.01)
 for(let i=0;i<46;i++){
 const a=i*2.4,d=37+r()*27,h=10+r()*19
 b(s,i%2?'#456763':'#63847c',Math.sin(a)*d,0,Math.cos(a)*d,25,h,25,new T.ConeGeometry(.6,1.6,9)).rotation.z=r()*.5-.25
 }
 function tree(x:number,z:number,size:number){
 const g=group(s,x,ground(x),z);g.scale.setScalar(size)
 b(g,'wood',0,1.6,0,.64,3.4,.65,tube,true)
 for(let i=0;i<10;i++){
 const a=i*2.4,t=group(g,0,1.6,0,a)
 b(t,'wood',.8,1,0,.23,2.6,.24,tube).rotation.z=-.7
 b(t,['#708739','#466c43','#94a747'][i%3],1.6,2.2+r()*1.7,0,3.8,2.7,3.3,rock)
 }}
 tree(-3,4.9,1.35)
 for(let i=0;i<36;i++)tree(r()*46-23,(i%2?1:-1)*(19+r()*6),.5+r())
 for(let i=0;i<5;i++){
 b(s,'#805132',5+i*1.2,.03,8,1,.23,6)
 for(let j=0;j<10;j++)b(s,j%2?'#63883a':'#889f42',5+i*1.2,.24,5.3+j*.59,.68,.55,.63,rock)
 }
 for(const z of [-1.65,1.65]){
 b(s,'stone',-1,.35,z,3,.25,.24,cube,true)
 for(const x of [-2.4,-1,.4])b(s,'stone',x,.3,z,.32,.85,.32)
 }
 for(const z of [-10,10])b(s,'#608b8c',-1,-.04,z,2.6,.035,17)
 for(let i=0;i<280;i++){
 const x=r()*42-21,z=(r()*11+2)*(i%2?1:-1)
 if(Math.abs(x-2)<2||Math.abs(x)>11&&Math.abs(z)<5)continue
 b(s,i%3?'#f6dc86':'#fff7ea',x,ground(x)+.12,z,.13,.15,.13,rock)
 }
 const windows=mat('#ffe3a0'),frames:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>[]=[]
 function house(x:number,z:number,a:number,k:string){
 const g=group(s,x,ground(x),z,a)
 b(g,'floor',0,-.086,0,8,.2,6.3)
 b(g,k,0,1.5,-3,8,3,.2,cube,true)
 for(const side of [-1,1]){
 b(g,k,side*4,1.5,0,.2,3,6,cube,true)
 b(g,k,side*2.5,1.5,3,3,3,.22,cube,true)
 const post=b(g,'wood',side*1.05,1.1,3,.21,2.2,.4,cube,true);if(x===15)frames.push(post)
 for(const zz of [2.85,3.15]){
 b(g,'#ffe3a0',side*2.45,1.56,zz,1.55,1.25,.05)
 for(let j=-2;j<=2;j++)b(g,'wood',side*2.45+j*.4,1.55,zz,.075,1.4,.1)
 for(const y of [.9,1.55,2.2])b(g,'wood',side*2.45,y,zz,1.7,.075,.1)
 }
 b(g,'tile',0,3.55,side*1.87,9.3,.22,4.1).rotation.x=side*.36
 b(g,'wood',0,2.8,side*3.16,8.6,.25,.3)
 b(g,'wood',side*3.92,1.44,3.17,.22,2.9,.25)
 for(let j=-9;j<=9;j++)b(g,'#423c32',j*.49,2.76,side*3.53,.13,.14,.78)
 }
 b(g,'wood',0,2.63,3,2,.9,.23);b(g,'wood',0,2.26,3,2.5,.16,.45)
 b(g,'wood',0,3,0,8,.12,6);b(g,'tile',0,4.33,0,9.6,.3,.33)
 return g}
 const home=house(-15,0,pi/2,'wall'),old=house(15,0,-pi/2,'wall'),fresh=house(2,-12,0,'white')
 for(const g of [old,fresh]){
 light(g,0,2,1,5)
 for(const i of [-1,1])b(g,'stone',i*4,.34,5.1,.45,.72,4,cube,true)
 for(let j=0;j<3;j++)b(g,'oak',-2+j*.8,.45,-1,.75,.9,.85,cube,true)
 }
 const hinge=group(home,-.94,0,3)
 b(hinge,'wood',.94,1.09,0,1.88,2.16,.1);b(hinge,'#deb056',1.68,1,.08,.13,.13,.15,ball)
 for(let i=0;i<3;i++)b(hinge,'#543827',.94,.22+i*.85,0,1.85,.1,.14)
 const messy=group(home),clean=group(home),lamp=light(home,0,2.34,0,15)
 b(home,'#31281d',0,2.78,0,.03,.5,.03);const bulb=b(home,'#ffffed',0,2.49,0,.21,.28,.21,ball)
 bulb.material.emissiveIntensity=2
 b(home,'wood',-2.43,.78,1.84,2.45,.15,1.12,cube,true)
 for(const x of [-3.45,-1.43])for(const z of [1.41,2.28])b(home,'wood',x,.39,z,.12,.78,.12)
 b(home,'oak',-3,.34,.57,.67,.67,.6,cube,true)
 const kit=group(home,-2,.86,1.85)
 b(kit,'#ac4424',0,.18,0,.82,.36,.44);b(kit,'#283235',0,.28,0,.85,.05,.46)
 b(kit,'#252724',0,.41,0,.32,.1,.06);b(kit,'#ffcf73',0,.27,-.24,.12,.14,.05)
 b(kit,'#fff3ce',.31,.01,-.39,.4,.012,.29).rotation.y=.22
 b(home,'wood',2.5,.28,.93,1.94,.55,3.25,cube,true)
 b(home,'oak',2.5,.64,-.67,2,1.25,.15)
 b(home,'#d7cfb1',2.5,.64,.93,1.89,.21,3.2)
 b(home,'#efe3cc',2.5,.82,-.21,1.24,.2,.62,ball)
 for(let i=0;i<12;i++)b(messy,i%2?'#6d7376':'#767e82',2.5+r()*.35,.8,.55+i*.15,1.64,.28+r()*.36,.65,rock).rotation.y=r()-.5
 for(let i=0;i<3;i++)b(clean,'#88a396',2.5,.81+i*.13,1.85,1.64,.15,.96)
 for(let i=0;i<29;i++){
 const x=i<5?-3.4+r()*.9:r()*3.8-2.5,y=i<5?.86:.03,z=i<5?1.5+r()*.6:r()*3-.1
 if(i<11){const cup=group(messy,x,y+.16,z,r()*6);b(cup,'cup',0,0,0,.29,.32,.29,new T.CylinderGeometry(.56,.4,1,24));b(cup,'#fff7dc',0,.16,0,.34,.022,.34,tube)}
 else b(messy,i%2?'#dbd6c7':'#c4bba3',x,y+.07,z,.13+r()*.26,.18,.22,rock)
 }
 const vase=b(clean,'#92c6b4',-3,.99,1.8,.23,.36,.23,tube);vase.material.transparent=true;vase.material.opacity=.65
 for(let i=0;i<11;i++){
 const f=group(clean,-3,1,1.8,i*2.4);f.rotation.z=r()-.5
 b(f,'#50713b',0,.3,0,.015,.6,.015);b(f,i%2?'#ffe063':'#fff1ee',0,.61,0,.13,.12,.13,rock)
 }
 const basket=group(clean,1.48,.15,3.65)
 b(basket,'stone',0,-.1,0,1.4,.21,1.05,cube,true)
 for(let i=0;i<9;i++)b(basket,i%2?'#b47839':'#e3ab59',0,i*.033,0,1+i*.03,.04,.66+i*.02,tube)
 b(basket,'oak',0,.34,0,1,.91,.07,new T.TorusGeometry(.5,.026,8,32))
 b(basket,'#fff3da',-.21,.4,0,.54,.27,.54,new T.CylinderGeometry(.5,.32,1,28))
 b(basket,'#c57e2d',-.21,.54,0,.49,.01,.49,tube)
 for(let i=0;i<12;i++)b(basket,'#ffe29c',-.21+r()*.16-.08,.55,r()*.18-.09,.21,.13,.015,new T.TorusGeometry(.48,.05)).rotation.x=1.5
 for(let i=0;i<3;i++)b(basket,'#ff8014',.21+i*.08,.39,i*.18-.15,.23,.23,.23,ball)
 b(basket,'#fff5cb',.16,.54,.21,.4,.26,.013).rotation.x=-.56
 for(let i=0;i<4;i++)b(basket,'#866341',.16,.49+i*.035,.25-i*.022,.29,.008,.01)
 const warmth=light(basket,0,1,.5,2)
  for(let i=0;i<9;i++){
 const a=i*2.4,x=Math.sin(a)*.16,z=Math.cos(a)*.16
 b(messy,'#e5e0cf',-.76+x,.11,.65+z,.31,.22,.24,rock)
 }
 for(let i=0;i<90;i++)b(messy,'#72614f',r()*6-3,.016,r()*5-2.5,.03+r()*.07,.002,.06,ball)
 for(const x of [-3.8,3.8])b(home,'wood',x,.11,0,.15,.22,6)
 for(const y of [.3,1.42,2.55])b(home,'oak',0,y,-2.86,7.95,.085,.09)
 for(let i=0;i<4;i++)b(home,'wood',-2.7+i*.46,1.67,-2.8,.08,1.7,.09)
 const truck=group(s,7,0,3.45)
 b(truck,'#365861',0,.57,0,4.6,.42,1.86,cube,true)
 b(truck,'#e5d7ad',.83,1.49,0,2.86,1.76,1.94)
 b(truck,'#388383',-1.52,1.08,0,1.5,1.24,1.9)
 b(truck,'#304a52',-1.55,1.62,0,1.43,.74,1.97)
 b(truck,'#83bcb0',-1.5,2,0,1.59,.12,2)
 for(const i of [-1,1]){
 b(truck,'#ffde8b',-2.29,.83,i*.68,.1,.26,.36)
 for(const j of [-1,1])for(const d of [.8,.4])b(truck,d>.5?'#262829':'#afb6a8',j*1.46,.4,i*(d>.5?.94:1.08),d,.22,d,tube).rotation.x=pi/2
 }
  for(let i=0;i<7;i++)b(truck,'#a4997c',-.46+i*.42,1.49,-.99,.028,1.72,.045)
 for(const i of [-1,1]){
 b(truck,'#295d5b',-1.46,1.63,i*.99,.075,.78,.05)
 b(truck,'#272922',-1.98,1.55,i*1.1,.22,.29,.12)
 b(truck,'#f3d999',-1.2,1.16,i*.97,.24,.04,.04)
 }
 const people=[0,1].map(i=>{
 const p=group(s),hair=i?'#392a28':'#d2d1c7',coat=i?'#f7dbab':'#778f9c'
 for(const j of [-1,1]){
 b(p,'#394451',j*.12,.34,0,.19,.64,.2,tube)
 b(p,'#362b26',j*.12,.09,.06,.2,.18,.34,ball)
 }
 b(p,coat,0,.9,0,.65,.79,.49,new T.CylinderGeometry(.37,.56,1,16)).rotation.x=i?0:.21
  for(let j=0;j<4;j++)b(p,'#624834',0,.77+j*.11,.234,.033,.033,.033,ball)
 for(const j of [-1,1])b(p,i?'#e6a57b':'#d5c5ae',j*.083,1.19,.204,.095,.22,.05).rotation.z=-j*.62
 const h=group(p,0,1.43,i?0:.13)
 b(h,'#edb48b',0,0,0,.46,.51,.46,ball)
 b(h,hair,0,.113,-.052,.51,.4,.5,ball)
 b(h,hair,0,i?-.09:.21,-.25,.24,i?.58:.22,.22,ball)
 for(const j of [-1,1]){
 b(h,'#38261e',j*.089,0,.212,.037,.045,.027,ball)
 b(h,'#da8974',j*.13,-.055,.18,.074,.033,.03,ball)
 }
 b(h,'#9e5340',0,-.095,.207,.075,.016,.02,ball)
 p.scale.setScalar(i?1.06:.95);return p})
 const arms=people.map((p,i)=>[-1,1].map(j=>{
 const a=group(p,j*.246,1.15,0);b(a,i?'#f7dbab':'#778f9c',0,-.22,0,.17,.5,.17,tube);b(a,'#edb48b',0,-.49,0,.15,.17,.15,ball);return a}))
 const pencil=b(arms[0][1],'#fab632',0,-.56,0,.03,.34,.03,tube)
 const strip=group(fresh,1.26,0,3.31)
 b(strip,'wood',0,1.09,0,.32,2.18,.09)
 for(const y of [.87,1.27,1.69])b(strip,'#35251e',0,y,.05,.25,.015,.01)
 const motes=new T.BufferGeometry(),coords=new Float32Array(1800)
 for(let i=0;i<600;i++)coords.set([r()*40-20,r()*6,r()*29-14],3*i)
 motes.setAttribute('position',new T.BufferAttribute(coords,3))
 const dust=new T.Points(motes,new T.PointsMaterial({color:0xffefab,size:.044,transparent:true,opacity:.7}));s.add(dust)
 const steam=Array.from({length:15},()=>b(basket,'#fffbea',0,0,0,.055,.1,.06,ball))
 steam[0].material.transparent=true;steam[0].material.opacity=.16;steam[0].material.depthWrite=false
 const path=Array.from({length:34},()=>b(s,'#ffcf71',0,0,0,.055,.055,.055,ball));path[0].material.emissive.set(0xffbb44).multiplyScalar(2)
 const sky=new T.HemisphereLight(0xfff6de,0x948778,1),sun=new T.DirectionalLight(0xffe1ac,3);s.add(sky,sun)
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-26,right:26,top:24,bottom:-24});sun.shadow.normalBias=.035
 const fog=new T.FogExp2(0xc3dfdc,.031);s.fog=fog;s.background=fog.color
 let dusk=0,gold=0
  let transfer=0
 const carried=strip.clone();s.add(carried)
 const packed=kit.clone();s.add(packed)
 return {loadStrip(){transfer=performance.now()},blocked:(x:number,z:number)=>Math.abs(x)>24||Math.abs(z)>20||blocks.some(a=>x>a.min.x&&x<a.max.x&&z>a.min.z&&z<a.max.z),
 update(t:number,dt:number,stage:number,step:number,pos:T.Vector3,focus:boolean,snap:boolean,packing:number){
 const warm=stage===4,l=snap?1:1-Math.exp(-dt*1.35)
 dusk+=((warm?1:0)-dusk)*l;gold+=((stage===3?1:0)-gold)*l
 fog.color.set(0xc4dedf).lerp(new T.Color(0xffcd94),gold).lerp(new T.Color(0x626f91),dusk)
 sky.intensity=.87-.83*dusk;sun.intensity=3.2-3*dusk;sun.position.set(14,18-11*gold-13*dusk,12);sun.color.set(0xffe6bb).lerp(new T.Color(0xff9e4b),gold)
 s.environmentIntensity=.19-.22*dusk;windows.emissive.set(0xffac45).multiplyScalar(dusk*1.7)
 lamp.color.set(warm?0xffbd63:0x8ecbff);lamp.intensity=warm?26:15;bulb.material.emissive.copy(lamp.color)
 clean.visible=warm;messy.visible=!warm;kit.visible=step===0||warm;warmth.visible=warm
 hinge.rotation.y+=(((step>0&&!warm||Math.abs(pos.x+12)<2.3&&Math.abs(pos.z)<2.8)?-1.57:0)-hinge.rotation.y)*(snap?1:1-Math.exp(-dt*8))
 frames[1].visible=stage<3;mat('wood').emissiveIntensity=0
 for(const m of [kit.children[0] as T.Mesh<T.BoxGeometry,T.MeshStandardMaterial>,frames[1],basket.children[1] as T.Mesh<T.BoxGeometry,T.MeshStandardMaterial>]){
 if(!m.userData.own){m.material=m.material.clone();m.userData.own=true}
 const active=m===frames[1]?stage===2:m===kit.children[0]?step===0:step===6
 m.material.emissive.set(0xffa530);m.material.emissiveIntensity=active?(focus?.24:.1+.07*Math.sin(t*3)):0}
  if(snap)transfer=0
 const u=transfer?Math.min(1,(t*1000-transfer)/2300):1
 carried.visible=u<1
 carried.position.set(11.8-3.5*u,.1+u,1.05+u*1.5)
 carried.rotation.z=u*1.56
 packed.visible=packing>0
 if(packing>0){
 const v=new T.Vector3(3.5,1.23,-8.2).sub(pos).normalize()
 packed.position.copy(pos).addScaledVector(v,.88)
 packed.position.y-=.58+Math.abs(packing-.5)*1.15
 packed.rotation.y=Math.atan2(v.x,v.z)
 packed.children[3].position.y=.41+(1-packing)*.39
 }
 strip.visible=pencil.visible=stage>=3&&u===1
 people.forEach((p,i)=>{
 p.position.set(stage<3?9.8: i?2.82:3.94,.012*Math.sin(t*2+i),stage<3?i?1.64:-1.55:-8.28)
  if(u<1)p.position.set(i?10.15-1.85*u:9.8,0,i?1.77+u*1.4:-1.55)
 p.rotation.y=stage<3||u<1?Math.atan2(pos.x-p.position.x,pos.z-p.position.z):i?2.4:-2.45
 arms[i].forEach((a,j)=>a.rotation.x=u<1&&i?-1.42:stage<3?-.15:i?(j?-1.15:-1.86):j?-1.9+.28*Math.sin(t*2):-.1)
 })
 dust.position.set(Math.sin(t*.4),Math.sin(t*.6)*.26,0)
 steam.forEach((m,i)=>{const u=(i/15+t*.47)%1;m.position.set(-.22+.08*Math.sin(i+t*2),.57+u*.69,.08*Math.cos(i+t));m.scale.x=.04+u*.09})
 path.forEach((m,i)=>{m.visible=stage===3||step===6;const f=(i+t*2)%34/34,x=stage===3?10-8*Math.min(1,f*2):2-14*Math.max(0,f*2-1);m.position.set(x,ground(x)+.1+.06*Math.sin(i+t*3),stage===3?-8*Math.max(0,f*2-1):-8+8*Math.min(1,f*2))})
 }}
}




