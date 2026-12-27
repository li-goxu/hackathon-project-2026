// The corridor opens west (-X). Each landing uses the same destination menu.
const locationNames=['203　卧室','二楼　走廊','204　陈伯家','一楼　槐树小院','顶楼　晒台']
const landings={},outsideBounds={3:[6.6,5.4],4:[5.6,4.4]}
const outdoorObstacles={3:[],4:[]}
const outdoorMessages={3:'看看 203 的信箱，或去树下坐坐',4:'风铃和晾衣架都可以互动'}
function stairMenu(){
 if(toys.carrying||carryingBox()||stage===11||stage===12){notice('先放下手里的物品，再走楼梯。');return}
 modal('stairs');rowActions=[]
 social.innerHTML='<nav><small>长青里　·　3 号楼</small><h2>想去哪儿？</h2><p>当前在'+locationNames[room]+'</p></nav>'
 for(const n of [3,1,4])if(n!==room)option(locationNames[n],()=>changeLanding(n))
 option('留在这里',()=>{})
 social.querySelector('nav').insertAdjacentHTML('beforeend','<small>↑ ↓ 选择　E 确认　Esc 返回</small>')
 selectRow(0)
}
function changeLanding(n){
 if(busy||![1,3,4].includes(n))return
 busy=true;keys.clear();drag=false;focusMove=null;cancelDialogue();deselect()
 const t0=performance.now()
 let switched=false
 function transit(t){
  const u=Math.min(1,(t-t0)/760)
  view.style.opacity=String(.04+.96*Math.abs(2*u-1))
  if(!switched&&u>=.5){
   switched=true
   go(n)
   if(n===1)aim(-4.15,1.57,.08,new V(-1.8,1.24,0),66)
   else aim(0,1.59,n===3?3.31:2.28,new V(-.65,1.24,-2),68)
   stepPos.copy(cam.position);focusTask(true);doorArrived()
   if(n>=3)notice(outdoorMessages[n]+'　·　R 看向楼梯')
  }
  dirty=true
  if(u<1)requestAnimationFrame(transit)
  else{busy=false;view.style.opacity='1';dirty=true}
 }
 footstep(.83);setTimeout(()=>footstep(.76),238);setTimeout(()=>footstep(.65),485)
 requestAnimationFrame(transit)
}
function landing(index,pieces,center){
 const e=lifeBind(index,pieces,'楼梯 · 选择去处',stairMenu,center.toArray(),3.1)
 e.always=true;e.stairs=true
 landings[index]={center,label:'楼梯 · 选择去处',entry:e}
}
function obstacle(i,x,z,w,d){outdoorObstacles[i].push([x,z,w,d])}
function outdoorBlocked(i,x,z){
 const [w,d]=outsideBounds[i]
 return Math.abs(x)>w-.32||Math.abs(z)>d-.32||outdoorObstacles[i].some(([a,b,c,e])=>Math.abs(x-a)<c/2+.26&&Math.abs(z-b)<e/2+.26)
}
const stone=real('wall',0xafa99b,3,2),metal=mat(0x354544),chestnut=real('wood',0x905937,2,1)
function rail(a,b,r,m=metal,parent=scene){
 const v=b.clone().sub(a),mid=a.clone().lerp(b,.5)
 const o=C(m,mid.x,mid.y,mid.z,r,v.length(),r,parent)
 o.quaternion.setFromUnitVectors(new V(0,1,0),v.normalize());return o
}
function plaque(x,y,z,w,h,lines,angle=0){
 const card=print(x,y,z,w,h,lines,'#f2e5b9','#21514b');card.rotation.y=angle;return card
}
// Two flights share the corridor threshold. Destinations remain dormant.
lifeAdd(1,()=>{
 const black=new T.MeshBasicMaterial({color:0x000000,fog:false})
 const edge=-5
 B(black,-8.42,1,0,.12,7,2.7,0)
 B(black,-6.7,3.9,0,3.45,.12,2.65,0)
 B(black,-6.7,-2.2,0,3.45,.12,2.65,0)
 B(black,-5.04,-1.14,0,.08,2.15,2.6,0)
 for(let s of [-1,1]){
  const z=s*.632
  for(let j=0;j<12;j++){
   const x=edge-.14-.28*j,y=s*(j+1)*.166
   const fade=Math.pow(1-j/11,1.6)
   const shade=(color)=>new T.MeshStandardMaterial({color:new T.Color(color).multiplyScalar(fade),roughness:1,metalness:0})
   B(shade(0xbcb4a4),x,y-.035,z,.284,.07,1.22,.003)
   B(shade(0x716b61),x+(s>0?.12:-.12),y-.123,z,.04,.166,1.22,0)
   B(shade(0xeedcba),x+.115,y+.003,z,.036,.007,1.20,0)
   B(shade(0xc4baa6),x,.86,1.29*s,.282,6,.1,0)
   if(!(j%2))C(metal,x,y+.4,s*.043,.016,.9,.016)
  }
  for(const a of [.43,.86])rail(new V(-5,a,s*.043),new V(-8.36,a+s*1.992,s*.043),a>.5?.034:.014,a>.5?chestnut:metal)
  rail(new V(-5,.88,s*1.15),new V(-8.36,.88+s*1.992,s*1.15),.035,chestnut)
 }
 B(metal,-5.04,.59,0,.086,1.46,.107)
 plaque(-4.985,1.21,0,.44,.4,['2F'],PI/2)
})

