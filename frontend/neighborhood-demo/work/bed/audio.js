let mix,noiseBuffer,voice,voiceEnd=0,queuedLine,fanSpeed=0
const speechEngine=window.speechSynthesis
function audioOn(){
 if(muted||paused||!window.AudioContext)return
 if(!sound){
  sound=new AudioContext()
  mix=sound.createGain()
  mix.gain.value=1.5
  mix.connect(sound.createDynamicsCompressor()).connect(sound.destination)
  noiseBuffer=sound.createBuffer(1,sound.sampleRate,sound.sampleRate)
  const data=noiseBuffer.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  if(stage===0)for(const t of [0,.21,.48])impact(t)
  if(queuedLine&&subtitle.style.opacity==='1')speakLine(...queuedLine)
 }
 if(sound.state==='suspended'||sound.state==='interrupted')sound.resume().catch(()=>{})
}
function envelope(source,d,volume,delay,filter){
 const t=sound.currentTime+delay,g=sound.createGain()
 g.gain.setValueAtTime(.0001,t)
 g.gain.linearRampToValueAtTime(volume,t+Math.min(.012,d*.2))
 g.gain.exponentialRampToValueAtTime(.0001,t+d)
 ;(filter?source.connect(filter):source).connect(g).connect(mix)
 source.start(t);source.stop(t+d+.01)
}
function tone(f,end,d,volume,delay=0,type='sine'){
 if(!sound||muted||paused)return
 const o=sound.createOscillator(),t=sound.currentTime+delay
 o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+d)
 envelope(o,d,volume,delay)
}
function rustle(hz,d,v,delay=0){
 if(!sound||muted||paused)return
 const n=sound.createBufferSource(),filter=sound.createBiquadFilter()
 n.buffer=noiseBuffer;n.loop=true;n.playbackRate.value=.87+Math.random()*.23
 filter.type='bandpass';filter.frequency.value=hz
 envelope(n,d,v,delay,filter)
}
function impact(t=0){
 tone(172,54,.23,.19,t);rustle(630,.21,.34,t)
}
function footstep(g=1){
 const f=(room===1?175:133)+Math.random()*21
 tone(f,58,.18,.135*g);rustle(530,.15,.31*g);rustle(2100,.16,.09*g,.064)
}
function cue(which){
 if(which===0){
  rustle(2300,.14,.26);tone(465,175,.12,.12)
  tone(268,417,.57,.062,.09,'triangle');rustle(640,.57,.18,.12);impact(.71)
 }else if(which===1||which===3){rustle(860,.44,.23,.23);impact(which===1?.36:.72)}
 else if(which===5){rustle(3600,.48,.22,.08);tone(860,210,.085,.09,.08)}
 else if(which===8){for(let i=0;i<4;i++)rustle(1250,.47,.22,.29*i)}
 else if([7,9,12].includes(which)){tone(970,915,.32,.08,.41);tone(1530,1460,.4,.046,.42)}
}
function objectCue(label){
 if(/门铃/.test(label)){
  for(const [f,t] of [[659,0],[523,.35]]){tone(f,f,1.5,.16,t);tone(f*2,f*2,1,.052,t)}
 }else if(/衣柜|冰箱/.test(label)){rustle(410,.56,.25);tone(218,142,.46,.065,0,'triangle');impact(.46)}
 else if(/日历|公告|百叶窗|留言/.test(label))rustle(2100,.42,.19)
 else if(/拿起|浇|装满/.test(label))rustle(1300,.28,.18)
 else if(!/琴/.test(label)){rustle(2100,.08,.21);tone(430,240,.066,.078)}
}
function ambience(water,heat){
 if(room===0&&fanSpeed){rustle(280+fanSpeed*68,.86,.025*fanSpeed);tone(70+fanSpeed*15,72+fanSpeed*15,.76,.014*fanSpeed)}
 if(room===2&&water){rustle(2500,.82,.093);rustle(800,.76,.115)}
 if(room===2&&heat){rustle(1450,.77,.082);tone(300+Math.random()*250,700,.1,.03)}
}
function tune(){
 const notes=[294,370,440,494,440,370,330,0,294,330,370,294,247,220,294,0]
 let i=0
 function play(){
  if(paused||muted||room!==2)return
  const f=notes[i++%notes.length],g=voice?.038:.094
  rustle(2500,.89,.022)
  if(f){tone(f,f,.95,g,0,'triangle');tone(f*2,f*2,.48,g*.24);tone(f/2,f/2,1,g*.52)}
 }
 play();track=setInterval(play,360)
}
function stopLine(){
 queuedLine=null
 const activeVoice=voice;voice=null;if(activeVoice){speechEngine?.cancel();speechEngine?.resume()}
 voiceEnd=0
}
function speakLine(text,elder,wang=false){
 if(muted)return
 if(!sound){queuedLine=[text,elder,wang];return}
 stopLine()
 const fallback=()=>{
  for(let i=0;i<text.length;i++)if(!/[。，？！…]/.test(text[i])){
   const f=(elder?132:234)*(1+(text.charCodeAt(i)%7)*.056)
   tone(f,f*.86,.15,.063,i*.151,'triangle');tone(f*2.1,f*2,.11,.022,i*.151)
  }
 }
 if(!speechEngine||!window.SpeechSynthesisUtterance)return fallback()
 const u=voice=new SpeechSynthesisUtterance(text)
 const voices=speechEngine.getVoices().filter(v=>v.localService&&/^zh[-_]CN/i.test(v.lang))
 if(!voices.length&&speechEngine.getVoices().length){voice=null;return fallback()}
 u.voice=voices.find(v=>elder?/Kangkang|Yunxi|\bMale\b/i.test(v.name):wang?/Huihui|Xiaoxiao/i.test(v.name):/Yaoyao|Yunyang/i.test(v.name))||voices[0]||null
 u.lang='zh-CN';u.rate=(elder?.96:wang?1:1.04)-(/…/.test(text)?.06:0)
 u.pitch=(elder?.93:wang?1:1.06)+(/[？?]$/.test(text)?.03:0)
 voiceEnd=performance.now()+text.length*300+1600
 u.onend=()=>{if(voice===u)voice=null}
 u.onerror=()=>{if(voice===u){voice=null;fallback()}}
 speechEngine.speak(u)
}
