/* Resident locomotion. All distances in metres, time in seconds. */
function makeResident(actor){
 const p=actor.position,pi=Math.PI
 let pace=0,angleRate=0,contact=false,sway=0,talkWeight=0,idleTime=0,stepPhase=0
 let next=0,rest=0,clock=0,route=[],replan=0,mode=false
 const points=[[-1.22,-.99],[.88,-.99],[1.96,-.99],[2.02,.64],[1.62,1.83],[-1.25,1.83],[-1.28,.31]]
 // Ring paths leave clearance for the chairs and the stove.
 const stops=[1.9,2.1,0,1.5,0,1.6,2.2]
 const smooth01=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
 const blend=(a,b,k)=>a+(b-a)*(1-Math.exp(-k*dt))
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
 let dt=0
 const walkable=(x,z)=>x>=-1.98&&x<=2.34&&z>=-1.24&&z<=2.05&&
 !(x>-.78&&x<1.65&&z>-.84&&z<1.63)&&!(x>1.83&&z>1.3)
 function clear(a,b){
   const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.055)
   for(let i=1;i<=n;i++)if(!walkable(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n))return false
   return true
 }
 // Small visibility graph. Only recompute when the player moves or a path changes.
 function plan(destination){
   const nodes=[[p.x,p.z],...points,destination],cost=nodes.map(()=>Infinity),from=[],used=new Set()
   cost[0]=0
   for(let k=0;k<nodes.length;k++){
    let i=-1
    for(let j=0;j<nodes.length;j++)if(!used.has(j)&&cost[j]<(i<0?Infinity:cost[i]))i=j
    if(i<0)break
    used.add(i)
    nodes.forEach((b,j)=>{
     if(used.has(j)||!clear(nodes[i],b))return
     const d=cost[i]+Math.hypot(nodes[i][0]-b[0],nodes[i][1]-b[1])
     if(d<cost[j]){from[j]=i;cost[j]=d}
    })
   }
   let i=nodes.length-1
   if(!Number.isFinite(cost[i])){
    let best=Infinity
    for(let j=1;j<nodes.length-1;j++){
     const d=Math.hypot(nodes[j][0]-destination[0],nodes[j][1]-destination[1])
     if(Number.isFinite(cost[j])&&d<best){best=d;i=j}
    }
   }
   route=[]
   while(i>0&&from[i]!=null){route.unshift(nodes[i]);i=from[i]}
 }
 function update(seconds,player,returning,welcoming,acting,speaking=false,goal=null){
   dt=seconds;clock+=dt
   let dx=player.x-p.x,dz=player.z-p.z,dist=Math.hypot(dx,dz)
   contact=speaking||(returning||welcoming)&&dist<(returning?1.74:1.24)+(contact?.25:0)
   const state=goal?.id??returning
   if(state!==mode){mode=state;replan=0;rest=0;route=[]}
   if(!acting&&!contact&&clock>=rest){
    if(goal){
     if(goal.direct)route=[[goal.x,goal.z]]
     else if(clock>=replan){plan([goal.x,goal.z]);replan=clock+.55}
    }
    if(returning&&clock>=replan){plan([player.x,player.z]);replan=clock+.48}
    if(!goal&&!returning&&!route.length)plan(points[next])
    while(route.length&&Math.hypot(route[0][0]-p.x,route[0][1]-p.z)<.045)route.shift()
    if(!goal&&!returning&&!route.length){rest=clock+stops[next];next=(next+1)%points.length}
   }
   const moving=!acting&&!contact&&clock>=rest&&route.length
   const tx=moving?route[0][0]-p.x:0,tz=moving?route[0][1]-p.z:0,d=Math.hypot(tx,tz)
   let heading=actor.rotation.y
   if(contact||acting&&returning)heading=Math.atan2(dx,dz)
   else if(moving)heading=Math.atan2(tx,tz)
   else if(goal)heading=goal.face??Math.atan2(dx,dz)
   else if(!acting&&rest-clock>.25)heading=p.z<-.75?pi:p.x<-.9?-pi/2:pi/2
   const diff=wrap(heading-actor.rotation.y)
   const limit=speaking?3.05:2.45
   angleRate=blend(angleRate,Math.max(-limit,Math.min(limit,diff*(speaking?6:5))),speaking?11:13)
   actor.rotation.y=wrap(actor.rotation.y+Math.sign(diff)*Math.min(Math.abs(diff),Math.max(0,Math.sign(diff)*angleRate)*dt))
   const approach=returning?Math.max(0,dist-1.58):d
   let desired=moving?Math.min(goal?.speed??(returning?.86:.69),Math.sqrt(2.6*Math.min(d,approach)))*smooth01(1-Math.abs(diff)/1.15):0
   pace=speaking?0:blend(pace,desired,desired>pace?5.8:9)
   let travel=0
   if(moving&&d>.001){
    const step=Math.min(pace*dt,d),x=p.x+tx/d*step,z=p.z+tz/d*step
    const gap=Math.hypot(x-player.x,z-player.z)
    if((gap>(goal?.clearance??.69)||gap>dist)&&(goal?.direct||walkable(x,z))){p.x=x;p.z=z;travel=step}
    else if(!goal&&!returning){rest=clock+1.3;next=(next+1)%points.length;route=[]}
   }
   // Pose extremes span 40.5 cm. Advance the feet by actual travel, never by frame count.
   stepPhase=(stepPhase+travel*pi/.405)%(2*pi)
   const turning=smooth01(Math.abs(angleRate)/2.45)
   sway=blend(sway,travel>0?Math.min(1,pace/.42):0,travel>0?9:10)
   idleTime+=dt*(1.8+.15*Math.sin(clock))
   talkWeight=blend(talkWeight,contact?1:0,6)
   const stride=Math.cos(stepPhase),pass=Math.sin(stepPhase),lift=pass*pass
   const right=sway*Math.max(stride,0),left=sway*Math.max(-stride,0)
   const crossing=sway*(1-Math.abs(stride))
   const pivot=(1-sway)*turning*(speaking?.13:.29)*Math.sin(10*clock)
   const roll=.012*sway*pass+.0028*Math.sin(idleTime*.58)
   actor.rotation.z=roll
   actor.position.y=.0052+.012*(right+left)+.0025*sway*lift+.16*Math.abs(roll)
   actor.scale.y=1+.0017*Math.sin(idleTime)*(1-.75*sway)
   const nod=talkWeight*(.065+.09*Math.pow(Math.max(0,Math.sin(2.15*clock+.4*Math.sin(clock))),3))
   for(const m of actor.children){
    const w=m.morphTargetInfluences
    if(!w)continue
    w[0]=blend(w[0],nod,8)
    w[0]=Math.min(w[0],1-sway-Math.abs(pivot));w[5]=Math.max(0,1-sway-w[0]-Math.abs(pivot))
    w[1]=right;w[2]=left
    w[3]=(pass<0?crossing:0)+Math.max(0,-pivot)
    w[4]=(pass>0?crossing:0)+Math.max(0,pivot)
   }
 }
 return update
}
