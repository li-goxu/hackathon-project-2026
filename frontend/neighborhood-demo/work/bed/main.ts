import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {assets} from './assets'
const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.025,60)
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
const view=renderer.domElement;document.body.prepend(view)
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03
let seed=8733
const rand=()=>((seed=seed*16807%2147483647)/2147483647)
const {sin,cos,PI,exp,abs}=Math,V=T.Vector3
const loader=new T.TextureLoader()
function tex(key:string,x=1,y=1){
 const t=loader.load('data:image/jpeg;base64,'+assets[key]);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(x,y);t.anisotropy=8
 if(key.endsWith('diff')||key==='street')t.colorSpace=T.SRGBColorSpace
 return t
}
let street=tex('street');street.mapping=T.EquirectangularReflectionMapping;scene.background=scene.environment=street;scene.environmentIntensity=.29;scene.backgroundIntensity=1.65;scene.backgroundBlurriness=.028
function real(key:string,color:number,x=1,y=1){
 return new T.MeshStandardMaterial({color,map:tex(key+'_diff',x,y),normalMap:tex(key+'_nor_gl',x,y),normalScale:new T.Vector2(.45,.45),roughnessMap:tex(key+'_rough',x,y),roughness:.94})
}
const wood=real('wood',0xd7a579),oak=real('wood',0xd7ae83),wall=real('wall',0xe7d6bd,1.4,1),floor=real('floor',0xffddbe,2.7,2.4)
const mat=(color:number)=>new T.MeshStandardMaterial({color,roughness:.84})
const brass=new T.MeshStandardMaterial({color:0xc49b66,roughness:.42,metalness:.78})
const mess=new T.Group(),neat=new T.Group();scene.add(mess,neat)
const blanketLayer=new T.Group();scene.add(blanketLayer)
const trashLayer=new T.Group();scene.add(trashLayer)
const blanketObjects:T.Group[]=[],paperCupGroups:T.Group[]=[],paperScrapGroups:T.Group[]=[],sockGroups:T.Group[]=[]
type M=T.Material|number
function obj(g:T.BufferGeometry,m:M,x:number,y:number,z:number,p:T.Object3D=scene){
 let a=new T.Mesh(g,typeof m==='number'?mat(m):m);a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;p.add(a);return a
}
function box(m:M,x:number,y:number,z:number,w:number,h:number,d:number,r=.003,p:T.Object3D=scene){
 return obj(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z,p)
}
function cyl(m:M,x:number,y:number,z:number,r:number,h:number,r2=r,p:T.Object3D=scene){return obj(new T.CylinderGeometry(r,r2,h,40),m,x,y,z,p)}
function line(m:M,pts:T.Vector3[],r=.003,p:T.Object3D=scene){return obj(new T.TubeGeometry(new T.CatmullRomCurve3(pts),Math.max(12,pts.length*2),r,6),m,0,0,0,p)}
function canvas(w=512){let c=document.createElement('canvas');c.width=c.height=w;return c.getContext('2d')!}
const ac=canvas(128),grad=ac.createRadialGradient(64,64,0,64,64,64);grad.addColorStop(0,'#000f');grad.addColorStop(.63,'#0009');grad.addColorStop(1,'#0000');ac.fillStyle=grad;ac.fillRect(0,0,128,128)
let shadow=new T.CanvasTexture(ac.canvas)
function ao(x:number,y:number,z:number,w:number,d:number,opacity=.8,p:T.Object3D=scene){
 const a=obj(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shadow,transparent:true,opacity,depthWrite:false}),x,y,z,p);a.rotation.x=-PI/2;a.castShadow=false
}
box(floor,-.55,-.054,.4,5.1,.1,5.5,0)
box(wall,-.55,1.48,-2.08,5.15,3,.15,0);box(wall,-3.06,1.48,.5,.14,3,5.3,0)
box(wall,-.55,1.48,3.05,5.15,3,.13,0);box(0xd5cdbd,-.55,3,.4,5.1,.12,5.5,0)
for(let [y,z,h,d] of [[.42,.45,.84,5.1],[2.78,.45,.44,5.1],[1.7,-1.85,1.72,.32],[1.7,1.67,1.72,2.7]])box(wall,1.94,y,z,.16,h,d,0)
const trim=0xb8ad98
for(let s of [-2.99,1.85])box(trim,s,.071,.42,.058,.15,5.04)
for(let z of [-1.978,2.96])box(trim,-.56,.071,z,5,.15,.051)
for(let z of [-1.69,.32,-.68])box(trim,1.818,1.7,z,.116,1.76,.06)
for(let y of [.84,2.55])box(trim,1.8,y,-.68,.28,.065,2.22)
for(let i=0;i<24;i++)box(0xb7af9d,1.745,2.5-i*.072,-.68,.082,.007,2.04,.002).rotation.z=-.057+.014*sin(i)
for(let z of [-1.52,-.83,-.2,.19])cyl(0x827560,1.717,1.85,z,.003,.1+1.28)
line(0xc1b69c,[new V(1.7,2.5,.25),new V(1.69,1.08,.23),new V(1.69,1.1,.28),new V(1.7,2.5,.29)],.003)
const sun=new T.DirectionalLight(0xffdda1,5);scene.add(sun,sun.target)
sun.position.set(5,2.61,-1.92);sun.target.position.set(0,.43,-.24);sun.castShadow=true
Object.assign(sun.shadow.camera,{near:.1,far:14,left:-3.3,right:3.3,top:3,bottom:-3});sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00016;sun.shadow.normalBias=.004
const bounce=new T.HemisphereLight(0xfff4df,0xeeb784,.58),windowLight=new T.PointLight(0xffedd5,6,7);windowLight.position.set(1.4,1.95,-.64);scene.add(bounce,windowLight)
const windowSkyCanvas=canvas(),windowSky=windowSkyCanvas.canvas.getContext('2d')!
const windowSkyTexture=new T.CanvasTexture(windowSkyCanvas.canvas);windowSkyTexture.colorSpace=T.SRGBColorSpace
const windowSkyMaterial=new T.MeshBasicMaterial({map:windowSkyTexture,side:T.DoubleSide})
const windowSkyPanel=obj(new T.PlaneGeometry(2.01,1.72),windowSkyMaterial,2.035,1.7,-.685)
windowSkyPanel.rotation.y=PI/2
const ceilingLamp=new T.Group();ceilingLamp.position.set(-.55,2.82,.48);scene.add(ceilingLamp)
const lampMetal=new T.MeshStandardMaterial({color:0x9b805b,metalness:.55,roughness:.38})
const lampShade=new T.MeshStandardMaterial({color:0xe7dfc9,roughness:.42})
const lampBulbMaterial=new T.MeshStandardMaterial({color:0xffe6ad,emissive:0xffc56f,emissiveIntensity:.025,roughness:.28})
cyl(lampMetal,0,.04,0,.14,.04,.14,ceilingLamp)
cyl(lampShade,0,-.01,0,.24,.08,.16,ceilingLamp)
const lampBulb=cyl(lampBulbMaterial,0,-.085,0,.13,.035,.13,ceilingLamp)
const roomLampLight=new T.PointLight(0xffd4a0,0,8,1.5);roomLampLight.position.set(-.55,2.53,.48);scene.add(roomLampLight)
const roomLampSwitch=new T.Group();roomLampSwitch.position.set(-.96,1.2,2.97);scene.add(roomLampSwitch)
box(0x55473a,0,0,0,.14,.19,.035,.009,roomLampSwitch)
box(0xe3d6bd,0,0,-.021,.105,.15,.015,.006,roomLampSwitch)
const roomSwitchSlot=box(0x594f43,0,0,-.031,.05,.087,.008,.003,roomLampSwitch)
const roomSwitchLever=box(brass,0,-.026,-.04,.043,.058,.016,.006,roomLampSwitch)
let roomLampOn=false
const roomSwitchSystems:Array<{root:T.Group;lever:T.Mesh;bulbMaterial:T.MeshStandardMaterial}>=[]
const roomSwitchableLights:T.PointLight[][]=[[],[],[]]
function toggleRoomLamp(){
 roomLampOn=!roomLampOn;roomLampLight.intensity=roomLampOn?5.8:0
 lampBulbMaterial.emissiveIntensity=roomLampOn?1.5:.025
 roomSwitchLever.position.y=roomLampOn ? .026 : -.026
 dirty=true
}
function cloth(col:string,pattern=''){
 const g=canvas();g.fillStyle=col;g.fillRect(0,0,512,512)
 if(pattern==='stripe'){g.fillStyle='#515967';for(let i=0;i<512;i+=16)g.fillRect(i,0,2,512)}
 for(let j=0;j<512;j+=2){g.fillStyle='#fff1';g.fillRect(j,0,1,512);g.fillStyle='#0001';g.fillRect(0,j,512,1)}
 for(let i=0;i<60000;i++){g.fillStyle=rand()<.5?'#ffffff18':'#160f071c';g.fillRect(rand()*512,rand()*512,1+rand()*3,1)}
 if(pattern==='stitch')for(let i=0;i<=512;i+=64){
 g.strokeStyle='#302816aa';g.lineWidth=2;g.beginPath();g.moveTo(i,0);g.lineTo(i,512);g.moveTo(0,i);g.lineTo(512,i);g.stroke()
 g.setLineDash([5,4]);g.strokeStyle='#fff6';g.lineWidth=1;g.stroke();g.setLineDash([])}
 let map=new T.CanvasTexture(g.canvas);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 if(pattern==='stitch')map.repeat.set(5,4)
 return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.002,side:T.DoubleSide,roughness:1})
}
const linen=cloth('#576682'),white=cloth('#dfcaa9','stripe'),quilt=cloth('#747042','stitch')
ao(0,0,-.82,2.45,3.38,.99);ao(0,.001,-.82,2,2.84,.87)
for(let x of [-.79,.79]){
 box(wood,x,.327,-.83,.065,.224,2.1,.009)
 for(let z of [-1.91,.27]){
 let h=z<0?1.24:.455
 box(wood,x,h/2,z,.096,h,.103,.009);ao(x,0,z,.31,.31)
 for(let y of [.26,.37]){let cap=cyl(brass,x,y,z+.053,.014,.006);cap.rotation.x=PI/2;box(0x46362a,x,y,z+.057,.017,.002,.002,0)}}
}
for(let i=-5;i<=5;i++)box(wood,i*.134,.84,-1.917,.071,.53,.048,.004)
for(let y of [.55,1.109])box(wood,0,y,-1.917,1.54,.14,.071,.008)
box(wood,0,.357,.256,1.52,.243,.074,.006)
box(white,0,.487,-.828,1.51,.205,2.075,.049)
for(let y of [.405,.573])box(0xd5be9b,0,y,-.828,1.515,.013,2.077,.006)
function fabric(fn:(u:number,v:number)=>T.Vector3,m:M,w:number,h:number,parent:T.Object3D=scene){
 const g=new T.PlaneGeometry(1,1,w,h),p=g.attributes.position
 for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){const a=fn(i/w,j/h);p.setXYZ(j*(w+1)+i,a.x,a.y,a.z)}
 g.computeVertexNormals();obj(g,m,0,0,0,parent)
}
const pt=(i:number)=>i/99
function seam(fn:(u:number,v:number)=>T.Vector3,m:M,r:number,p:T.Object3D){
 for(let edge of [0,1]){line(m,Array.from({length:100},(_,i)=>fn(pt(i),edge)),r,p);line(m,Array.from({length:100},(_,i)=>fn(edge,pt(i))),r,p)}
}
for(let side of [-1,1]){
 const pillow=(u:number,v:number)=>{
 const x=u*2-1,z=v*2-1,f=Math.max(0,(1-x*x)*(1-z*z))**.42
 return new V(-.065+.477*x+.03*z,.692-.035*z-.043*(1-f)+side*(.139*f-.037*exp(-5*(x*x+z*z))+.009*sin(43*x+z*4)*z*z*f+.01*sin(22*z)*x*x*f),-1.54+z*.303-.04*x)}
 fabric(pillow,white, 70,46);if(side===1)seam(pillow,0xad9273,.004,scene)
}
for(let clean of [false,true]){
 const blanketObject=new T.Group()
 blanketObject.name=clean?'tidy-blanket':'messy-blanket'
 blanketObject.userData.interactive='blanket'
 blanketObject.visible=!clean
 blanketLayer.add(blanketObject);blanketObjects.push(blanketObject)
 const sheet=(u:number,v:number)=>{
 let x=(u-.5)*1.59,z=v*2.11-1.88
 let drop=Math.max(0,abs(x)-.757,z-.216)*1.6
 return new V(x,.61-drop+(.003+.003*+!clean)*sin(21*x+16*z+2*sin(z*6))*sin(z*13-x*6)*(.35+.6*u)+.005*sin(46*x+z*20),z)}
 fabric(sheet,linen, 86,100,blanketObject);seam(sheet,0x465469,.004,blanketObject)
 const blanket=(u:number,v:number)=>{
 let x=u*(clean?1.74:2.11)-(clean?.87:1.25),z=(clean?-1.12:-.89+.17*cos(u*6)+.055*sin(12*u))*(1-v)+v*(clean?.215:.355+.08*sin(9*u))
 const left=Math.max(0,-x-.815),right=Math.max(0,x-.744),end=Math.max(0,z-.304)
 const ripple=(.035*sin(x*7+z*4+sin(5*z))+.019*sin(x*13-z*7+sin(x*5))+.007*sin(x*24+z*13)+.004*cos(35*z+8*x))
 const ridge=.092*exp(-((v-.17-.045*sin(9*u))**2)/.007)
 let y=.649+(.002*abs(sin(40*PI*u)*sin(32*PI*v)))+(clean?.12:1)*(ripple+ridge)+.002*sin(x*65+z*33);y=Math.max(.629,y)
 const fall=(d:number)=>Math.hypot(.065,d)-.065
 return new V(x+fall(left)-fall(right)+.047*(sin(z*15)+.25*sin(33*z))*Math.min(1,left*6),y-fall(left)*1.39-fall(right)-fall(end)*.86,z-fall(end)+.036*sin(x*22)*Math.min(1,end*8))}
 fabric(blanket,quilt, 162,140,blanketObject);seam(blanket,0x817349,.007,blanketObject)
}

