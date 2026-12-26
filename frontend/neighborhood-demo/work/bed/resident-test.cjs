const fs=require('fs'),assert=require('node:assert/strict')
const create=new Function(fs.readFileSync('resident.js','utf8')+';return makeResident')()
for(const hz of [20,30,60,120]){
 const a={position:{x:-.94,z:-.56},rotation:{y:-.22},scale:{},children:[{morphTargetInfluences:[0,0,0,0,0,0]}]}
 const update=create(a),p=a.position
 let travel=0,peak=0
 for(let j=0;j<hz*65;j++){
 const prev={...p},returning=j>=hz*52
 update(1/hz,returning?{x:-1.66,z:.38}:{x:-2.44,z:2.06},returning,false,false)
 const step=Math.hypot(p.x-prev.x,p.z-prev.z);peak=Math.max(peak,step*hz);travel+=step
 assert(!(p.x>-.78&&p.x<1.65&&p.z>-.84&&p.z<1.63),'blocked')
 assert(a.children[0].morphTargetInfluences.every(Number.isFinite))
 }
 console.log({hz,travel,peak,end:Math.hypot(p.x+1.66,p.z-.38)})
 assert(peak<=.87&&travel>14&&Math.hypot(p.x+1.66,p.z-.38)<2)
}
