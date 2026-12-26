let ctx:AudioContext,out:GainNode,noise:AudioBuffer,muted=false
export function start(){
 if(ctx){void ctx.resume();return}
 ctx=new AudioContext();out=ctx.createGain();out.connect(ctx.destination)
 noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
 const data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 hiss(450,0,.064)
}
export function mute(){start();muted=!muted;out.gain.value=muted?0:1;return muted}
export function hiss(freq:number,d=.16,v=.14){
 if(!ctx)return
 const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain()
 n.buffer=noise;n.loop=!d;f.frequency.value=freq;n.connect(f).connect(g).connect(out);g.gain.value=v
 if(d)g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+d)
 n.start(0,Math.random())
 if(d)n.stop(ctx.currentTime+d)
}
export function note(hz:number,end=hz,d=.18,v=.06,delay=0){
 if(!ctx)return
 const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+delay
 o.type='triangle';o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+d)
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.014);g.gain.exponentialRampToValueAtTime(.0001,t+d)
 o.connect(g).connect(out);o.start(t);o.stop(t+d)
}
export function pull(){note(360,980,.23);note(1500,980,.17,.05,.16);hiss(1500)}
let next=0,i=0
export function music(t:number,stage:number){
 if(t<next)return
 if(stage<3){note(1850,2700,.27,.018);note(2300,1700,.22,.017,.23);next=t+5+Math.random()*7}
 else{const f=[294,440,494,587,440,370,330,247][i++%8];note(f,f,2.6,.052);note(f*2,f*2,1,.012);next=t+(i%4?1.1:2.7)}
}
