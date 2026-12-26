const dropButton=document.createElement('button')
dropButton.textContent='X　放下纸箱'
dropButton.style.cssText='border:1px solid #ffd788;border-radius:7px;background:#251e17df;color:#ffdf9d;padding:9px 14px;pointer-events:auto'
hold.before(dropButton)
dropButton.hidden=true
dropButton.onclick=dropParcel
function carryingBox(){return stage===2||stage===3}
function dropParcel(){
 if(paused||busy||!carryingBox())return
 audioOn()
 // Search the floor in expanding arcs. Keep the parcel upright even when looking down.
 let dest
 search:for(const radius of [.92,.72,1.12,.52])for(let i=0;i<=24;i++){
  const angle=yaw+Math.ceil(i/2)*(i%2?1:-1)*PI/12
  const x=cam.position.x-radius*sin(angle),z=cam.position.z-radius*cos(angle)
  if(blocked(x,z)||room===0&&(Math.hypot(x-1.23,z-.62)<.53||z>2.14&&x<-.15))continue
  if(room===1&&npc.visible&&Math.hypot(x-npc.position.x,z-npc.position.z)<.6)continue
  dest=new V(x,.005,z);break search
 }
 dest??=new V(cam.position.x,.005,cam.position.z)
 const from=parcel.position.clone(),rot=parcel.quaternion.clone(),start=performance.now()
 busy=true;keys.clear();drag=false;focusMove=null;deselect();dropButton.hidden=true
 function lower(now){
  const k=smooth((now-start)/390)
  parcel.position.lerpVectors(from,dest,k)
  parcel.quaternion.copy(rot).slerp(new T.Quaternion(),k)
  grip(parcel,.303,.173);dirty=true
  if(k<1)return requestAnimationFrame(lower)
  hands.visible=false;parcel.userData.foreground=false
  rooms[room].push(parcel)
  tasks[1][2]=room;tasks[1][4]=[dest.x,.21,dest.z]
  tasks[1][1]=hints[1]='重新抱起纸箱'
  spoken.add(1);stage=1;busy=false;impact();focusTask(true);remindParcel()
 }
 requestAnimationFrame(lower)
}