// Fruit crate and reading corner
ao(1.19,0,-1.47,1.07,1)
for(let x of [.94,1.45])for(let z of [-1.77,-1.25])box(wood,x,.28,z,.052,.56,.05)
for(let i=0;i<4;i++){
 for(let z of [-1.81,-1.21])box(oak,1.2,.088+i*.131,z,.59,.101,.031)
 for(let x of [.899,1.49])box(oak,x,.088+i*.131,-1.51,.032,.105,.63)
 for(let x of [.94,1.45]){let t=cyl(brass,x,.088+i*.131,-1.19,.008,.006);t.rotation.x=PI/2}
}
for(let i=0;i<6;i++)box(oak,.943+.101*i,.57,-1.51,.098,.043,.64)
function book(x:number,y:number,z:number,a:number,p:T.Object3D=scene){
 const b=new T.Group();p.add(b);b.position.set(x,y,z);b.rotation.y=a
 box(0xe7d9b9,0,.018,0,.151,.03,.216,.002,b)
 for(let h of [.002,.035])box(0x304a46,0,h,0,.16,.004,.223,.002,b)
 box(0x294243,-.079,.019,0,.009,.034,.221,.004,b)
 for(let j=0;j<3;j++)box(0xc69e59,0,.038,-.052+j*.011,.075-j*.016,.001,.004,0,b)
}
book(1.315,.594,-1.39,.36);ao(1.315,.594,-1.39,.31,.34,.56)
const glass=new T.MeshPhysicalMaterial({color:0xeaf6ed,transparent:true,opacity:.31,roughness:.13,metalness:.4,side:T.DoubleSide})
cyl(glass,1.058,.661,-1.41,.043,.136,.034)
for(let y of [.596,.729])obj(new T.TorusGeometry(y>.7?.043:.034,.002,8,48),glass,1.058,y,-1.41).rotation.x=PI/2
ao(1.058,.594,-1.41,.15,.16)
const lamp=new T.PointLight(0xffac51,1.1,1.8);neat.add(lamp);lamp.position.set(1.28,.98,-1.58)
cyl(brass,1.28,.607,-1.63,.082,.025,.1,neat);cyl(brass,1.28,.79,-1.63,.009,.38,.009,neat)
cyl(new T.MeshStandardMaterial({color:0xffebac,emissive:0xffb440,emissiveIntensity:1.6}),1.28,1,-1.63,.095,.18,.151,neat)
const ivory=0xc5b7a3
const cup=canvas();cup.fillStyle='#ba3924';cup.fillRect(0,0,512,512)
cup.fillStyle='#ffe9b5';cup.fillRect(0,30,512,32);cup.fillRect(0,407,512,74)
cup.font='bold 78px Georgia';cup.fillText('NOODLES',22,250);cup.font='30px Georgia';cup.fillText('Instant    /    Classic',40,325)
const label=new T.CanvasTexture(cup.canvas);label.colorSpace=T.SRGBColorSpace;label.repeat.x=2
const printed=new T.MeshStandardMaterial({map:label})
for(let i=0;i<3;i++){
 let x=-1.07-i*.193,z=-1.53+rand()*.53
 const paperCup=new T.Group()
 paperCup.name='noodle-cup-'+(i+1)
 paperCup.userData.interactive='paper-cup'
 paperCup.position.set(x,0,z);trashLayer.add(paperCup);paperCupGroups.push(paperCup)
 cyl(printed,0,.068,0,.065,.134,.047,paperCup)
 cyl(0x65412b,0,.136,0,.061,.002,.061,paperCup)
 obj(new T.TorusGeometry(.064,.004,6,30),ivory,0,.135,0,paperCup).rotation.x=PI/2
 ao(0,0,0,.23,.24,.82,paperCup)
}
for(let i=0;i<2;i++){
 const sockGroup=new T.Group();sockGroup.name='sock-'+(i+1);sockGroup.userData.interactive='sock'
 sockGroup.position.set(-1.29+.11*i,0,-.52+i*.21);mess.add(sockGroup);sockGroups.push(sockGroup)
 const sock=(u:number,v:number)=>new V(.029*sin(3.6*v)+.048*(u-.5)*2,-.001+.026*sin(PI*u)*sin(PI*v)+.002*sin(18*v+u*5),.26*v+.025*u)
 fabric(sock,white,36,44,sockGroup);ao(.04,0,.13,.21,.46,.92,sockGroup)
}
// opposite wall, writing desk, radiator
box(wood,-2.64,.77,-1.08,.63,.074,1.67,.012)
for(let x of [-2.87,-2.4])for(let z of [-1.79,-.36])box(wood,x,.38,z,.06,.76,.06)
for(let i=0;i<4;i++)book(-2.58,.808+i*.039,-1.57,i*.28)
box(0x635744,-2.95,1.47,-1.08,.034,.8,1.23)
for(let j=0;j<7;j++)box(j%3?0xdfd6bc:0xab8559,-2.92+j*.001,1.34+.32*(j%2),-1.55+j*.15,.004,.22,.16).rotation.x=.22*sin(j*3)
box(wood,-2.54,1.05,2.36,.78,2.1,1.1,.024)
for(let z of [2.1,2.62]){box(oak,-2.135,1.05,z,.035,1.99,.51);box(brass,-2.099,1,z<2.3?2.29:2.44,.045,.17,.027)}
box(wood,.15,1.106,2.93,.99,2.21,.078);box(brass,.49,1,2.858,.12,.027,.08)
for(let i=0;i<19;i++)box(0xbab4a3,1.72,.39,-1.31+i*.068,.146,.575,.057,.023)
for(let y of [.162,.62])line(trim,[new V(1.73,y,-1.65),new V(1.73,y,.21)],.023)

