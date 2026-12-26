import * as T from 'three'
export function surface(w=512,h=w){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')!
}
export function grain(c:CanvasRenderingContext2D,base:string,wood=false){
 const {width:w,height:h}=c.canvas,r=Math.random
 c.fillStyle=base;c.fillRect(0,0,w,h)
 for(let i=0;i<28000;i++){
 const x=r()*w,y=r()*h
 c.fillStyle=r()<.5?'#30180019':'#fff7da22'
 c.fillRect(x,y,r()*3,r()*3)
 if(wood&&i<1800){
 c.strokeStyle=c.fillStyle;c.lineWidth=r()*2;c.beginPath()
 for(let j=0;j<240;j+=5)c.lineTo(x+3*Math.sin((y+j)/53+x*.03)+r(),y+j)
 c.stroke()
 }
 }
}
export function texture(kind:string){
 const c=surface(),r=Math.random
 grain(c,({wall:'#dcc69e',white:'#fff1e5',tile:'#495561',stone:'#8e9187',grass:'#889354',wood:'#965f39',oak:'#c88e59',cup:'#bb4326',floor:'#906c50'} as Record<string,string>)[kind],['oak','wood','floor'].includes(kind))
 if(kind==='cup'){c.fillStyle='#fff2bc';c.font='bold 110px serif';c.fillText('家常面',80,300)}
 if(kind==='grass')for(let i=0;i<2700;i++){c.fillStyle=i%31?'#455a2955':'#ffecac';c.fillRect(r()*512,r()*512,3,7)}
 if(['stone','tile','floor'].includes(kind)){
 const tile=kind==='tile',floor=kind==='floor',w=tile?32:128,h=floor?512:64
 for(let y=0;y<512;y+=h)for(let x=floor||tile?0:-(y/64%2)*64;x<512;x+=w){
 c.fillStyle='rgba(18,24,25,'+r()*.23+')';c.fillRect(x,y,w,h)
 c.strokeStyle='#211e1966';c.lineWidth=3;c.strokeRect(x,y,w,h)
 c.fillStyle='#fff7db42';c.fillRect(x+3,y+3,tile?7:w-6,tile?h-4:2)
 }}
 const map=new T.CanvasTexture(c.canvas);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;return map
}
