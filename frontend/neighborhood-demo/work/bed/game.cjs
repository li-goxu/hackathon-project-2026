const fs=require('fs'),read=f=>fs.readFileSync(f,'utf8'),s=read('203.html'),at=s.lastIndexOf('requestAnimationFrame(frame)')
let js=read('scenes.js').replace("['light','near','tidy']","['light','tidy']").split('for(let i=0;i<3;i++){let b=document')[0]+read('game.js').replace('/* SANDBOX */',()=>read('sandbox.js')).replace('PERSON',()=>read('walking.json'))
fs.writeFileSync('../../outputs/home.html',s.slice(0,at)+js+'\n'+s.slice(at))