// A paper calendar, empty hooks, a print and a small reading chair
const calendar=canvas()
calendar.fillStyle='#e5dac3';calendar.fillRect(0,0,512,512);calendar.fillStyle='#8c3425';calendar.fillRect(0,0,512,117)
calendar.fillStyle='#fff5df';calendar.font='bold 62px Georgia';calendar.fillText('04   APRIL',30,80)
calendar.font='32px Georgia';for(let i=0;i<30;i++){calendar.fillStyle=i%7===0?'#ac4836':'#44352c';calendar.fillText(String(i+1),28+i%7*68,188+Math.floor(i/7)*65)}
calendar.strokeStyle='#933717';calendar.lineWidth=4;calendar.beginPath();calendar.ellipse(183,303,31,28,.15,0,PI*2);calendar.stroke()
const paper=new T.CanvasTexture(calendar.canvas);paper.colorSpace=T.SRGBColorSpace;paper.anisotropy=8
obj(new T.PlaneGeometry(.36,.43),new T.MeshStandardMaterial({map:paper}),-1.38,1.39,-1.99).rotation.z=.045
box(wood,-1.38,1.613,-1.98,.386,.018,.027)
const clockCanvas=canvas(),clock=clockCanvas.canvas.getContext('2d')!
const WORLD_DAY_MS=20*60*1000,WORLD_START_MINUTES=18*60,worldClockEpoch=performance.now()
let clockStamp=-1
const worldMinutes=(now:number)=>(WORLD_START_MINUTES+((now-worldClockEpoch)%WORLD_DAY_MS)/WORLD_DAY_MS*1440+1440)%1440
const clockTexture=new T.CanvasTexture(clockCanvas.canvas);clockTexture.colorSpace=T.SRGBColorSpace
function paintClock(minutes:number){
 clock.setTransform(1,0,0,1,0,0);clock.clearRect(0,0,512,512);clock.fillStyle='#f8f5e9';clock.fillRect(0,0,512,512);clock.translate(256,256)
 clock.strokeStyle='#4a4037';clock.lineWidth=6;clock.beginPath();clock.arc(0,0,238,0,PI*2);clock.stroke()
 clock.textAlign='center';clock.textBaseline='middle';clock.fillStyle='#332d29';clock.font='bold 39px Georgia'
 for(let n=1;n<=12;n++){let a=n*PI/6;clock.fillText(String(n),180*sin(a),-180*cos(a))}
 for(let n=0;n<60;n++){let a=n*PI/30,inner=n%5?214:202,outer=232;clock.lineWidth=n%5?2:5;clock.beginPath();clock.moveTo(inner*sin(a),-inner*cos(a));clock.lineTo(outer*sin(a),-outer*cos(a));clock.stroke()}
 const hour=(minutes/60)%12
 clock.strokeStyle='#282623';clock.lineCap='round';clock.lineWidth=12;clock.beginPath();clock.moveTo(0,8);clock.lineTo(112*sin(hour*PI/6),-112*cos(hour*PI/6));clock.stroke()
 clock.fillStyle='#a95b39';clock.beginPath();clock.arc(0,0,15,0,PI*2);clock.fill();clock.lineCap='butt';clockTexture.needsUpdate=true
}
obj(new T.CircleGeometry(.3,80),new T.MeshStandardMaterial({map:clockTexture}),-.72,1.55,-1.985)
const WORLD_DAY_MINUTES=1440
function daylightAt(minutes:number){
 const h=(((minutes%WORLD_DAY_MINUTES)+WORLD_DAY_MINUTES)%WORLD_DAY_MINUTES)/60
 if(h<8||h>=19)return 0
 if(h<17)return 1
 return (19-h)/2
}
let windowSkyStamp=-1
function paintWindowSky(minutes:number){
 const h=minutes/60,night=h<8||h>=19,dusk=h>=17&&h<19
 const dayTop=new T.Color(0x8ab5ce),dayHorizon=new T.Color(0xd8d8c8),dayFar=new T.Color(0x788e96),dayNear=new T.Color(0x52666d)
 const duskTop=new T.Color(0xd47b58),duskHorizon=new T.Color(0xf0b778),duskFar=new T.Color(0x765046),duskNear=new T.Color(0x4b3234)
 const nightTop=new T.Color(0x122039),nightHorizon=new T.Color(0x36425b),nightFar=new T.Color(0x172233),nightNear=new T.Color(0x0d1523)
 let top: T.Color,horizon: T.Color,far: T.Color,near: T.Color
 if(night){top=nightTop;horizon=nightHorizon;far=nightFar;near=nightNear}
 else if(!dusk){top=dayTop;horizon=dayHorizon;far=dayFar;near=dayNear}
 else{
  const t=h<18?h-17:h-18,a=h<18?dayTop:duskTop,b=h<18?duskTop:nightTop
  top=a.clone().lerp(b,t)
  horizon=(h<18?dayHorizon:duskHorizon).clone().lerp(h<18?duskHorizon:nightHorizon,t)
  far=(h<18?dayFar:duskFar).clone().lerp(h<18?duskFar:nightFar,t)
  near=(h<18?dayNear:duskNear).clone().lerp(h<18?duskNear:nightNear,t)
 }
 const gradient=windowSky.createLinearGradient(0,0,0,512)
 gradient.addColorStop(0,top.getStyle());gradient.addColorStop(.68,horizon.getStyle());gradient.addColorStop(1,near.getStyle())
 windowSky.fillStyle=gradient;windowSky.fillRect(0,0,512,512)
 windowSky.fillStyle=far.getStyle()
 for(const [x,w,hgt] of [[0,70,104],[58,58,148],[108,90,92],[184,65,126],[244,74,78],[308,88,142],[383,68,102],[440,72,162]])windowSky.fillRect(x,512-hgt,w,hgt)
 windowSky.fillStyle=near.getStyle()
 for(const [x,w,hgt] of [[0,84,58],[76,62,94],[131,87,62],[211,96,83],[301,79,50],[370,80,73],[444,68,58]])windowSky.fillRect(x,512-hgt,w,hgt)
 if(night){
  windowSky.fillStyle='#d9d4bc';windowSky.beginPath();windowSky.arc(404,115,20,0,PI*2);windowSky.fill()
  windowSky.fillStyle='#e8e4ce';for(const [x,y] of [[56,73],[132,119],[206,54],[287,91],[352,185],[462,63],[489,148]])windowSky.fillRect(x,y,3,3)
 }
 else if(dusk){
  windowSky.fillStyle='#f7c17e';windowSky.beginPath();windowSky.arc(392,314,24,0,PI*2);windowSky.fill()
 }
 if(night||h>=18){
  windowSky.fillStyle='#e8c988'
  for(const [x,y] of [[18,426],[44,452],[96,408],[158,467],[236,439],[265,480],[323,405],[346,459],[418,432],[479,460]])windowSky.fillRect(x,y,5,7)
 }
 windowSkyTexture.needsUpdate=true
}
function formatWorldTime(minutes:number){
 const h=Math.floor(minutes/60)%24,m=Math.floor(minutes%60)
 return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')
}
let windowTransmission=.38
function updateWorldLighting(minutes:number){
 const daylight=daylightAt(minutes),dusk=daylight>0&&daylight<1
 if(windowSkyStamp<0||Math.abs(minutes-windowSkyStamp)>=1){windowSkyStamp=minutes;paintWindowSky(minutes)}
 sun.intensity=.04+4.96*daylight*windowTransmission
 sun.color.setHex(daylight===0?0x65749a:dusk?0xd89173:0xffdda1)
 bounce.intensity=.58
 bounce.color.setHex(0xfff4df)
 windowLight.intensity=.12+5.88*daylight*windowTransmission
 windowLight.color.setHex(daylight===0?0x7383a5:dusk?0xffd3ad:0xffedd5)
 scene.backgroundIntensity=.02+.42*daylight
 scene.environmentIntensity=.29
 $('#light').textContent=formatWorldTime(minutes)+' · '+(daylight===0?'夜晚':dusk?'黄昏':'白天')
}
obj(new T.TorusGeometry(.3,.018,12,80),brass,-.72,1.55,-1.975)
paintClock(WORLD_START_MINUTES)
for(let j=0;j<3;j++){
 const z=1.26+j*.16
 box(wood,1.82,1.6,z,.09,.086,.16)
 cyl(brass,1.75,1.6,z,.013,.09).rotation.z=PI/2
}
for(let x of [-2.18,-1.82])for(let z of [-1.19,-.84])box(wood,x,.22,z,.038,.44,.038)
box(oak,-2,.45,-1.02,.45,.05,.448,.022)
for(let z of [-1.19,-.84])box(wood,-1.81,.67,z,.042,.47,.045)
box(oak,-1.81,.841,-1.02,.048,.14,.43,.012)
ao(-2,0,-1,1,.9)
for(let i=0;i<4;i++){
 const x=-1.32+rand()*.31,z=-1.03+rand()*.24
 const paperScrap=new T.Group()
 paperScrap.name='paper-scrap-'+(i+1)
 paperScrap.userData.interactive='paper-scrap'
 paperScrap.position.set(x,0,z);trashLayer.add(paperScrap);paperScrapGroups.push(paperScrap)
 const a=obj(new T.DodecahedronGeometry(.051,1),i%2?0xc9baa3:0xeddcc0,0,.038,0,paperScrap)
 const attr=a.geometry.attributes.position
 for(let j=0;j<attr.count;j++){const x=attr.getX(j),y=attr.getY(j),z=attr.getZ(j),scale=.77+.31*sin(189*x+138*y+114*z);attr.setXYZ(j,x*scale,y*scale,z*scale)}
 a.geometry.computeVertexNormals();a.scale.set(1,.78,.88);a.rotation.z=i
 ao(0,0,0,.19,.18,.7,paperScrap)
}
for(let i=0;i<4;i++){
 const a=box(0xe2cdad,.855,1.46-i*.002,2.94,.144,.185,.004,0)
 a.position.x+=i*.123;a.rotation.z=.06*sin(i)
}
const frameWood=real('wood',0xb07950,.31,1)
for(const o of scene.children){if(o instanceof T.Mesh&&o.material===wood&&o.geometry.parameters?.width>1)o.material=frameWood}
scene.backgroundRotation.y=1.85
scene.environmentRotation.y=1.85