function buildReserveLocations(){
rooms.push([],[])
function openAir(i){
 const [w,d]=outsideBounds[i],roof=i===4
 const ground=real('wall',roof?0xaba49c:0xb7ae98,6,5)
 B(ground,0,-.08,0,w*2,.16,d*2,0)
 const joint=mat(0x79766c)
 for(let x=-w;x<w;x+=1.2)B(joint,x,.001,0,.014,.003,2*d,0)
 for(let z=-d;z<d;z+=1.2)B(joint,0,.002,z,w*2,.003,.014,0)
 scene.add(new T.HemisphereLight(0xfff4de,0xb1a999,1.46))
 const sun=new T.DirectionalLight(roof?0xffcf93:0xffebc3,2.35)
 sun.position.set(-6,9,4);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-10,right:10,bottom:-10,top:10,near:.1,far:36})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00028;sun.shadow.normalBias=.026;scene.add(sun)
 const g=canvas(512),sky=g.createLinearGradient(0,0,0,512)
 sky.addColorStop(0,'#47769e');sky.addColorStop(.43,roof?'#c2cbd3':'#b8daed');sky.addColorStop(.52,roof?'#ffcf9a':'#fff4d9');sky.addColorStop(1,'#b0a693')
 g.fillStyle=sky;g.fillRect(0,0,512,512)
 const texSky=new T.CanvasTexture(g.canvas);texSky.colorSpace=T.SRGBColorSpace
 obj(new T.SphereGeometry(48,32,16),new T.MeshBasicMaterial({map:texSky,side:T.BackSide,depthWrite:false,fog:false}),0,0,0).castShadow=false
 // Repeated residential windows on a single texture per facade.
 const facades=[]
 for(const shade of ['#b5a18a','#b0a99b','#999794']){
  const c=canvas(512);c.fillStyle=shade;c.fillRect(0,0,512,512)
  for(let row=0;row<6;row++)for(let col=0;col<4;col++){
   const x=col*128+24,y=row*86+16
   c.fillStyle='#706960';c.fillRect(x-3,y-2,79,53)
   for(let pane=0;pane<3;pane++){
    c.fillStyle=rand()>.79?'#efd6a7':rand()>.5?'#576569':'#38464b';c.fillRect(x+pane*25,y,23,46)
   }
   c.fillStyle='#ddd1bb';c.fillRect(x-6,y+48,86,4)
   if(rand()>.56){c.fillStyle='#c8c8ba';c.fillRect(x+55,y+54,29,17);c.fillStyle='#7d8078';c.beginPath();c.arc(x+75,y+62,6,0,2*PI);c.fill()}
  }
  const map=new T.CanvasTexture(c.canvas);map.colorSpace=T.SRGBColorSpace
  facades.push(new T.MeshStandardMaterial({map,roughness:.94}))
 }
 for(let j=0;j<16;j++){
  const a=j*PI/8,r=(roof?19:14)+rand()*4,h=roof?rand()*9-3:6+rand()*6
  const b=B(facades[j%3],r*cos(a),h-7.5,r*sin(a),7+rand()*3,15,4,0)
  b.rotation.y=PI/2-a;b.castShadow=false
 }
 for(const side of [-1,1]){
  const h=roof?.82:2.05
  B(stone,side*w,h/2,0,.16,h,2*d,0);B(stone,0,h/2,side*d,w*2,h,.16,0)
  B(enamel,side*w,h,0,.215,.08,2*d);B(enamel,0,h,side*d,w*2,.08,.215)
  if(roof){
   B(metal,side*w,1.14,0,.045,.045,2*d);B(metal,0,1.14,side*d,w*2,.045,.045)
   for(let j=-4;j<=4;j++){C(metal,side*w,.99,j,.017,.32,.017);C(metal,j,.99,side*d,.017,.32,.017)}
  }
 }
 const start=scene.children.length
 B(wall,0,1.5,d-.05,3.6,3,.47,0)
 B(green,0,.43,d-.3,3.6,.86,.04,0)
 B(enamel,0,3,d-.32,3.98,.15,1.15)
 B(metal,0,1.14,d-.38,1.46,2.28,.15)
 for(const sign of [-1,1]){
  B(0x55645d,.35*sign,1.14,d-.47,.666,2.19,.04)
  B(0x839296,.35*sign,1.58,d-.51,.48,.77,.04)
  B(brass,.10*sign,1,d-.55,.028,.38,.06)
 }
 plaque(0,2.56,d-.32,1.39,.31,['3 号楼  ·  楼梯间'],PI)
 landing(i,scene.children.slice(start),new V(0,1.24,d-.52))
 obstacle(i,0,d-.25,3.6,.68)
}
function benchAt(i,x,z){
 const start=scene.children.length
 for(let j=0;j<5;j++)B(chestnut,x,.48,z-.22+j*.11,2.14,.066,.097,.009)
 for(let j=0;j<3;j++)B(chestnut,x,.67+j*.135,z-.245,2.14,.108,.058,.009)
 for(let a of [-.83,.83]){
  B(metal,x+a,.45,z-.24,.056,.91,.055)
  B(metal,x+a,.22,z+.19,.055,.45,.055)
  B(metal,x+a,.418,z,.06,.06,.51)
 }
 obstacle(i,x,z,2.2,.59);ao(x,.013,z,2.55,1)
 lifeBind(i,scene.children.slice(start),'在长椅上歇一会儿',()=>{
  const old=cam.position.clone(),oldYaw=yaw,oldPitch=pitch
  modal('bench');aim(x,1.22,z+.08,new V(x,1.23,z+3),71)
  social.innerHTML='<nav><small>树影下的长椅</small><p>楼上飘来饭菜的香味。</p></nav>'
  const leave=()=>{cam.position.copy(old);yaw=oldYaw;pitch=oldPitch;dirty=true}
  option('起身',leave);selectRow(0);benchExit=leave
 },[x,.65,z])
}
let benchExit=null
lifeAdd(3,()=>{
 openAir(3)
 benchAt(3,-2.52,-2.81)
 for(let [x,z] of [[-4.4,-2.66],[4.72,2.35]]){
  C(stone,x,.19,z,.99,.38,1.08);C(0x624936,x,.4,z,.91,.045,.91)
  C(chestnut,x,1.85,z,.155,3.3,.23)
  for(let i=0;i<7;i++){
   const a=i*2.4,r=.68+rand()*.63,h=3.39+rand()
   rail(new V(x,2.03,z),new V(x+r*cos(a),h,z+r*sin(a)),.072,chestnut)
   for(let k=0;k<4;k++){
    const crown=obj(new T.DodecahedronGeometry(.64+rand()*.54,2),[0x547142,0x637e42,0x79954a,0x405e36][k],x+r*cos(a)+rand()-.5,h+rand()*.8,z+r*sin(a)+rand()-.5)
    crown.scale.y=.78
   }
  }
  ao(x,.015,z,3.5,3.5);obstacle(3,x,z,2.05,2.05)
 }
 const start=scene.children.length
 B(0x405d50,1.6,1.21,-5.19,3.1,1.33,.22)
 for(let j=0;j<8;j++){
  const x=.5+j%4*.73,y=1.51-.59*Math.floor(j/4)
  B(j===2?0xa44732:0x668072,x,y,-5.045,.692,.552,.076)
  B(0x292f2d,x,y+.11,-4.995,.48,.043,.012,0)
  plaque(x,y-.064,-4.993,.25,.11,[String(201+j)])
  C(brass,x+.246,y-.12,-4.991,.024,.025,.024).rotation.x=PI/2
 }
 let opened=false
 lifeBind(3,scene.children.slice(start),'查看 203 信箱',()=>{
  notice(opened?'字条背面写着：明天下午，一起去天台收衣服。':'陈伯的字条：小默，风大，帮我看看天台上的衣服。')
  opened=true
 },[1.96,1.51,-4.99])
 obstacle(3,1.6,-5.1,3.2,.52)
 for(let x of [-5.51,-4.34,-3.09,4.25,5.35])plant(x,0,-4.66,1.45)
})

