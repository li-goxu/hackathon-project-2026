function makeWardrobe(){
 // Remove the original solid cabinet and its decorative doors.
 rooms[0]=rooms[0].filter(o=>{
  const {x,y,z}=o.position
  return !(o.isMesh&&((x===-2.54&&y===1.05&&z===2.36)||((x===-2.135||x===-2.099)&&z>2&&z<2.7)))
 })
 const root=new T.Group();root.position.set(-2.54,0,2.36);rooms[0].push(root)
 const inner=real('wood',0xab7956,.58,1),rail=mat(0x877458)
 for(const side of [-1,1])B(wood,0,1.05,.531*side,.78,2.1,.038,.008,root)
 B(inner,-.369,1.05,0,.035,2.075,1.04,.003,root)
 for(const y of [.042,.58,1.86,2.07])B(wood,0,y,0,.768,y===.042?.084:.045,1.064,.006,root)
 C(rail,-.01,1.757,0,.014,1.035,.014,root).rotation.x=PI/2
 const clothes=['#355865','#d7c49e','#824336','#485847','#a6b5b4','#364358','#c29559'].map(c=>cloth(c))
 for(let i=0;i<7;i++){
  const hanger=new T.Group();root.add(hanger)
  hanger.position.set(-.014,1.757,-.409+i*.137);hanger.rotation.y=-.135-.05*sin(i)
  line(brass,[new V(-.028,-.012,0),new V(-.023,.018,0),new V(.009,.026,0),new V(.028,.005,0),new V(0,-.039,0),new V(0,-.087,0)],.004,hanger)
  line(inner,[new V(-.25,-.177,0),new V(0,-.08,0),new V(.25,-.177,0)],.013,hanger)
  const length=.82+.066*sin(i*3.72),fabricMat=clothes[i]
  const sections=[[.068,.055,.046],[.1,.112,.05],[.164,.222,.055],[.23,.206,.053],[.39,.189,.042],[length-.065,.203,.05],[length,.207,.05]]
  const points=[],faces=[],uv=[]
  for(let j=0;j<sections.length;j++)for(let k=0;k<=36;k++){
   const [d,w,r]=sections[j],u=k/36,a=u*PI*2,fold=sin(6*a+i)*.007+cos(9*a+j*.26)*.004
   points.push(w*cos(a),-d-.009*sin(a*4+i)*j/6,(r+fold)*sin(a))
   uv.push(u,d)
   let n=j*37+k
   if(j&&k)faces.push(n-38,n-37,n,n-38,n,n-1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(faces);g.computeVertexNormals()
  obj(g,fabricMat,0,0,0,hanger)
  C(fabricMat,0,-.078,0,.062,.038,.073,hanger).scale.z=.73
  for(let sign of [-1,1]){
   const len=i%3===1?.24:length-.26
   const sleeve=C(fabricMat,sign*.226,-.162-len/2,0,.068,len,.044,hanger)
   sleeve.scale.z=.72;sleeve.rotation.z=sign*.088
   const shoulder=obj(new T.SphereGeometry(1,20,12),fabricMat,sign*.203,-.17,0,hanger);shoulder.scale.set(.073,.042,.047)
   if(i%2===0)for(let j=0;j<2;j++)C(clothes[(i+1)%7],sign*(.226+.038*len),-.125-len+j*.017,0,.049,.009,.049,hanger).scale.z=.766
   C(fabricMat,sign*(.226+.044*len),-.162-len,0,.046,.043,.043,hanger).scale.z=.76
  }
 }
 for(let j=0;j<2;j++)for(let k=0;k<4-j;k++){
  let y=.139+k*.103,z=(j-.5)*.475,m=clothes[(k+3*j+2)%7]
  B(m,.017+.021*sin(k*7+j),y,z,.596,.104,.431,.042,root)
  B(m,.306,y+.012,z,.028,.05,.383,.014,root)
 }
 for(let i of [-1,1]){B(0x987654,-.03,1.968,.246*i,.565,.162,.426,.009,root);B(enamel,.258,1.968,.246*i,.01,.062,.162,.002,root)}
 const hinges=[],handles=[]
 for(const s of [-1,1]){
  let h=new T.Group();h.position.set(.393,0,.525*s);root.add(h);hinges.push(h)
  B(oak,.012,1.05,-.259*s,.038,2.048,.512,.007,h)
  for(const y of [.46,1.44])B(wood,.035,y,-.259*s,.017,y<1?.667:1.062,.421,.006,h)
  handles.push(B(brass,.074,1.04,-.462*s,.052,.19,.029,.011,h))
 }
 const lamp=new T.PointLight(0xffdda4,0,1.32);lamp.position.set(.61,1.55,0);root.add(lamp)
 const state={open:false,f:0,root,handles}
 state.step=dt=>{
  const target=state.open?1:0
  if(state.f===target)return
  state.f+=Math.sign(target-state.f)*Math.min(dt*1.85,Math.abs(target-state.f))
  const a=smooth(state.f)
  hinges[0].rotation.y=2.88*a;hinges[1].rotation.y=-1.63*a
  lamp.intensity=.49*a;dirty=true
  if(state.f===target)renderer.shadowMap.needsUpdate=true
 }
 return state
}
const wardrobe=makeWardrobe()
const passages=[]
function addPassage(index,to,label,parts,center){
 const node=new T.Group(),pivot=new T.Group()
 node.add(pivot);pivot.position.set(center.x-.52,0,center.z)
 const s=Math.sign(center.z)
 const moving=[]
 for(const o of parts){
  const dx=Math.abs(o.position.x-center.x)
  const frame=dx>.54||o.position.y>2.245
  if(frame)node.add(o)
  else{pivot.add(o);o.position.sub(pivot.position);moving.push(o)}
 }
 rooms[index]=rooms[index].filter(o=>!parts.includes(o))
 rooms[index].push(node)
 const dark=new T.MeshBasicMaterial({color:0x161009})
 B(dark,center.x,1.114,center.z+.065*s,1.08,2.228,.015,0,node)
 passages.push({index,to,label,node,pivot,center,s,moving})
}
addPassage(1,0,'进入 203 室',door203,new V(-2,1.34,1.22))
addPassage(1,2,'进入陈伯家',door204,new V(-2,1.34,-1.22))
rooms[0]=rooms[0].filter(o=>!doors.includes(o))
for(const [index,x,z,num] of [[0,.15,2.847,'203'],[2,-1.49,2.287,'204']]){
 scene.clear()
 const parts=door(x,num,1,z)
 rooms[index].push(...scene.children.slice(parts.length))
 addPassage(index,1,'开门去走廊',parts,new V(x,1.35,z))
 scene.clear()
}
function nextPassage(){
 if(room>=3)return landings[room]
 if(stage===10)return null
 const wanted=tasks[stage][2]
 if(room===wanted&&![0,2,11].includes(stage))return null
 const to=room!==1?1:stage===2?2:stage===11?0:wanted
 return passages.find(p=>p.index===room&&p.to===to)
}
function travelDoor(p){
 const before=room
 let begin=performance.now()
 doorWalk=before===1&&p.to===2&&carryingBox()&&!metInside
 const waitUntil=begin+1800
 if(before===2)doorOpen=0
 busy=true;keys.clear();drag=false;focusMove=null;cancelDialogue()
 deselect();ret.hidden=true;let sounded=false
 const transition=t=>{
  if(doorWalk&&Math.hypot(npc.position.x+1.78,npc.position.z+.66)>.31&&t<waitUntil){
   begin=t;dirty=true;requestAnimationFrame(transition);return
  }
  if(!sounded){cue(0);sounded=true}
  const u=Math.min(1,(t-begin)/730)
  p.pivot.rotation.y=p.s*1.29*smooth(u)
  view.style.opacity=String(1-smooth((u-.39)/.61));dirty=true
  if(u<1){requestAnimationFrame(transition);return}
  p.pivot.rotation.y=0
  if(stage===0&&before===0)stage=1
  else if(stage===2&&p.to===2)stage=3
  else if(stage===11&&p.to===0)stage=12
  go(p.to)
  if(doorWalk){
   metInside=entering=true;doorWalk=false;doorOpen=1
   npc.position.set(-1.43,.005,2.24);npc.rotation.y=PI
   passages.find(q=>q.index===2).pivot.rotation.y=1.43
  }
  if(room===1){
   const side=before===0?1:-1
   aim(visit==="knock"?-2.04:-2,1.57,visit==="knock"?-.36:side*.56,new V(stage===1?-1.24:-2,stage===1?.53:1.35,-side*1.18),65)
  }else if(room===0)aim(.03,1.6,2.47,new V(-1.92,1,-.4),64)
  else if(entering)aim(-.98,1.58,1.17,new V(.05,1,.04),65)
  else aim(-1.48,1.62,1.91,new V(.05,1,.04),65)
  stepPos.copy(cam.position)
  if(room===1&&visit==="knock")aim(-2.04,1.57,-.36,npc.position.clone().add(new V(0,1.34,0)),65)
  if(stage===2||stage===3)carry(t)
  if(stage===11||stage===12)placeMeal(t)
  busy=false;focusTask(true);doorArrived();view.style.opacity='1';dirty=true
 }
 requestAnimationFrame(transition)
}
