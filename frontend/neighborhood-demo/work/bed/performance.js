renderer.shadowMap.autoUpdate=false
renderer.shadowMap.needsUpdate=true
// Use a moving contact shadow for Chen. Keep carried meshes out of static shadows.
for(const root of [hands,parcel,tray])root.traverse(o=>{o.castShadow=false})
const profiles=[
 {name:'流畅',pixels:720000,sun:1024,point:384},
 {name:'均衡',pixels:1152000,sun:1536,point:512},
 {name:'清晰',pixels:2100000,sun:2048,point:768}
]
let quality=1
try{const value=localStorage.getItem('neighborhood.quality');if(['0','1','2'].includes(value))quality=Number(value)}catch{}
const settings=document.createElement('div')
settings.id='graphics'
settings.innerHTML='画质 <span></span>'
panel.insertBefore(settings,$('#resume'))
style.textContent+='#graphics{display:flex;align-items:center;justify-content:space-between}#graphics button{padding:4px 10px;margin:0 0 0 5px;font-size:14px}#graphics button[aria-pressed=true]{background:#ffda85;color:#191916}'
onresize=()=>{
 const px=profiles[quality].pixels
 const ratio=Math.min(devicePixelRatio,1.5,Math.sqrt(px/Math.max(1,innerWidth*innerHeight)))
 renderer.setDrawingBufferSize(innerWidth,innerHeight,ratio)
 view.style.width=innerWidth+'px';view.style.height=innerHeight+'px'
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();dirty=true
}
function setProfile(n){
 quality=n
 try{localStorage.setItem('neighborhood.quality',String(n))}catch{}
 const setting=profiles[n]
 for(const list of rooms)for(const light of list){
 if(!light.castShadow||!light.shadow)continue
 const size=light.isDirectionalLight?setting.sun:setting.point
 if(light.shadow.mapSize.x===size)continue
 if(light.shadow.map){light.shadow.map.dispose();light.shadow.map=null}
 light.shadow.mapSize.set(size,size)
 }
 renderer.shadowMap.needsUpdate=true
 settings.querySelectorAll('button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===n)))
 onresize()
}
profiles.forEach((option,i)=>{
 const button=document.createElement('button');button.textContent=option.name
 button.onclick=()=>setProfile(i);settings.querySelector('span').append(button)
})
setProfile(quality)
