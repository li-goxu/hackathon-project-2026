{
scene.background=new T.Color(4,4,4)
const rooms=[scene.children.slice(),[],[]],home=scene.children.slice()
scene.clear()
const enamel=0xe5dcc6,iron=0x353631,green=real('wall',0x718d83,2,1),pine=real('wood',0xa26740),white=new T.MeshBasicMaterial({color:new T.Color(5,5,5)}),B=box,C=cyl
function lamp(x,y,z,power,c=0xffd697){
 let l=new T.PointLight(c,power,9,2);l.userData.roomLightIntensity=power;scene.add(l);l.position.set(x,y,z);l.castShadow=true;l.shadow.mapSize.set(512,512);l.shadow.bias=-.00025;l.shadow.normalBias=.009
}
function addRoomLamp(room,w,x,z,switchZ){
 let metal=new T.MeshStandardMaterial({color:0x9b805b,metalness:.52,roughness:.4})
 let shade=new T.MeshStandardMaterial({color:0xe7dfc9,roughness:.43})
 let bulbMaterial=new T.MeshStandardMaterial({color:0xffe6ad,emissive:0xffc56f,emissiveIntensity:1.5,roughness:.28})
 const fixture=new T.Group();fixture.position.set(x,2.82,z);scene.add(fixture)
 C(metal,0,.04,0,.14,.04,.14,fixture);C(shade,0,-.01,0,.24,.08,.16,fixture);C(bulbMaterial,0,-.085,0,.13,.035,.13,fixture)
 const root=new T.Group()
 if(room===1){root.position.set(0,1.2,1.2325);root.rotation.y=0}
 else{root.position.set(-w/2+.055,1.2,switchZ);root.rotation.y=-Math.PI/2}
 scene.add(root)
 B(0x55473a,0,0,0,.14,.19,.035,.009,root);B(0xe3d6bd,0,0,-.021,.105,.15,.015,.006,root)
 B(0x594f43,0,0,-.031,.05,.087,.008,.003,root)
 const lever=B(0xc49b66,0,-.026,-.04,.043,.058,.016,.006,root)
 roomSwitchSystems[room]={root,lever,bulbMaterial}
}
function shell(w,d,room){
 B(floor,0,-.06,0,w,.12,d,0);B(enamel,0,3,0,w,.12,d,0)
 scene.add(new T.HemisphereLight(0xffefdb,0xb4a48a,.66))
 for(let i of [-1,1]){
 if(w===10&&i===-1){
  for(const [x,span] of [[-1.77,6.46],[3.77,2.46]]){
   B(wall,x,1.5,-1.3,span,3,.1,0);B(green,x,.55,-1.25,span,1.1,.025,0)
  }
  B(wall,2,2.65,-1.3,1.11,.73,.1,0)
  B(wall,2,1.32,-2.78,1.94,2.64,.1)
  B(floor,2,-.06,-2.01,1.94,.12,1.6)
  for(const side of [-1,1])B(wall,2+side*.95,1.32,-2.04,.09,2.64,1.54)
  B(enamel,2,2.58,-2,.047+1.9,.08,1.7)
  continue
 }
 B(wall,0,1.5,i*d/2,w,3,.1,0)
 B(green,0,.55,i*(d/2-.05),w,1.1,.025,0)
 for(let y of [.07,1.1])B(pine,0,y,i*(d/2-.08),w,y<1?.14:.048,.047)
 }
 if(w!==10)B(wall,-w/2,1.5,0,.1,3,d,0)
 B(wall,w/2,.43,0,.1,.86,d,0);B(wall,w/2,2.8,0,.1,.4,d,0)
 const skyPane=obj(new T.PlaneGeometry(d,1.74),windowSkyMaterial,w/2,1.73,0)
 skyPane.rotation.y=PI/2;skyPane.castShadow=false;skyPane.receiveShadow=false
 for(let z=-d/2;z<=d/2+.01;z+=d/4)B(enamel,w/2-.06,1.74,z,.12,1.8,.065)
 for(let y of [.86,2.16,2.6])B(enamel,w/2-.09,y,0,.22,.065,d)
 lamp(w/2-.36,2,0,12,0xfff5e7);addRoomLamp(room,w,w/2-.36,0,room===1?.39:1.65)
}
let door203,door204,wangPivot
function door(x,num,s,z=1.22*s){
 const startIndex=scene.children.length

 B(pine,x,1.12,z,1.08,2.24,.11)
 for(let a of [-1,1]){
 B(wood,x+a*.58,1.16,z,.105,2.32,.18)
 for(let y of [.56,1.63])B(wood,x+a*.237,y,z-.066*s,.419,.87,.035,.014)
 }
 B(wood,x,2.29,z,1.25,.115,.18)
 B(brass,x+.435,1,z-.12*s,.057,.22,.06);B(brass,x+.37,1,z-.166*s,.16,.033,.04)
 let g=canvas(256);g.fillStyle='#342c23';g.fillRect(0,0,256,256);g.fillStyle='#ecd6a3';g.textAlign='center';g.font='bold 113px Georgia';g.fillText(num,128,168)
 let t=new T.CanvasTexture(g.canvas);t.colorSpace=T.SRGBColorSpace
 obj(new T.PlaneGeometry(.27,.21),new T.MeshStandardMaterial({map:t}),x,1.64,z-.09*s).rotation.y=s>0?PI:0
 const panels=scene.children.slice(startIndex)
 // Fixed inside the closed leaf, in front of the wall and skirting.
 const backing=new T.Mesh(new T.PlaneGeometry(1.08,2.24),new T.MeshBasicMaterial({color:0x000000,side:T.DoubleSide,fog:false,toneMapped:false}))
 backing.position.set(x,1.12,z-.045*s)
 backing.name='doorBlackout'+num
 scene.add(backing)
 if(num==='202'){
  wangPivot=new T.Group();wangPivot.position.set(1.46,0,-1.22);scene.add(wangPivot)
  panels.forEach((p,i)=>{if(![1,4,7].includes(i)){p.position.sub(wangPivot.position);wangPivot.add(p)}})
 }
 if(z===1.22&&num==='203')door203=panels
 if(z===-1.22&&num==='204')door204=panels
 B(0x79533b,x,.012,.84*s,.94,.024,.5)
 for(let j=-4;j<=4;j++)B(0x503628,x,.025,(.84+j*.048)*s,.85,.004,.009)
 return panels
}
function plant(x,y,z,k){
 C(0xab593a,x,y+.16*k,z,.19*k,.32*k,.125*k);C(0x40291a,x,y+.324*k,z,.176*k,.01)
 for(let j=0;j<21;j++){
 let a=j*2.4,r=k*(.12+.12*sin(j)),v=new V(r*cos(a),k*(.2+.19*rand()),r*sin(a))
 let o=obj(new T.SphereGeometry(1,12,8),j%3?0x3b632d:0x788642,x+v.x,y+.31*k+v.y,z+v.z)
 o.scale.set(.064*k,v.length(),.017*k);o.quaternion.setFromUnitVectors(new V(0,1,0),v.normalize())
 }
}
shell(10,2.6,1)
for(let i of [-1,1]){
 door(i*2,i<0?'204':'202',-1);door(i*2,i<0?'203':'201',1)
 C(brass,i*2,2.89,0,.23,.09);C(white,i*2,2.83,0,.19,.055);lamp(i*2,2.57,0,5)
 B(iron,0,2.72,i*1.13,10,.035,.035)
}
plant(4.48,0,.83,1.38);plant(-.66,0,-.94,.87)
B(pine,0,1.63,-1.18,1.42,.88,.08);B(0x715538,0,1.63,-1.13,1.32,.78,.035)
for(let i=0;i<6;i++){let x=i%3*.39-.39,y=1.47+.33*Math.floor(i/3)
 B(i%2?enamel:0xd7b988,x,y,-1.1,.26,.29,.006).rotation.z=.11*sin(i)
 for(let j=0;j<6;j++)B(0x978970,x,y+.07-j*.024,-1.095,.17,.006,.002,0)
}
for(let x of [-3.04,-2.61,2.77]){B(0xa37b52,x,.19,-.97,.39,.38,.39);B(0xc29862,x,.19,-.97,.071,.385,.397);B(enamel,x+.07,.24,-.768,.11,.06,.005)}
rooms[1]=scene.children.slice();roomSwitchableLights[1]=scene.children.filter(o=>o instanceof T.PointLight&&o.userData.roomLightIntensity!==undefined);scene.clear()
shell(6,5,2)
for(let z of [-1.99,1.99])B(wall,2.92,1.75,z,.16,1.8,1.04)
for(let j=0;j<8;j++){
 let x=-1.9+j*.565
 B(green,x,.46,-2.1,.56,.88,.64);B(wood,x,.46,-1.77,.548,.79,.044)
 B(pine,x,.45,-1.735,.45,.66,.026);B(brass,x+.18,.73,-1.69,.042,.042,.06)
 if(j<6){B(pine,x,2.09,-2.21,.56,.95,.42);B(wood,x,2.09,-1.97,.55,.91,.054);B(brass,x+.18,1.78,-1.91,.04,.04,.068)}
 for(let a=0;a<3;a++)for(let b=0;b<4;b++)B((a+b+j)%3?0xe5dfca:0xd2d4bc,x+(a-1)*.188,1.04+b*.177,-2.39,.184,.172,.04)
}
B(enamel,.075,.94,-2.08,4.57,.092,.77,.017)
B(0xbac5b7,-2.56,1,-1.98,.73,2,.8,.06)
for(let y of [.74,1.72]){B(0xe2e2cd,-2.56,y,-1.55,.726,y<1?1.37:.56,.095,.04);B(iron,-2.8,y,-1.46,.038,.31,.054)}
for(let i=0;i<4;i++)B(i%2?0xe6c895:0xc3b598,-2.45+.12*sin(i*2),1.05+i*.21,-1.49,.18,.21,.01).rotation.z=.21*sin(i)
B(iron,-1.47,1,-2,.94,.036,.55)
for(let x of [-1.68,-1.24])C(0x66645a,x,1.034,-2,.165,.034)
C(0x9d3927,-1.68,1.18,-2,.164,.25);C(enamel,-1.68,1.317,-2,.175,.034);C(iron,-1.68,1.35,-2,.046,.044)
for(let x of [-1.87,-1.49])B(iron,x,1.23,-2,.125,.04,.06)
B(0x939996,1.24,.994,-2,.83,.02,.49);B(0x505455,1.24,1.007,-2,.72,.009,.4)
line(brass,[new V(1.24,1,-2.28),new V(1.24,1.35,-2.27),new V(1.24,1.34,-2.05),new V(1.24,1.24,-2.03)],.022)
plant(2,1,-2,.53)
for(let i=0;i<6;i++){let x=-.8+i*.21,h=.17+.1*rand();C(i%2?enamel:0x795332,x,1+h/2,-2.22,.083,h);C(wood,x,1+h,-2.22,.085,.04)}
B(0x824936,.45,.008,.38,2.95,.015,2.28)
for(let i of [-1,1])for(let j of [0,.05,.13])B(0xd3af75,.45,.017,.38+i*(1.09-j),2.83,.004,.024)
function legs(x,z,w,d,h){for(let i of [-1,1])for(let j of [-1,1])B(pine,x+i*w,h/2,z+j*d,.062,h,.062)}
legs(.45,.38,.74,.37,.76);const tableTop=B(wood,.45,.78,.38,1.74,.083,.96,.022);ao(.45,.021,.38,2.5,1.9)
const guestChair=new T.Group(),chairTable=new V(.45,0,1.28),chairWall=new V(-.73,0,2.06)
const guestCup=new T.Group()
for(let i of [-1,1]){
 let z=.38+i*.76;const chairStart=scene.children.length
 legs(.45,z,.2,.19,.45);B(pine,.45,.45,z,.49,.061,.46,.02)
 for(let j=-2;j<=2;j++)B(pine,.45+j*.1,.72,z+i*.2,.035,.53,.044)
 B(wood,.45,.97,z+i*.2,.49,.14,.06,.018)
 if(i===1){
  for(const o of scene.children.slice(chairStart)){o.position.sub(new V(.45,0,z));guestChair.add(o)}
  B(0xd4b382,.09,.985,.234,.086,.013,.004,0,guestChair)
  guestChair.position.copy(chairWall);scene.add(guestChair)
  guestCup.position.set(.61,.829,.68);scene.add(guestCup);guestCup.visible=false
  C(enamel,0,.054,0,.058,.108,.046,guestCup);C(0x934721,0,.108,0,.049,.003,.049,guestCup)
  continue
 }
 C(enamel,.45,.83,.38+i*.28,.147,.025);C(enamel,.45,.89,.38+i*.28,.103,.117,.056);C(0xa36131,.45,.948,.38+i*.28,.096,.004)
}
C(0x526363,.93,.885,.38,.191,.129,.107)
for(let i=0;i<6;i++)obj(new T.SphereGeometry(.066,24,16),i%2?0xe29329:0xb34321,.93+.1*cos(i*1.26),.967+(i===5?.09:0),.38+.1*sin(i*1.26))
C(iron,.45,2.56,.38,.009,.79);C(0x315048,.45,2.09,.38,.075,.24,.32);C(white,.45,1.97,.38,.298,.015);lamp(.45,1.85,.38,4)
plant(2.45,0,1.84,1.52)
rooms[2]=scene.children.slice();roomSwitchableLights[2]=scene.children.filter(o=>o instanceof T.PointLight&&o.userData.roomLightIntensity!==undefined)
let room=0
const oldBlock=blocked
blocked=(x,z)=>room===0?oldBlock(x,z):room===1?Math.abs(x)>4.19||Math.abs(z)>.64:Math.abs(x)>2.66||z< -1.26||z>2.18||x>-.65&&x<1.55&&z>-.81&&z<1.57||x>1.93&&z>1.25
function go(i){
 scene.clear();scene.add(...rooms[i]);room=i
 for(let id of ['light','near','tidy'])$('#'+id).hidden=!!i
 $('strong').textContent=['203','2F','204','1F','RF'][i];$('small').textContent=['主角卧室','公共走廊','邻居家 · 餐厨','槐树小院','屋顶晒台'][i]
 if(!i)reset()
 else if(i===1)aim(-4.09,1.56,.39,new V(.46,1.26,-.35),67)
 else aim(-2.44,1.63,2.06,new V(.37,1.12,-.65),66)
 dirty=true
}
for(let i=0;i<3;i++){let b=document.createElement('button');b.textContent=['1 卧室','2 走廊','3 邻居家'][i];b.onclick=()=>go(i);$('#near').before(b)}
$('#reset').onclick=()=>go(room)
addEventListener('keydown',e=>{if('123'.includes(e.key)&&e.key)go(+e.key-1);if(e.code==='KeyR')go(room);if(room&&['KeyE','KeyL'].includes(e.code))e.stopImmediatePropagation()},true)
go(0)
}