lifeAdd(4,()=>{
 openAir(4)
 for(let x of [-4,-3,-2,3,4])plant(x,0,-3.54,1.6)
 obstacle(4,-3,-3.54,3,.7);obstacle(4,3.5,-3.54,2,.7)
 for(let x of [-1.65,1.65]){
  C(metal,x,1,-1.85,.036,2,.036)
  B(metal,x,.05,-1.85,.1,.1,1)
 }
 rail(new V(-1.7,2,-1.85),new V(1.7,2,-1.85),.031)
 obstacle(4,0,-1.85,3.5,.45)
 const start=scene.children.length
 for(let j=0;j<3;j++){
  let x=j-1
  const cloth=real('wall',[0xc6d3da,0x667789,0xe5d6b4][j],1,1)
  for(let k=-8;k<=8;k++)B(cloth,x+k*.043,1.5,-1.85+.021*Math.cos(k),.046,.98+.013*Math.sin(k),.047,.006)
  for(let s of [-1,1])B(chestnut,x+s*.28,1.99,-1.82,.032,.136,.05)
 }
 const laundry=scene.children.slice(start)
 lifeBind(4,laundry,'收下陈伯晾的衣物',()=>{
  laundry.forEach(o=>o.visible=false)
  remember('laundry','帮陈伯收了衣物');notice('衣服叠好了，回二楼交给陈伯吧。')
 },[0,1.55,-1.85])
 const hook=scene.children.length
 B(metal,3.5,1.3,1,.07,2.6,.07);B(metal,3,2.58,1,1,.05,.05)
 for(let j=-2;j<=2;j++){
  C(brass,2.7+j*.09,1.79,1,.029,.46+j*.06,.029)
  C(metal,2.7+j*.09,2.21,1,.004,.68,.004)
 }
 lifeBind(4,scene.children.slice(hook),'轻拨风铃',()=>{
  ;[784,1175,988,1568].forEach((hz,j)=>setTimeout(()=>tone(hz,hz,.65,.025),j*123))
 },[2.7,1.8,1])
 obstacle(4,3.5,1,.12,.12)
})
}
const indoorBlock=blocked
blocked=(x,z)=>room>=3?outdoorBlocked(room,x,z):room===1?(x< -5||x>4.19||Math.abs(z)>.64):indoorBlock(x,z)
footprints[1][0]=[-1.6,0,13.2,2.6]

