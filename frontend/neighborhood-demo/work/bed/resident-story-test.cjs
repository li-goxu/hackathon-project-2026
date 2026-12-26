const assert=require('node:assert/strict'),fs=require('fs')
const makeResident=new Function(fs.readFileSync('resident.js','utf8')+';return makeResident')()
for(const hz of [20,30,60,120]){
 const actor={position:{x:-.47,z:-.63},rotation:{y:-.22},scale:{},children:[{morphTargetInfluences:[0,0,0,0,0,0]}]}
 const update=makeResident(actor),p=actor.position
 function walk(goal,player,seconds){
  for(let i=0;i<hz*seconds;i++){
   const before={...p}
   update(1/hz,player,false,false,false,false,goal)
   assert(Math.hypot(p.x-before.x,p.z-before.z)<1.1/hz)
   assert(actor.children[0].morphTargetInfluences.every(Number.isFinite))
  }
  assert(Math.hypot(goal.x-p.x,goal.z-p.z)<.08)
 }
 walk({id:'hall',direct:true,speed:1.04,clearance:.54,x:-1.78,z:-.66},{x:-2,z:.56},3)
 p.x=-1.43;p.z=2.24;actor.rotation.y=Math.PI
 const player={x:-.98,z:1.17}
 walk({id:'entry',x:-1.69,z:1.29,direct:true,speed:.85,clearance:.48},player,2)
 const radio={id:'radio',x:-1.73,z:-.27,speed:.82,clearance:.5}
 walk(radio,player,5)
 const still={...p}
 for(let i=0;i<hz;i++)update(1/hz,player,false,false,false,true,radio)
 assert.equal(p.x,still.x);assert.equal(p.z,still.z)
 console.log(hz,'Hz: OK')
}