const $=(s:string)=>document.querySelector<HTMLElement>(s)!
let yaw=0,pitch=0,dirty=true,clean=false,drag=false
function aim(x:number,y:number,z:number,target:T.Vector3,fov:number){
 cam.position.set(x,y,z);cam.lookAt(target);cam.rotation.reorder('YXZ');yaw=cam.rotation.y;pitch=cam.rotation.x;cam.fov=fov;cam.updateProjectionMatrix();dirty=true}
function reset(){aim(-1.74,1.64,1.96,new V(.03,.56,-.69),48)}
reset()
$('#reset').onclick=reset
$('#near').onclick=()=>aim(-1.05,1.09,.24,new V(-.1,.64,-.83),56)
let blanketFlat=false
function flattenBlanket(){
 if(blanketFlat)return false
 blanketFlat=true;blanketObjects[0].visible=false;blanketObjects[1].visible=true
 renderer.shadowMap.needsUpdate=true;dirty=true;return true
}
function tidy(){
 clean=!clean;neat.visible=clean;mess.visible=!clean
 blanketFlat=clean;blanketObjects[0].visible=!clean;blanketObjects[1].visible=clean
 $('#tidy').innerText=clean?'还原房间':'整理房间';dirty=true
}
neat.visible=false;$('#tidy').onclick=tidy
const keys=new Set<string>()
onkeydown=e=>{keys.add(e.code);if(e.repeat)return;if(e.code==='KeyH')document.body.classList.toggle('clean');if(e.code==='KeyE')tidy();if(e.code==='KeyR')reset()}
onkeyup=e=>keys.delete(e.code);onblur=()=>keys.clear()
view.onpointerdown=e=>{view.setPointerCapture(e.pointerId);drag=true}
view.onlostpointercapture=view.onpointerup=()=>drag=false
view.onpointermove=e=>{if(drag){yaw-=e.movementX*.004;pitch=T.MathUtils.clamp(pitch-e.movementY*.004,-1.49,1.45);dirty=true}}
view.onwheel=e=>{cam.fov=T.MathUtils.clamp(cam.fov+e.deltaY*.027,33,78);cam.updateProjectionMatrix();dirty=true}
onresize=()=>{renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();dirty=true};dispatchEvent(new Event('resize'))
function blocked(x:number,z:number){return x< -2.81||x>1.54||z< -1.76||z>2.7||x>-.99&&x<.99&&z<.52||x>.8&&z< -1.05||x< -1.63&&z<-.65&&z> -1.36||x< -2.16&&z<-.08||x< -1.95&&z>1.66}
let last=performance.now(),loaded=false
function frame(t:number){
 const dt=Math.min((t-last)/1000,.08);last=t
 const minutes=worldMinutes(t);if(clockStamp<0||Math.abs(minutes-clockStamp)>.04){clockStamp=minutes;paintClock(minutes);updateWorldLighting(minutes);dirty=true}
 const k=(s:string)=>+keys.has(s),f=k('KeyW')-k('KeyS'),r=k('KeyD')-k('KeyA'),d=dt*1.7/Math.max(1,Math.hypot(f,r)),p=cam.position
 if(f||r){let x=p.x+d*(cos(yaw)*r-sin(yaw)*f),z=p.z-d*(sin(yaw)*r+cos(yaw)*f)
 if(!blocked(x,p.z))p.x=x;if(!blocked(p.x,z))p.z=z;dirty=true}
 if(dirty&&loaded){cam.rotation.set(pitch,yaw,0,'YXZ');renderer.render(scene,cam);dirty=false;$('#wait').style.display='none'}
 requestAnimationFrame(frame)
}
T.DefaultLoadingManager.onLoad=()=>{loaded=true;dirty=true}
requestAnimationFrame(frame)

