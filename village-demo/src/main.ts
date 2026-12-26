import * as T from 'three'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js'
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js'
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import {village,ground} from './village'
import {bench} from './doorframe'
import * as audio from './audio'
import './style.css'
const $=(q:string)=>document.querySelector<HTMLElement>(q)!
const renderer=new T.WebGLRenderer({antialias:true}),view=renderer.domElement,scene=new T.Scene(),cam=new T.PerspectiveCamera(66,1,.035,130),pos=cam.position
document.body.append(view)
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
const pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromScene(new RoomEnvironment()).texture;pm.dispose()
const world=village(scene),fx=new EffectComposer(renderer)
fx.addPass(new RenderPass(scene,cam));fx.addPass(new UnrealBloomPass(new T.Vector2(512,512),.19,.42,.88));fx.addPass(new OutputPass())
function size(){cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);fx.setSize(innerWidth,innerHeight)}
onresize=size;size()
const keys=new Set<string>(),hud=$('#hud'),end=$('#end'),cover=$('#cover'),work=$('#work')
let yaw=0,pitch=0,step=0,stage=1,focus=false,snap=true,drag=false,hidden=false,until=0,pause=0,last=0,walk=0
const target=new T.Vector3(),dir=new T.Vector3()
const actions=['拿起工具箱，读委托条','听李婆婆说话','测量旧门框','动手拆门框','','把工具安静收好，等她们量完','查看竹篮与手写便签','']
const goals=['拿起桌上的工具箱','沿石路向东，过桥找李婆婆','走近老屋，测量木门框','擦去旧门框上的积灰','','沿金光走到新家白墙边','沿金光回家，看看门边的竹篮','在山村漫步']
function say(msg='',duration=5){$('footer').textContent=msg;until=performance.now()+duration*1000}
function set(n:number){
 step=n;stage=n<2?1:n<5?2:n===5?3:4
 $('aside small').textContent=['壹　／　山坡小屋','贰　／　坡下老屋','叁　／　新家门边','肆　／　暮色归家'][stage-1]
 $('aside div').textContent=goals[n]
 target.fromArray([[-13.15,2.25,2],[9.8,1.35,-1.55],[12,1.33,1.05],[12,1.33,1.05],[0,0,0],[3.5,1.23,-8.2],[-11.35,1.77,-1.48],[0,0,0]][n])
}
function aim(){const v=target.clone().sub(pos);yaw=Math.atan2(-v.x,-v.z);pitch=Math.atan2(v.y,Math.hypot(v.x,v.z))}
const desk=bench(()=>{hud.hidden=hidden;world.loadStrip();set(5);say('小岚笑着接过木条，装上了家具车。');view.animate([{opacity:.3},{opacity:1}],{duration:900})})
function jump(n:number){
 desk.close();end.hidden=true;cover.hidden=true;hud.hidden=hidden=false;pause=0;keys.clear();say()
 set([0,0,2,5,6][n])
 const [x,z]=[[],[-17.55,-.22],[8.62,.23],[3.5,-5.07],[-9.85,-.26]][n]
 pos.set(x,ground(x)+1.56,z);aim();if(n===1)yaw=-Math.PI/2;if(n===4){yaw=1.51;pitch=-.28}
 snap=true
}
function lock(){if(!document.pointerLockElement)view.requestPointerLock?.()?.catch(()=>{})}
$('#start').onclick=()=>{audio.start();jump(1);lock()}
$('#end button').onclick=()=>{end.hidden=true;hud.hidden=hidden;set(7);lock()}
$('#end button:last-child').onclick=()=>{jump(1);lock()}
function interact(){
 if(!focus||pause)return
 audio.note(420,260)
 switch(step){
 case 0:set(1);say('坡下老屋李婆婆要搬去新住处，请拆下旧屋门框搬走');break
 case 1:set(2);say('李婆婆　我想把这扇旧门框也搬到新家去。');break
 case 2:set(3);say('门框高 2.18m　／　货车车厢限长 1.60m\n整根放不进运输车，按标准长度锯开最省事。',60);break
 case 3:document.exitPointerLock();keys.clear();hud.hidden=true;desk.open();say();break
 case 5:audio.note(990,480,.22,.05,.25);audio.note(180,85,.4,.09,.55);pause=performance.now()+2400;aim();say();break
 case 6:document.exitPointerLock();end.hidden=false;hud.hidden=true;keys.clear()
 }
 focus=false
}
function live(){return cover.hidden&&work.hidden&&end.hidden}
onkeydown=e=>{
 const k=e.key.toLowerCase();if(e.repeat)return
 if(/^[1-4]$/.test(k)){audio.start();jump(+k);return}
 if(k==='m'){say(audio.mute()?'已静音':'声音已开启',1);return}
 if(!live())return
 keys.add(k);if(k==='h')hud.hidden=hidden=!hidden
 if(k==='e')interact()
}
onkeyup=e=>keys.delete(e.key.toLowerCase());onblur=()=>keys.clear()
view.onpointerdown=e=>{drag=true;view.setPointerCapture(e.pointerId)}
view.onlostpointercapture=()=>drag=false
onmousemove=e=>{if(live()&&!pause&&(document.pointerLockElement||drag)){yaw-=e.movementX*.0028;pitch=T.MathUtils.clamp(pitch-e.movementY*.0028,-1.48,1.48)}}
const down=(a:string,b:string)=>Number(keys.has(a)||keys.has(b))
function frame(now:number){
 requestAnimationFrame(frame)
 const dt=Math.min(.1,(now-last)/1000),t=now/1000;last=now
 if(!work.hidden||!end.hidden)return
 if(pause&&now>=pause){pause=0;set(6)}
 if(now>until)$('footer').textContent=''
 if(live()&&!pause){
 const f=down('w','arrowup')-down('s','arrowdown'),a=down('d','arrowright')-down('a','arrowleft'),d=dt*3.65/Math.max(1,Math.hypot(f,a))
 const x=pos.x+d*(a*Math.cos(yaw)-f*Math.sin(yaw)),z=pos.z-d*(a*Math.sin(yaw)+f*Math.cos(yaw))
 if(!(step===0&&Math.abs(x+12)<.3&&Math.abs(pos.z)<1)&&!world.blocked(x,pos.z))pos.x=x
 if(!world.blocked(pos.x,z))pos.z=z
 if(f||a){walk+=dt;if(walk>.43){walk=0;audio.hiss(pos.x< -12?400:1260,.19,.17);audio.note(pos.x< -12?145:95,48,.15)}}
 pos.y=ground(pos.x)+1.56
 audio.music(t,stage)
 }
 cam.rotation.set(pitch,yaw,0,'YXZ')
 const delta=target.clone().sub(pos),dist=delta.length()
 focus=!!actions[step]&&!pause&&dist<(step===0?5.25:4.1)&&cam.getWorldDirection(dir).dot(delta.normalize())>(dist<2.4?.48:.81)
 $('strong').textContent=focus?'[ E ]　'+actions[step]:''
 world.update(t,dt,stage,step,pos,focus,snap,pause?1-(pause-now)/2400:0);snap=false;fx.render()
}
jump(1);cover.hidden=false;hud.hidden=true;pos.set(-7.6,2.56,2.1);yaw=-1.39;pitch=-.14
requestAnimationFrame(frame)



