import {grain,surface} from './textures'
import {pull,hiss} from './audio'
const marks=[
 ['小岚，六岁。今天自己穿好了鞋。','李婆婆　那天你鞋带系歪了，还不肯让我碰。'],
 ['十岁，说以后不要再量了。','小岚　那时候觉得自己是大孩子了，嫌站门边丢人。'],
 ['十八岁，出门上大学。穿了厚底鞋，还说自己长高了。','小岚　我那天明明说没穿厚底鞋。','李婆婆　我看见鞋底了，没拆穿你。']]
export function bench(done:()=>void){
 const el=document.querySelector<HTMLElement>('#work')!,canvas=el.querySelector('canvas')!,c=canvas.getContext('2d')!,buttons=el.querySelectorAll('button'),hint=el.querySelector('small')!,line=el.querySelector('output')!
 const wood=surface(420,800),dust=surface(420,800),nails=[[41,51],[378,51],[41,746],[378,746]]
 let read:boolean[],times:number[],tool=0,queue:string[]=[],until=0,last=0,drag=false,asked=false,raf=0
 grain(wood,'#b68152',true)
 for(let i=0;i<18;i++){
 wood.strokeStyle='#421f0e44';wood.lineWidth=Math.random()*3;wood.beginPath();wood.ellipse(65,418,3+i,6+3*i,.08,0,7);wood.stroke()
 }
 const shade=wood.createLinearGradient(0,0,420,0)
 ;['#180700bc','#ffffff10','#26090012','#1a0c04ca'].forEach((k,i)=>shade.addColorStop([0,.07,.91,1][i],k))
 wood.fillStyle=shade;wood.fillRect(0,0,420,800)
 marks.forEach(([m],i)=>{
 const y=610-i*210;wood.save();wood.translate(0,y);wood.rotate(-.024)
 wood.fillStyle='#382216';wood.fillRect(16,0,103,3);wood.font='bold 23px KaiTi, serif'
 wood.fillText(m.slice(0,i===0?6:i===1?12:10),87,-14);wood.fillText(m.slice(i===0?6:i===1?12:10),88,24);wood.restore()
 })
 function draw(now:number){
 c.drawImage(wood.canvas,0,0);c.drawImage(dust.canvas,0,0)
 nails.forEach(([x,y],i)=>{
 const u=times[i]?(now-times[i])/450:0
 c.save();c.translate(x,y);c.fillStyle='#38231b';c.beginPath();c.arc(0,0,8,0,7);c.fill()
 if(u<1){
 c.rotate(u*6);c.translate(0,-u*28);c.globalAlpha=1-u
 const g=c.createRadialGradient(-7,-8,2,0,0,22);g.addColorStop(0,'#dcb88f');g.addColorStop(.6,'#8c4b2d');g.addColorStop(1,'#341c13')
 c.fillStyle=g;c.shadowBlur=9;c.shadowColor='#160b00';c.beginPath();c.arc(0,0,21,0,7);c.fill();c.fillStyle='#452518';c.fillRect(-14,-2,28,5)
 if(tool===1){c.strokeStyle='#ffdf9e';c.beginPath();c.arc(0,0,29,0,7);c.stroke()}
 }c.restore()})
 if(asked){c.setLineDash([10,8]);c.strokeStyle='#ffe496';c.lineWidth=4;c.strokeRect(10,96,399,603)}
 if(now>=until&&queue.length){line.textContent=queue.shift()!;until=now+2600}
 const n=read.filter(Boolean).length,k=times.filter(Boolean).length
 buttons[1].disabled=n<3;buttons[2].disabled=k<4||queue.length>0||now<until
 buttons[2].textContent=k<4?'按标准锯开':asked?'小心拆下整条刻痕木条':'问老人：“哪一段一定要带走？”'
 hint.textContent=asked?'沿虚线保留全部三道刻痕':n<3?'按住拖动，擦去积灰　'+n+' / 3':k<4?'切换起钉器，点击四角铁钉　'+k+' / 4':'三道刻痕都在这一侧'
 raf=requestAnimationFrame(draw)
 }
 function choose(i:number){tool=i;buttons.forEach((b,j)=>b.classList.toggle('on',i===j))}
 buttons[0].onclick=()=>choose(0);buttons[1].onclick=()=>choose(1)
 buttons[2].onclick=()=>{
 if(!asked){asked=true;choose(2);line.textContent='李婆婆　这边，三道都在。';return}
 pull();close();done()}
 function act(e:PointerEvent){
 const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)*420/rect.width,y=(e.clientY-rect.top)*800/rect.height,now=performance.now()
 if(tool===1){nails.forEach(([a,b],i)=>{if(!times[i]&&Math.hypot(x-a,y-b)<42){times[i]=now;pull()}});return}
 if(tool)return
 if(now-last>95){hiss(3800,.14,.055);last=now}
 dust.globalCompositeOperation='destination-out';dust.fillStyle='#000';dust.beginPath();dust.arc(x,y,57,0,7);dust.fill()
 read.forEach((v,i)=>{
 const h=610-i*210;if(v||Math.abs(h-y)>95)return
 const data=dust.getImageData(66,h-40,300,80).data
 let n=0;for(let j=3;j<data.length;j+=32)if(!data[j])n++
 if(n>1540){read[i]=true;dust.clearRect(8,h-54,398,104);queue.push(...marks[i])}
 })
 }
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=true;act(e)}
 canvas.onpointermove=e=>{if(drag&&!tool)act(e)}
 canvas.onlostpointercapture=()=>drag=false
 function close(){cancelAnimationFrame(raf);el.hidden=true;drag=false}
 return {close,open(){
 close();el.hidden=false;read=[false,false,false];times=[0,0,0,0];queue=[];until=0;asked=false;choose(0);line.textContent=''
 dust.globalCompositeOperation='source-over';grain(dust,'#998b75')
 for(let i=0;i<900;i++){dust.fillStyle='#eee1c308';dust.beginPath();dust.arc(Math.random()*420,Math.random()*800,Math.random()*36,0,7);dust.fill()}
 draw(performance.now())
 }}
}


