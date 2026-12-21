'use strict';
const $=id=>document.getElementById(id), T=THREE, pi=Math.PI, tau=pi*2, {sin,cos,abs,min,max,round,sqrt,atan2}=Math;
const hypot=(x,z)=>sqrt(x*x+z*z)
const clamp=(v,a,b)=>max(a,min(b,v)), rand=(a,b)=>a+Math.random()*(b-a), dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const scene=new T.Scene(),cam=new T.OrthographicCamera(-10,10,10,-10,.1,150);
let renderer;
try{renderer=new T.WebGLRenderer({canvas:$('view'),antialias:true,alpha:false})}catch(e){$('modal').hidden=false;document.querySelector('article').textContent='请用开启 WebGL 的 Safari 或 Chrome 打开这个页面。';throw e}
const ctx=$('fx').getContext('2d'), tilt=.808, rise=sqrt(1-tilt*tilt)
let W,H,pixel,span,zoom=1,cx=0,cz=0;
// Scale the 3D buffer independently of the text and touch coordinates.
const touch=matchMedia('(pointer:coarse)').matches
const maxQuality=touch?1.5:1.75
let quality=touch?1.25:1.5,sampleTime=0,slowFrames=0,samples=0,stable=0,dirty=true
function resizeWorld(){
 renderer.setPixelRatio(min(quality,devicePixelRatio||1,sqrt(1500000/W/H)))
 renderer.setSize(W,H,false)
 dirty=true
}
function size(){
 W=innerWidth;H=innerHeight;let d=min(touch?1.5:2,devicePixelRatio||1,Math.sqrt(2350000/W/H));
 resizeWorld()
 $('fx').width=round(W*d);$('fx').height=round(H*d);ctx.setTransform(d,0,0,d,0,0);
}
size();addEventListener('resize',size);
function project(x,z,h=0){return [W/2+(x-cx)*pixel,H/2+((z-cz)*tilt-h*rise)*pixel]}
scene.background=new T.Color(0x65b6c3)
const skyLight=new T.HemisphereLight(0xfff8e6,0xb5c6ed,1.93),sun=new T.DirectionalLight(0xfff3d9,2.06);
sun.position.set(-8,15,6);scene.add(sun,skyLight)
function cube(){
 let g=new T.BoxGeometry(1,1,1,3,3,3),p=g.attributes.position,n=g.attributes.normal,a=new T.Vector3(),b=new T.Vector3();
 for(let i=0;i<p.count;i++){
 a.fromBufferAttribute(p,i);for(let c of ['x','y','z'])if(abs(a[c])<.4)a[c]=Math.sign(a[c])*.33
 b.copy(a).clampScalar(-.33,.33);a.sub(b).normalize();n.setXYZ(i,a.x,a.y,a.z);a.multiplyScalar(.17).add(b);p.setXYZ(i,a.x,a.y,a.z)
 }return g
}
const box=cube(),tile=new T.BoxGeometry(),rock=new T.DodecahedronGeometry(.5),cone=new T.ConeGeometry(.5,1,7),disc=new T.CircleGeometry(.5,10).rotateX(-pi/2),ring=new T.RingGeometry(.92,1,48).rotateX(-pi/2)
const lit=new T.MeshLambertMaterial(),flat=new T.MeshBasicMaterial(),shadow=new T.MeshBasicMaterial({color:0x122f41,transparent:true,opacity:.22,depthWrite:false})
const dummy=new T.Object3D(),palette=new Map()
function batch(g,mat,capacity){
 const mesh=new T.InstancedMesh(g,mat,capacity);mesh.frustumCulled=false;mesh.count=0;scene.add(mesh)
 const add=(color,x,h,z,w,y,d,ry=0,rz=0,rx=0)=>{
 let i=mesh.count;if(i>=capacity)return
 // Most parts only rotate around Y. Write the scaled basis directly.
 if(!rx&&!rz){
  const m=mesh.instanceMatrix.array,k=i*16,c=cos(ry),s=sin(ry)
  m[k]=w*c;m[k+1]=0;m[k+2]=-w*s;m[k+3]=0
  m[k+4]=0;m[k+5]=y;m[k+6]=0;m[k+7]=0
  m[k+8]=d*s;m[k+9]=0;m[k+10]=d*c;m[k+11]=0
  m[k+12]=x;m[k+13]=h;m[k+14]=z;m[k+15]=1
 }else{
  dummy.position.set(x,h,z);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.scale.set(w,y,d);dummy.updateMatrix()
  mesh.setMatrixAt(i,dummy.matrix)
 }
 if(color!=null){
  let tint=palette.get(color)
  if(!tint){tint=new T.Color(color);palette.set(color,tint)}
  mesh.setColorAt(i,tint)
 }
 mesh.count++
 }
 add.reset=()=>mesh.count=0;add.send=()=>{
  if(!mesh.count)return
  for(const attr of [mesh.instanceMatrix,mesh.instanceColor])if(attr){
   attr.clearUpdateRanges();attr.addUpdateRange(0,mesh.count*attr.itemSize);attr.needsUpdate=true
  }
 };add.mesh=mesh;return add
}
const terrain=batch(tile,lit,33000),pines=batch(cone,lit,2048),stones=batch(rock,lit,4000),shadows=batch(disc,shadow,2200),woods=batch(box,lit,680)
const blocks=batch(tile,lit,9600),helmets=batch(box,lit,600),dots=batch(disc,shadow,1500),rings=batch(ring,flat,1580),chips=batch(tile,flat,2200)
const dynamic=[blocks,helmets,dots,rings,chips]
// Local coordinates: +Z faces forward, +Y points up. The same meshes are
// used for the selection portraits and the moving commander.
const spikes=batch(cone,lit,400),jewels=batch(new T.OctahedronGeometry(.5),flat,390)
const brims=batch(new T.CylinderGeometry(.5,.5,1,12),lit,100)
dynamic.push(spikes,jewels,brims)
let castTime=-10
const R=116
let seed=142;function rng(){seed=seed*16807%2147483647;return seed/2147483647}
function world(){
 terrain(0x82b993,0,-.36,0,236,.7,236)
 for(let i=-21;i<=21;i++)for(let j=-21;j<=21;j++)terrain([0x87bb94,0x8dbf98,0x8abc96][Math.floor(rng()*3)],i*5.6,-.036,j*5.6,5.601,.07,5.601)
 for(let i=0;i<1840;i++){
 let x=rng()*230-115,z=rng()*230-115
 for(let j=0;j<4;j++){
 let a=x+rng()*.95,b=z+rng()*.73
 terrain(i%3?0x71a966:0x649d62,a,.11,b,.084,.28,.11,0,.54)
 terrain(i%3?0x92b865:0xffd565,a-.071,.252,b,.125,.109,.113)
 }
 }
 for(let i=0;i<10720;i++){
 const x=rng()*234-117,z=rng()*234-117
 terrain(rng()<.52?0x7eae87:0xaacc9c,x,.005,z,.13+rng()*.39,.01,.09+rng()*.2,rng()*.6)
 if(i%4===0)terrain(i%12?0xe6efa5:0xffebb6,x+.13,.05,z,.095,.11,.1)
 }
 for(let j=0;j<4;j++)for(let i=0;i<160;i++){
 let t=i*1.47-117,rx=cos(j*pi/2),rz=sin(j*pi/2),d=117+rng()*.62,x=t*rx-d*rz,z=t*rz+d*rx;
 stones(0xb0bdb6,x,.08,z,1.75,1.05,1.92,rng()*4)
 if(rng()<.7){
 let h=1.25+rng()*2.1;woods(0x795f46,x,h*.22,z,.37,h*.48,.37)
 for(let k=0;k<3;k++)pines([0x246859,0x408763,0x69a676][k],x,h*(.45+.23*k),z,h*(.66-.093*k),h*.62,h*(.66-.093*k))
 shadows(null,x+.18,.012,z-.18,2,.008,1.5)
 }
 terrain(0xd4f1ea,x-rz*1.36,-.05,z+rx*1.36,.77,.04,.21,j*pi/2)
 }
 // small clusters frame the camps without blocking movement
 const clusters=[[-9,-6],[8,6],[7,-15],[-6,16],[-17,-15],[16,17],[-12,5],[19,-10],[-6,1],[5,-1],[5.8,11],[-5.8,14]]
 while(clusters.length<192){
  const x=rng()*228-114,z=rng()*228-114
  if(max(abs(x),abs(z))>24)clusters.push([x,z])
 }
 for(const [x,z] of clusters){
 for(let i=0;i<7;i++){
 let u=x+rng()*2,v=z+rng()*1.4,r=.4+rng()*.65
 stones(i%2?0x699879:0x558c73,u,.14,v,r,r*.75,r)
 shadows(null,u,.017,v,r,.006,r*.86)
 }}
}
world()
// Keep precomputed transforms. Repack the visible scenery only after
// crossing a camera cell, with extra space for tall trees and shadows.
const scenery=[terrain,pines,stones,shadows,woods].map(batch=>{
 const m=batch.mesh
 // Index static scenery once. Panning now visits only intersecting 12-unit tiles.
 const matrices=m.instanceMatrix.array.slice(),tiles=new Map()
 for(let i=0;i<m.count;i++){
  const key=batch===terrain&&i===0?Infinity:Math.floor(matrices[i*16+12]/12)+64*Math.floor(matrices[i*16+14]/12)
  if(!tiles.has(key))tiles.set(key,[])
  tiles.get(key).push(i)
 }
 return {batch,tiles,matrices,colors:m.instanceColor?.array.slice()}
})
let lastCell=''
function cullScenery(){
 const x=round(cx/4)*4,z=round(cz/4)*4,w=Math.ceil(span/8)*4+3,h=Math.ceil(cam.top/tilt/4)*4+6
 const cellKey=[x,z,w,h].join()
 if(lastCell===cellKey)return
 lastCell=cellKey
 for(const {batch,tiles,matrices,colors} of scenery){
  const mesh=batch.mesh
  batch.reset()
  function copy(i){
   const n=mesh.count++
   for(let k=0;k<16;k++)mesh.instanceMatrix.array[n*16+k]=matrices[i*16+k]
   if(colors)for(let k=0;k<3;k++)mesh.instanceColor.array[n*3+k]=colors[i*3+k]
  }
  if(batch===terrain)copy(0)
  for(let j=Math.floor((z-h-3)/12);j<=Math.floor((z+h+3)/12);j++){
   for(let k=Math.floor((x-w-3)/12);k<=Math.floor((x+w+3)/12);k++){
    const tile=tiles.get(k+64*j)
    if(!tile)continue
    for(const i of tile)if(abs(matrices[i*16+12]-x)<=w+3&&abs(matrices[i*16+14]-z)<=h+3)copy(i)
   }
  }
  batch.send()
 }
}
const gold=0xffc33a
let player,groups,units,sparks,labels,souls,earned,defeated,attack,cap,time,clock,rest,energy,stop,mode,tipTime,level,first,serial=0,marching,shake=0;
let saved=0 // benchmark compatibility
const keys=new Set(),stick={id:null,x:0,y:0,u:0,v:0};let dashId=null,run=false
function hint(t,d=2){$('hint').textContent=t;tipTime=d}
function pop(a,text,color='#fff'){labels.push({x:a.x,z:a.z,text,color,t:0})}
function burst(a,color,n=6){
 if(abs(a.x-cx)>span*.5+4||abs(a.z-cz)>cam.top/tilt+4)return
 for(let i=0;i<n;i++){let q=rand(0,tau),v=rand(.9,3.4);sparks.push({x:a.x,z:a.z,h:.48,dx:v*cos(q),dz:v*sin(q),v:rand(1.1,3.7),color,t:0})}
}
// Role order also drives the roster, the spawn mix and helmet colours.
const milestones=[8,18]
let chosen=0
try{chosen=clamp(parseInt(localStorage.getItem('legion-incremental-leader'))||0,0,5)}catch{}
let roles=armies[chosen>>1]
function selectHero(fromPause=false){
 let pick=chosen
 show('选择统帅','',[])
 const card=document.querySelector('article')
 const icons=[
  '<path d="M9 12L32 4l23 8v19Q53 49 32 60 11 49 9 31Z"/><path d="M18 21l8 7 6-12 6 12 8-7-3 17H21Z"/>',
  '<path d="M32 59C5 47 4 26 7 9q21 2 25 21Q36 11 57 9c3 17 2 38-25 50Z"/><path d="M32 59V29M17 24l15 20 15-20M32 4l4 7-4 6-4-6Z"/>',
  '<path d="M14 25 4 7l20 8h16L60 7 50 25v16l-10 6v10H24V47l-10-6Z"/><path d="M20 28l8 4-7 4Zm24 0-8 4 7 4ZM29 49v8m6-8v8"/>'
 ]
 function render(){
  const race=pick>>1
  card.innerHTML='<small>LEGION　/　5 分钟增量挑战 · 30 军团</small><h2>选择统帅</h2><div class="tribes"></div><div class="champions"></div><div class="lineup"></div><button class="start">出征　·　'+leaders[pick][0]+'</button>'
  const iconsBox=card.querySelector('.tribes')
  battleAudio.control()
  tribes.forEach((name,i)=>{
   const b=document.createElement('button')
   b.style.setProperty('--tone',['#ffcf58','#69edbd','#d6a2ff'][i])
   b.innerHTML='<svg viewBox="0 0 64 64">'+icons[i]+'</svg>'+name
   b.setAttribute('aria-pressed',race===i)
   b.onclick=()=>{if(i!==race){pick=i*2;render()}}
   iconsBox.appendChild(b)
  })
  for(const i of [race*2,race*2+1]){
   const [name,title,desc,cd,color]=leaders[i],b=document.createElement('button')
   b.style.setProperty('--tone',color)
   b.innerHTML='<img src="heroes/'+i+'.png" alt=""><strong>'+name+'</strong><em>'+title+' · '+cd+' 秒</em><small>'+desc+'</small>'
   b.setAttribute('aria-pressed',pick===i)
   b.onclick=()=>{pick=i;render()}
   card.querySelector('.champions').appendChild(b)
  }
  card.querySelector('.lineup').innerHTML='<b>兵种技能自动释放</b><div>'+armies[race].map(r=>'<span>'+r.name+'</span>').join('')+'</div>收 4 魂选天赋，12 魂解锁自动复活和金甲。'
  card.querySelector('.start').onclick=()=>{
   chosen=pick;roles=armies[chosen>>1]
   try{localStorage.setItem('legion-incremental-leader',chosen)}catch{}
   reset()
  }
  if(!fromPause){
   const tech=document.createElement('button')
   tech.textContent='永久科技树 · '+campaign.points+' 军功'
   tech.onclick=()=>technology(()=>selectHero())
   card.appendChild(tech)
  }
  if(fromPause){
   const cancel=document.createElement('button');cancel.textContent='返回当前对局';cancel.onclick=()=>{stop=false;$('modal').hidden=true}
   card.querySelector('.start').textContent='重新开局 · '+leaders[pick][0];card.appendChild(cancel)
  }
 }
 render()
}
let focus=-1,shots=[]
const unlocked=(r,wins)=>wins>=(r.unlock||0)
function counts(g){
 const result=g.pool.map(()=>0)
 for(const a of g.members)if(!a.hero)result[a.kind]++
 return result
}
function recruit(g){
 if(!g.id&&focus>=0)return focus
 const wins=g.id?(g.tier>=5?milestones[1]:g.tier>=3?milestones[0]:0):tierAccess(),nums=counts(g)
 let best=-1,index=0
 g.pool.forEach((r,i)=>{
  const score=r.weight/(nums[i]+.5)
  if(r.weight&&unlocked(r,wins)&&score>best){best=score;index=i}
 })
 return index
}
function roster(){
 if(stop)return
 const nums=counts(player)
 show(tribes[chosen>>1]+' · 军团编队','厚甲在前，将军居中，远程与治疗在后。选择复活时补充的兵种。1 魂补 1 人。',[])
 const card=document.querySelector('article')
 function row(i,title,desc,color,locked=false){
  const b=document.createElement('button')
  b.className='choice';b.disabled=locked
  b.setAttribute('aria-pressed',String(focus===i))
  b.innerHTML='<i style="background:'+color+'"></i><span>'+title+'<small>'+desc+'</small></span><strong>'+(locked?(roles[i].unlock===8?'12':'42')+' 魂':i<0?'自动':nums[i]+' 人')+'</strong>'
  b.onclick=()=>{focus=i;close();hint('复活补兵 · '+(roles[i]?.name||'均衡混编'))}
  card.appendChild(b)
 }
 function close(){stop=false;$('modal').hidden=true}
 row(-1,'均衡混编','根据现有阵容，优先补齐缺口','linear-gradient(135deg,#75ccff 50%,#37edaa 50%)')
 roles.forEach((r,i)=>row(i,r.name,r.desc,'#'+r.color.toString(16).padStart(6,'0'),!unlocked(r,tierAccess())))
 let back=document.createElement('button');back.textContent='返回战场';back.onclick=close;card.appendChild(back)
 card.scrollTop=0
}
$('roster').onclick=roster

function make(g,x,z,hero=false){
 let maxhp=hero?(g.id===0?220:183+g.tier*6):(g.id?36+g.tier:41)
 const kind=hero?-1:recruit(g),role=g.pool[kind]
 if(g.id&&growth.cleared)maxhp=round(maxhp*(1+.28*growth.cleared))
 if(role)maxhp=round(maxhp*role.hp)
 if(!g.id)maxhp=round(maxhp*(hero?(campaign.paths[2]?1.18:1):(campaign.paths[0]===2?1.12:1)))
 let a={g,x,z,kind,elite:false,role,special:role?.timed?time+rand(.4,2.4):Infinity,shield:0,sheep:0,armor:0,slow:0,stun:0,root:0,weak:0,fear:0,frenzy:0,silence:0,drain:0,poison:null,poisonEnd:0,poisonTick:0,hatchUntil:0,egg:null,range:role?.range||0,charge:0,rushCD:0,id:serial++,hero,hp:maxhp,maxhp,r:hero?.79:.433,vx:0,vz:0,yaw:g.id?pi:0,cd:rand(.05,.45),pulse:0,blink:0,phase:rand(0,tau),target:null,lock:rand(0,.12),trail:rand(.25,1),stride:0,spawn:0,blessed:false,killer:null,guard:false,screen:false,lane:0,depth:0,rushUntil:0,delay:0}
 units.push(a);g.members.push(a);return a
}
function army(id,x,z,n){
 const [name,color,bg]=banners[id]
 const g={id,style:id%4,champion:id?((id-1)%3)*2+(Math.floor((id-1)/3)%2):chosen,
  order:'行军',wheel:0,wheelReady:0,telegraph:null,castReady:rand(2.6,5.3),fx:0,fz:1,focus:null,
  elapsed:0,step:0,far:false,period:1,pool:id?armies[(id-1)%3]:roles,sanctuary:0,tier:id?(id-1)%6+1:0,name,color,bg,dark:parseInt(bg.slice(1),16),members:[],history:Array.from({length:32},()=>[x,z]),head:0,angels:[],foes:[],side:Math.random()<.5?-1:1,
  escape:0,regroup:0,nextEscape:0,reserve:0,refill:0,tagged:-10,lastFight:-10,kills:0,assists:0}
 g.h=make(g,x,z,true);groups.push(g)
 for(let i=0;i<n;i++){let q=i*2.4,r=1.25+.23*sqrt(i)+.043*i;make(g,x+r*cos(q),z+r*sin(q))}
 if(!id){g.heading=0;deploy(g,true)}
 return g
}
// Award immediately. The flight is cosmetic, including when an upgrade pauses play.
let wisps=[],chainGain=0,lastGain=-10,lastArrival=-10
function collect(a){
 battleAudio.play('soul',.47,.17,'pickup',false,[1,1.12246,1.33484,1.49831][time-lastGain<1.15?min(chainGain,3):0])
 growth.carry+=growth.harvest
 const gain=growth.carry>=5?2:1
 if(gain===2)growth.carry-=5
 souls+=gain;earned+=gain
 if(growth.healing&&player.h.hp>0)player.h.hp=min(player.h.maxhp,player.h.hp+growth.healing)
 chainGain=time-lastGain<1.15?chainGain+gain:gain
 lastGain=time
 if(wisps.length>=12)return // Limit overlapping trails, never the soul award.
 wisps.push({x:a.x,z:a.z,start:time,delay:rand(0,.13),side:rand(-1.8,1.8)})
}
const jewel=document.createElement('canvas')
jewel.width=jewel.height=64
{
 const c=jewel.getContext('2d'),glow=c.createRadialGradient(32,32,2,32,32,31)
 glow.addColorStop(0,'#f5ffff');glow.addColorStop(.42,'#00fff8c9');glow.addColorStop(1,'#06faff00')
 c.fillStyle=glow;c.fillRect(0,0,64,64)
 c.beginPath();c.moveTo(32,10);c.lineTo(46,32);c.lineTo(32,54);c.lineTo(18,32);c.closePath()
 c.lineWidth=3;c.strokeStyle='#006878';c.stroke();c.fillStyle='#bcfff9';c.fill()
 c.fillStyle='#00d4c9';c.beginPath();c.moveTo(32,32);c.lineTo(44,32);c.lineTo(32,51);c.fill()
}
function drawSouls(){
 const h=player.h,[hx,hy]=project(h.x,h.z,1.3)
 ctx.save()
 for(const w of wisps){
  const t=clamp((time-w.start-w.delay)/.64,0,1)
  const [x,y]=project(w.x,w.z,.7)
  for(let j=3;j>=0;j--){
   const p=max(0,t-j*.058),u=p*p,arc=sin(p*pi)
   const px=x+(hx-x)*u+w.side*pixel*arc,py=y+(hy-y)*u-arc*pixel*2.35
   const s=(1-j*.2)*clamp(pixel*1.45,27,44)*(wisps.length>9?.8:1)
   ctx.globalAlpha=1-j*.24;ctx.drawImage(jewel,px-s/2,py-s/2,s,s)
  }
 }
 const age=time-lastArrival
 if(age<.45){
  ctx.globalAlpha=1-age/.45;ctx.strokeStyle='#92fffc';ctx.lineWidth=3
  ctx.beginPath();ctx.ellipse(hx,hy+pixel*.62,pixel*(.6+age*3),pixel*(.4+age*2),0,0,tau);ctx.stroke()
 }
 const elapsed=time-lastGain
 if(elapsed<1.15&&(!revival||time-revival.start>1.5)){
  ctx.globalAlpha=min(1,(1.15-elapsed)*4)
  badge(hx,hy+pixel*3+13-elapsed*8,'灵魂 +'+chainGain,'#043941f5','#8effee',16)
 }
 ctx.restore()
}
function reset(next=null){
 battleAudio.silence();battleAudio.play('intro',.66,.3,'intro',true)
 castTime=-10;spellArt=null;signals.length=0;aim=null;detonations=[];fields=[];echoes=[];pets=[];nextCaption=0;spellReady=0
 castButton.style.setProperty('--spell',leaders[chosen][4])
 castButton.querySelector('b').textContent=leaders[chosen][1]
 const icon=castButton.querySelector('path')
 icon.setAttribute('d',spellIcons[chosen])
 icon.setAttribute('style','fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round;stroke-width:1.9')
 frameIndex=frameSamples=frameSum=0;wasPlaying=false
 tick=0;startTime=0;feed=[];nearby=0
 wisps=[];chainGain=0;lastGain=lastArrival=-10
 focus=-1;shots=[];revival=null;readyLast=false
 units=[];groups=[];sparks=[];labels=[];souls=earned=defeated=0;cap=28;attack=1;level=0;energy=1;rest=0;time=0;stop=false;mode='play';first=true;zoom=1;shake=0
 newRun()
 if(next)growth=next.growth
 souls=campaign.paths[1]?3:0
 attack=campaign.paths[2]===2?1.1:1
 player=army(0,0,6,next?0:16+(campaign.paths[0]?2:0));cx=0;cz=6
 if(next){
  ;({level,earned,souls,cap,attack}=next)
  player.kills=next.kills;player.assists=next.assists
  for(const kind of next.kinds){focus=kind;make(player,0,6)}
  focus=next.focus;deploy(player,true);promote()
 }
 ;[[-7,-5,17],[7,-5,18],[-21,6,17],[-16,21,18],[18,-20,20],[22,-6,21],
   [-46,-38,17],[-30,-45,18],[26,-44,19],[45,-34,17],
   [-45,26,19],[-35,44,18],[24,40,20],[44,30,19],
   [-94,-64,22],[-69,-77,24],[-28,-94,23],[4,-89,24],[47,-90,25],[83,-75,24],
   [93,-25,23],[82,10,22],[99,51,25],[74,80,22],[24,94,24],[-11,80,23],
   [-52,86,24],[-88,52,22],[-94,-5,24]].forEach(([x,z,n],i)=>army(i+1,x,z,n))
 $('modal').hidden=true;hint(next?'第 '+(growth.cleared+1)+' 岛 · 敌军强化，拖动出征':'拖动出征 · 收集 4 魂选择天赋',7)
}
function release(){
 aim=null
 stick.id=dashId=null;stick.u=stick.v=0;keys.clear();$('stick').removeAttribute('style');$('knob').style.transform='';$('dash').className=''
}
function show(title,line,buttons){
 dirty=true;stop=true;release();let card=document.querySelector('article')
 card.scrollTop=0;card.replaceChildren();card.innerHTML='<small>LEGION　/　增量测试版</small><h2>'+title+'</h2><p>'+line+'</p>'
 for(let [msg,fn] of buttons){let b=document.createElement('button');b.textContent=msg;b.onclick=()=>{stop=false;$('modal').hidden=true;fn()};card.appendChild(b)}
 $('modal').hidden=false
}
// Three seconds of uncapped frame intervals from the device running this match.
const frameTimes=new Float64Array(1024)
let frameIndex=0,frameSamples=0,frameSum=0,wasPlaying=false
function frameReport(){
 if(frameSum<500)return ''
 let late=0
 for(let i=0;i<frameSamples;i++)if(frameTimes[(frameIndex+i)%frameTimes.length]>25)late++
 return '<br>最近 '+(frameSum/1000).toFixed(1)+' 秒 · 平均 '+round(frameSamples*1000/frameSum)+' 帧/秒 · 慢帧 '+late+' 次<br>同屏 '+visibleUnits.length+' 人 / 全场 '+units.length+' 人<br>慢帧按单帧超过 25 毫秒统计'
}
function pause(){
 if(stop)return
 show('暂停',tribes[chosen>>1]+' · '+leaders[chosen][0]+' · '+leaders[chosen][1]+'<br>'+leaders[chosen][2]+'<br>5 分钟内尽量多征服岛屿，清场可结算或继续。拖动带队，自动交战。按住冲刺撤退，脱战后移动中也能补兵。12 魂解锁自动复活和五阶兵，42 魂解锁六阶兵。点击经验条投资或切换补兵。<br>进攻 +'+round(100*(attack-1))+'% · 减伤 '+growth.guard*10+'% · 技能冷却缩短 '+(growth.haste||0)*12+'%'+frameReport(),[['继续战斗',()=>{}],['军团成长与投资',camp],['更换种族与英雄',()=>selectHero(true)],['重新开局',reset]])
 battleAudio.control()
}
$('xp').onclick=()=>{if(!stop)camp()}

let revival=null,readyLast=false
function available(){
 return Math.max(0,Math.min(souls,cap-player.members.length+1))
}
function updateRaise(change){
 const el=$('raise'),n=available(),full=player.members.length>cap
 const busy=rest>0&&!full,ready=n>0&&!busy
 el.classList.toggle('busy',busy);el.classList.toggle('ready',ready)
 if(busy){
  const wait=round(rest/.93*20)*5+'%'
  if(el.style.getPropertyValue('--wait')!==wait)el.style.setProperty('--wait',wait)
 }
 const main=ready?'复活 +'+n:full?'投资':busy?'交战中':'复活'
 const sub=full?souls+' 魂 · 满员':busy?souls+' 魂 · 待脱战':ready?(roles[focus]?.name||'均衡混编'):'缺少灵魂'
 change(el.querySelector('b'),main);change(el.querySelector('small'),sub)
 change(el.querySelector('em'),'可复活 '+n+' 人')
 const tag=main+'，'+sub
 if(el.getAttribute('aria-label')!==tag){el.setAttribute('aria-label',tag);el.setAttribute('aria-disabled',String(!ready&&!full))}
 if(ready&&!readyLast&&!stop&&!growth.auto)hint('已脱战 · 点击右下角复活',2.4)
 if(!stop)readyLast=ready
}
function showRevival(){
 const fx=revival
 if(!fx)return
 const t=time-fx.start
 if(t>=1.95){revival=null;return}
 const [x,y]=project(fx.x,fx.z),[hx,hy]=project(player.h.x,player.h.z,2.4)
 ctx.save()
 const glow=ctx.createRadialGradient(x,y,0,x,y,pixel*5)
 glow.addColorStop(0,'rgba(240,255,199,.64)');glow.addColorStop(.48,'rgba(39,255,202,.43)');glow.addColorStop(1,'rgba(0,220,203,0)')
 ctx.globalAlpha=max(0,1-t/1.3);ctx.fillStyle=glow;ctx.fillRect(0,0,W,H)
 for(let i=0;i<3;i++){
  let a=(t-.17*i)/1.09
  if(a<0||a>=1)continue
  const r=(.65+4.75*(1-(1-a)**2))*pixel
  ctx.globalAlpha=1-a;ctx.beginPath();ctx.ellipse(x,y,r,r*tilt,0,0,tau)
  ctx.strokeStyle=i===1?'#ffea77':'#00bd9d';ctx.lineWidth=8;ctx.stroke()
  ctx.strokeStyle='#edfff4';ctx.lineWidth=3;ctx.stroke()
 }
 for(const a of fx.units){
  let age=t-a.delay
  if(age<0||age>1.26)continue
  const [u,v]=project(a.x,a.z,.5),f=clamp(age/.32,0,1),q=sin(pi*f)
  const X=x+(u-x)*f,Y=y+(v-y)*f-q*pixel*2.7
  if(f<1){
   ctx.globalAlpha=.96;ctx.fillStyle='#00cca5';ctx.beginPath();ctx.arc(X,Y,7,0,tau);ctx.fill()
   ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(X,Y,4,0,tau);ctx.fill()
  }else{
   let s=(age-.32)/.94
   ctx.globalAlpha=1-s
   const w=min(15,pixel*.44),h=pixel*(2.5+s)
   const g=ctx.createLinearGradient(u,v,u,v-h)
   g.addColorStop(0,'#d9ffe4');g.addColorStop(.36,'#2dfcd19a');g.addColorStop(1,'#37ffe000')
   ctx.fillStyle=g;ctx.fillRect(u-w/2,v-h,w,h)
   const py=v-pixel*(1.1+s*1.75)
   ctx.fillStyle='#007561';ctx.fillRect(u-6,py-2,12,5);ctx.fillRect(u-2,py-6,5,13)
   ctx.fillStyle='#eefff4';ctx.fillRect(u-5,py-1,10,3);ctx.fillRect(u-1,py-5,3,11)
  }
 }
 ctx.globalAlpha=clamp((1.95-t)*2.8,0,1)
 const yy=max(109,hy-46-12*t)
 ctx.translate(hx,yy);let size=1.24+.18*sin(pi*clamp(t/.42,0,1));ctx.scale(size,size)
 badge(0,0,'复活 +'+fx.units.length+' 人','#073e37','#86ffcf',15)
 ctx.restore()
}
function revive(){
 if(stop)return
 if(player.members.length>cap)return camp()
 if(rest>0)return hint('仍在交战，按住冲刺拉开距离')
 if(!souls)return hint('击杀其他军团的士兵可收集灵魂')
 let n=available()
 if(n<=0)return
 battleAudio.play('revive',.68,.42,'revive',true)
 revival={x:player.h.x,z:player.h.z,start:time,units:[]}
 for(let i=0;i<n;i++){
  const a=make(player,player.h.x,player.h.z)
  a.delay=.34*i/max(1,n-1);a.spawn=.4;revival.units.push(a)
 }
 deploy(player)
 const fx=sin(player.heading),fz=-cos(player.heading),h=player.h
 for(const a of revival.units){
  a.x=clamp(h.x+fx*a.depth-fz*a.lane,-R,R)
  a.z=clamp(h.z+fz*a.depth+fx*a.lane,-R,R)
  a.vx=h.vx;a.vz=h.vz;a.yaw=h.yaw
  burst(a,0x73ffdf,4)
 }
 souls-=n;promote();hint('军团兵力  '+(player.members.length-1-n)+' → '+(player.members.length-1)+'  人',1.85)
}
function moveStick(e){
 let x=e.clientX-stick.x,y=e.clientY-stick.y,m=max(42,hypot(x,y));stick.u=x/m;stick.v=y/m
 $('knob').style.transform='translate('+stick.u*34+'px,'+stick.v*34+'px)'
}
addEventListener('pointerdown',e=>{
 if(stop||e.target.closest('button')||stick.id!==null||e.button!==0)return
 stick.id=e.pointerId;stick.x=e.clientX;stick.y=e.clientY
 let node=$('stick');node.style.left=stick.x-node.offsetWidth/2+'px';node.style.top=stick.y-node.offsetHeight/2+'px';node.style.bottom='auto'
 moveStick(e)
})
addEventListener('pointermove',e=>{if(e.pointerId===stick.id)moveStick(e)})
function up(e){if(e.pointerId===dashId)dashId=null;if(e.pointerId===stick.id){stick.id=null;stick.u=stick.v=0;$('stick').removeAttribute('style');$('knob').style.transform=''}}
for(let key of ['pointerup','pointercancel'])addEventListener(key,up)
$('dash').onpointerdown=e=>{if(!stop){dashId=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId)}}
// A second finger can send pointerdown without a click while the stick is held.
$('raise').onpointerdown=e=>{if(e.button===0)revive()}
$('raise').onclick=e=>{if(e.detail===0)revive()} // Keyboard and assistive activation
$('pause').onclick=pause
addEventListener('keydown',e=>{if(e.repeat)return;if(e.code==='Escape'){if(!stop)pause();else if(document.querySelector('article h2')?.textContent==='暂停')document.querySelector('article > button').click();return}if(stop)return;keys.add(e.code);if(e.code==='KeyR')revive();if(e.code==='KeyQ')cast();if(e.code==='Space')e.preventDefault()})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{release();if(!stop&&!first)pause()})
addEventListener('contextmenu',e=>e.preventDefault())
// Fixed timestep. Each unit steers independently. Only occupied cells are visited.
// A bounded grid avoids clearing every cell visited since the start.
const cell=2.5,grid=Array.from({length:128*128},()=>[]),occupied=[]
function rebuild(){
 for(const bucket of occupied)bucket.length=0
 occupied.length=0
 for(const a of units){
  const bucket=grid[8256+Math.floor(a.x/cell)+Math.floor(a.z/cell)*128]
  if(!bucket.length)occupied.push(bucket)
  bucket.push(a)
 }
}
function steer(a,x,z,speed,k,dt){
 let n=max(1,hypot(x,z)/max(.001,speed)),f=1-Math.exp(-dt*k)
 a.vx+=(x/n-a.vx)*f;a.vz+=(z/n-a.vz)*f
}
// Each commander plans independently. Soldiers can still switch to nearer threats.
const banners=[
 ['你',0x1168ef,'#11448b'],['赤焰',0xf13937,'#9e2937'],['夜鸦',0x9741eb,'#5a279a'],
 ['青松',0x12b96c,'#096245'],['琥珀',0xff9321,'#964608'],['蔷薇',0xef4195,'#9c205f'],['玄铁',0x384659,'#283545'],
 ['流沙',0xe5c032,'#826510'],['碧潮',0x13b4c4,'#076070'],['赤铜',0x994c29,'#692e16'],
 ['月白',0xe2ebf9,'#53637d'],['苍苔',0x88bf2d,'#45690c'],['绛雪',0xb71850,'#7e0e3b'],
 ['暮光',0x6054d6,'#383683'],['霜叶',0xff785c,'#ac3524'],
 ['北风',0x50bbfc,'#1a608c'],['雷鸣',0xb579f1,'#682791'],['暮狼',0x7182ae,'#3e4c71'],
 ['星砂',0xffad53,'#915016'],['熔岩',0xd9331d,'#7b271c'],['深林',0x308248,'#205a37'],
 ['金羽',0xfde47a,'#8b6610'],['怒潮',0x08a7a0,'#005351'],['幽兰',0x8156b6,'#623c74'],
 ['霞光',0xff879e,'#9a3b55'],['铁卫',0x78899d,'#364150'],['霜牙',0xb9e6f8,'#406f86'],
 ['荒原',0xc58f5b,'#80552e'],['荆棘',0x7ac642,'#397015'],['黑曜',0x502752,'#341b35']
]
const teamCount=banners.length
let startTime=0,feed=[],nearby=0
// AI commitments last long enough to read. Crests and the skill telegraph
// describe the same commander; red areas are locked before damage is dealt.
const orders=['突击','绕后','远射','截击']
function chooseOpponent(g){
 const h=g.h
 g.think=time+rand(.38,.68)
 let best=Infinity,mark=null
 for(const other of groups){
  if(other===g||other.h.hp<=0)continue
  const d=dist(h,other.h),health=other.h.hp/other.h.maxhp
  const ratio=other.members.length/max(1,g.members.length)
  const engaged=time-other.lastFight<1.7
  const risk=clamp((ratio-1)*6,-3,8)
  const opening=time-startTime<2.4&&g.id<=2&&other.id===3-g.id
  const ambush=g.style===3&&engaged?6:0
  const score=d+risk-(1-health)*7-(g.mark===other?3.2:0)-ambush-(opening?6:0)
  if(score<best){best=score;mark=other}
 }
 g.mark=mark
 if(!mark)return
 const d=dist(h,mark.h),own=g.members.length,ratio=own/mark.members.length
 const weak=h.hp<h.maxhp*.42||ratio<.58
 if(d<7.6&&weak&&time>=g.nextEscape&&mark.h.hp>mark.h.maxhp*.23){
  g.escape=time+1.95;g.nextEscape=time+9;g.side*=-1
 }
 // Prioritise the exposed back line, using only current visible positions.
 let focus=mark.h,score=Infinity
 if(d<11)for(const b of mark.members){
  const s=dist(h,b)+(b.hp/b.maxhp)*1.5-(b.role?.name==='牧师'?2.6:b.range?1.1:0)
  if(!b.hero&&s<score){score=s;focus=b}
 }
 g.focus=mark.h.hp<mark.h.maxhp*.43||mark.members.length<=4?mark.h:focus
 if(d<8.7&&h.stun<=time&&h.silence<=time&&time>=g.castReady){
  const id=g.champion
  if(id===3||id===1){
   if(!weak&&d>5.2)return
   if(id===3){
    g.sanctuary=time+1.85
    for(const v of g.members)v.stun=v.root=v.slow=v.silence=0
    echo(h.x,h.z,3.4,'#6cffb4')
   }else{
    const sign=weak?-1:1,k=sign*min(4,max(1,d-2))/max(.1,d)
    const dx=(mark.h.x-h.x)*k,dz=(mark.h.z-h.z)*k
    for(const v of g.members){v.x=clamp(v.x+dx,-R,R);v.z=clamp(v.z+dz,-R,R)}
    for(const p of g.history){p[0]+=dx;p[1]+=dz}
    nearbyEnemies(h,h,2.6,v=>status(v,'slow',1.3))
    echo(h.x,h.z,2.6,'#98eeff')
   }
  }else{
   if(g.telegraph||time<g.escape||time<g.regroup)return
   const b=mark.h
   g.telegraph={x:b.x+clamp(b.vx*.32,-1.4,1.4),z:b.z+clamp(b.vz*.32,-1.4,1.4),r:id===4?2.3:3.1,start:time}
  }
  g.castReady=time+leaders[id][3]+rand(0,1.5)
 }
}
function enemySpell(g){
 const p=g.telegraph
 if(!p||time-p.start<1.08)return
 g.telegraph=null
 const h=g.h,id=g.champion
 if(h.stun>time||h.silence>time||h.hp<=0)return
 const color=leaders[id][4]
 echo(p.x,p.z,p.r,color)
 burst(p,parseInt(color.slice(1),16),10)
 nearbyEnemies(h,p,p.r,v=>{
  if(id===5)poison(h,v,true)
  if(id===2)status(v,'slow',1.1)
  const damage=id===4?(v.hp<v.maxhp*.34?24:16):id===5?4:id===0?15:12
  hit(h,v,damage,2)
 })
}
function plan(g,dt){
 const h=g.h
 if(first){steer(h,0,0,1,8,dt);return}
 enemySpell(g)
 if(!g.mark||g.mark.h.hp<=0||time>=g.think)chooseOpponent(g)
 if(!g.mark)return
 const b=g.mark.h,dx=b.x-h.x,dz=b.z-h.z,d=max(.01,hypot(dx,dz))
 const nx=dx/d,nz=dz/d
 g.fx=nx;g.fz=nz
 const fleeing=time<g.escape||time<g.regroup
 const finish=b.hp<b.maxhp*.33||g.mark.members.length<=3
 const threatened=fields.some(f=>f.id!==4&&dist(h,f)<3.6)
 const wrap=g.style===1&&!finish&&d<12&&time-g.lastFight>1&&time>g.wheelReady
 if(wrap){g.wheel=time+1.45;g.wheelReady=time+7}
 const flanking=time<g.wheel&&!finish
 const flank=g.side*(threatened?5:flanking?4.9:fleeing?2.4:d<6?1.1:.35)
 const speed=fleeing?7.6:finish||flanking?5.6:4.55
 const wait=g.style===3&&!finish&&d<11&&time-g.mark.lastFight>3&&time-startTime<7
 const standoff=wait?8.4:flanking?6.7:finish?2.1:g.style===2?5.1:g.style===0?3.35:4
 const drive=fleeing?-7:clamp((d-standoff)*2,-3.5,speed)
 const edge=v=>clamp(v,5-R,R-5)-v
 const lead=d>5&&!fleeing?.34:0
 steer(h,nx*drive-nz*flank+edge(h.x)*2+b.vx*lead,nz*drive+nx*flank+edge(h.z)*2+b.vz*lead,speed,7,dt)
 g.order=fleeing?'撤防':finish?'追击':threatened?'避让':flanking?'绕后':wait?'埋伏':g.style===2?'拉扯':g.style===1?'侧击':orders[g.style]
 if(time-g.lastFight>1.15){
  h.hp=min(h.maxhp,h.hp+5*dt)
  if(g.reserve>=1&&g.members.length<min(45,26+g.kills*5)&&time>g.refill){
   g.refill=time+.16;g.reserve--
   const unit=make(g,h.x+rand(-1,1),h.z+rand(-1,1));unit.spawn=.4
   g.order='补兵'
  }
 }
}
function drawWarnings(){
 ctx.save()
 for(const g of groups){
  const p=g.telegraph
  if(!p||g.far)continue
  const [x,y]=project(p.x,p.z),r=p.r*pixel,k=clamp((time-p.start)/1.08,0,1)
  ctx.beginPath();ctx.ellipse(x,y,r,r*tilt,0,0,tau)
  ctx.fillStyle='rgba(255,42,36,'+(.12+k*.18)+')';ctx.fill()
  ctx.strokeStyle='#ae122e';ctx.lineWidth=4;ctx.stroke()
  ctx.beginPath();ctx.ellipse(x,y,r,r*tilt,0,-pi/2,tau*k-pi/2)
  ctx.strokeStyle='#fff4b8';ctx.lineWidth=3;ctx.stroke()
  badge(x,y,'! '+leaders[g.champion][1],'#8b1830','#fff',11)
 }
 ctx.restore()
}
function target(a,limit){
 let best=null,d=limit
 for(const group of a.g.foes)for(const b of group.members){
  if(b.hp<=0)continue
  const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz
  if(l>limit*limit)continue
  const score=sqrt(l)+(b.hero&&group.members.length>2?.42:0)-(a.target===b?.28:0)
   -(group===a.g.mark?.45:0)-(b.hp<b.maxhp*.27?.46:0)
   -(a.g.focus===b?(a.range?2.7:1.25):0)
  if(score<d){best=b;d=score}
 }
 return best
}
let aim=null,spellReady=0,fields=[],echoes=[],pets=[],detonations=[]
const castButton=$('cast')
function echo(x,z,r,color){
 if(echoes.length<36&&hypot(x-cx,z-cz)<22)echoes.push({x,z,r,color,start:time})
}
function nearbyEnemies(a,point,r,fn){
 for(const g of groups)if(g!==a.g&&dist(g.h,point)<r+11){
  for(const v of g.members)if(v.hp>0&&dist(v,point)<=r)fn(v)
 }
}
function status(a,key,duration){
 if(a.g.sanctuary>time&&['stun','slow','root','silence'].includes(key))return
 a[key]=max(a[key],time+duration)
}
function summon(a,x,z,spider=false){
 if(pets.length>=36||a.g.h.hp<=0)return
 pets.push({a,x,z,spider,end:time+(spider?2.3:5),next:time,target:null})
}
function poison(a,v,egg=false){
 if(!v.poison||v.poisonEnd<=time)v.poisonTick=time+.4
 if(egg||!v.egg)v.poison=a
 v.poisonEnd=max(v.poisonEnd,time+(egg?4:2.4))
 if(egg){v.egg=a;v.hatchUntil=time+4}
}
function trigger(a,b,d){
 const name=a.role.name
 if(d>(name==='链魔'||name==='狂战士'?5.6:a.range||2.1))return
 const color='#'+a.role.color.toString(16).padStart(6,'0')
 const splash=(r,fn)=>{echo(b.x,b.z,r,color);nearbyEnemies(a,b,r,fn)}
 const line=fn=>{
  const dx=(b.x-a.x)/max(.01,d),dz=(b.z-a.z)/max(.01,d)
  nearbyEnemies(a,a,6,v=>{
   const x=v.x-a.x,z=v.z-a.z
   if(x*dx+z*dz>0&&abs(x*dz-z*dx)<.91)fn(v)
  })
 }
 const allies=fn=>{for(const v of a.g.members)if(v.hp>0&&dist(a,v)<4.6)fn(v)}
 a.special=time+rand(4.5,6.5)
 switch(name){
  case '猎弩':case '狂战士':shoot(a,b,false,true);break
  case '圣堂武士':allies(v=>v.shield=max(7,v.shield));echo(a.x,a.z,4,color);break
  case '女巫':status(b,'stun',1.25);b.sheep=b.stun;burst(b,0xffffff);break
  case '光精灵':splash(2.6,v=>hit(a,v,7));break
  case '钢铁魔像':splash(2.3,v=>{hit(a,v,6,4);status(v,'stun',.6)});break
  case '森林狼':status(b,'weak',2);status(b,'slow',1.4);break
  case '鹰眼':splash(1.4,v=>status(v,'stun',.52));break
  case '花灵':line(v=>hit(a,v,5,6));break
  case '猎豹骑士':status(a,'armor',2);hit(a,b,4,5);break
  case '森林之女':splash(1.9,v=>poison(a,v));break
  case '战争之花':line(v=>status(v,'root',1.55));break
  case '泰坦之子':line(v=>{hit(a,v,9);status(v,'stun',.68)});break
  case '喷射菇':splash(2,v=>{hit(a,v,4);status(v,'slow',2)});break
  case '符文熊':splash(3,v=>status(v,'fear',2.3));break
  case '德鲁伊':signal(a,b,'bolt','#8060ff');splash(1.6,v=>{hit(a,v,5);status(v,'stun',.45)});break
  case '战争古树':allies(v=>v.hp=min(v.maxhp,v.hp+6));splash(3,v=>status(v,'slow',2));break
  case '秘法龙':status(b,'stun',1.3);poison(a,b);break
  case '骷髅矛手':splash(1.65,v=>{hit(a,v,4);status(v,'silence',1.25)});break
  case '食尸鬼':status(a,'frenzy',2.8);break
  case '憎恶':splash(2.6,v=>poison(a,v));break
  case '链魔':signal(a,b,'line','#9d3714');b.vx+=(a.x-b.x)*5;b.vz+=(a.z-b.z)*5;status(b,'slow',1.7);break
  case '死亡骑士':line(v=>{hit(a,v,6);status(v,'weak',2.4)});break
  case '死神之影':line(v=>hit(a,v,!v.hero&&v.hp<v.maxhp*.25?100:9));break
  case '火蜘蛛':status(b,'root',1.3);break
  case '吸血鬼':allies(v=>status(v,'drain',2.4));break
  case '幽魂':{
   const victim=b.g.members.find(v=>v!==b&&v.hp>0&&dist(v,b)<4)
   if(victim)hit(a,victim,12)
   status(b,'silence',1);break
  }
  case '巫妖':summon(a,a.x,a.z);break
  case '幽灵龙':splash(2.3,v=>{poison(a,v);status(v,'weak',2.6)});break
  default:return
 }
 if(!a.g.id&&time>nextCaption){nextCaption=time+1.5;pop(a,a.role.skill,color)}
}
let nextCaption=0
function targetPoint(){
 const h=player.h
 if(chosen===3)return {x:h.x,z:h.z}
 let dx=0,dz=0
 if(aim?.drag){dx=aim.dx;dz=aim.dz}
 else{
  let best=11
  for(const g of player.foes)for(const b of g.members){
   const score=dist(h,b)+(b.hero?0:1.5)
   if(b.hp>0&&score<best){best=score;dx=b.x-h.x;dz=b.z-h.z}
  }
  if(best===11){dx=sin(player.heading)*6;dz=-cos(player.heading)*6}
 }
 const scale=min(1,(chosen===1?7:9)/max(.01,hypot(dx,dz)))
 return {x:clamp(h.x+dx*scale,-R,R),z:clamp(h.z+dz*scale,-R,R)}
}
function cast(){
 if(stop||time<spellReady)return
 if(first)return hint('先拖动军团进入战场')
 const h=player.h,p=targetPoint(),[name,skill,desc,cd,color]=leaders[chosen]
 castTime=time;spellReady=time+cd*(1-.12*(growth.haste||0))
 const angle=dist(p,h)>.1?atan2(p.z-h.z,p.x-h.x):player.heading-pi/2
 startArt(chosen,h,p,angle)
 battleAudio.play('skill'+chosen,.92,.4,'skill',true)
 if(chosen===1){
  const x=p.x-h.x,z=p.z-h.z
  for(const a of player.members){
   a.x=clamp(a.x+x,-R,R);a.z=clamp(a.z+z,-R,R);a.target=null
  }
  for(const pos of player.history){pos[0]+=x;pos[1]+=z}
  nearbyEnemies(h,p,4,v=>status(v,'stun',1.65))
  echo(p.x,p.z,4,color)
 }else if(chosen===3){
  player.sanctuary=time+3
  for(const a of player.members)a.stun=a.root=a.slow=a.silence=0
 }else if(chosen===5){
  nearbyEnemies(h,p,4,v=>{spellArt.targets.push(v);poison(h,v,true);hit(h,v,6)})
  echo(p.x,p.z,4,color)
 }else{
  if(chosen===4){p.x=h.x;p.z=h.z}
  const field={...p,angle,id:chosen,color,start:time,next:time,count:0,seen:new Set()}
  fields.push(field);spellArt.point=field
 }
 burst(h,parseInt(color.slice(1),16),12);hint(name+' · '+skill,1.35)
}
castButton.onpointerdown=e=>{
 if(stop||e.button!==0||aim)return
 if(time<spellReady)return hint('技能冷却中 · '+Math.ceil(spellReady-time)+' 秒',.7)
 castButton.setPointerCapture(e.pointerId)
 aim={id:e.pointerId,x:e.clientX,y:e.clientY,drag:false}
}
castButton.onpointermove=e=>{
 if(aim?.id!==e.pointerId)return
 const x=e.clientX-aim.x,z=e.clientY-aim.y
 aim.drag=hypot(x,z)>9;aim.dx=x*.105;aim.dz=z*.105
}
castButton.onpointerup=e=>{if(aim?.id===e.pointerId){castButton.onpointermove(e);cast();aim=null}}
castButton.onpointercancel=()=>{aim=null}
castButton.onclick=e=>{if(e.detail===0)cast()}
function spellStep(dt){
 const h=player.h
 for(const spider of detonations){
  nearbyEnemies(spider,spider,1.6,v=>hit(spider,v,6))
  echo(spider.x,spider.z,1.6,'#ff8944')
 }
 detonations.length=0
 for(const f of fields){
  if(f.next>time)continue
  f.count++
  if(f.id===0){
   f.next=time+.48
   const target=player.foes.find(g=>dist(g.h,f)<6)
   if(target){f.x+=(target.h.x-f.x)*.28;f.z+=(target.h.z-f.z)*.28}
   nearbyEnemies(h,f,3,v=>hit(h,v,4))
   echo(f.x,f.z,3,f.color)
  }else if(f.id===2){
   f.next=time+.27
   battleAudio.play('meteor',.53,.22,'meteor',false,1+f.count%3*.065)
   const m=f.meteor||{x:f.x+rand(-2,2),z:f.z+rand(-2,2)}
   spellArt.bursts.push({...m,when:time})
   if(f.count<8)f.meteor={x:f.x+rand(-2,2),z:f.z+rand(-2,2)}
   nearbyEnemies(h,m,2.45,v=>hit(h,v,9,1.4))
   burst(m,0xceacff,10);echo(m.x,m.z,2.45,f.color)
  }else{
   f.x+=cos(f.angle)*dt*17;f.z+=sin(f.angle)*dt*17
   nearbyEnemies(h,f,2.1,v=>{
    if(!f.seen.has(v)){f.seen.add(v);hit(h,v,!v.hero&&v.hp<v.maxhp*.5?120:22,3)}
   })
  }
 }
 if(fields.length)fields=fields.filter(f=>f.id===4?time-f.start<.75:f.count<(f.id===2?8:7))
 if(echoes.length)echoes=echoes.filter(e=>time-e.start<.46)
 for(const s of pets){
  if(s.a.g.h.hp<=0){s.end=0;continue}
  if(!s.target||s.target.hp<=0){
   let best=8;s.target=null
   nearbyEnemies(s.a,s,8,v=>{const d=dist(v,s);if(d<best){best=d;s.target=v}})
  }
  const b=s.target
  if(!b)continue
  const d=max(.01,dist(s,b)),k=min(1,dt*7/d)
  s.x+=(b.x-s.x)*k;s.z+=(b.z-s.z)*k
  if(d<1&&time>=s.next){
   if(s.spider){nearbyEnemies(s.a,s,1.8,v=>hit(s.a,v,7));burst(s,0xeb7eff);s.end=0}
   else{hit(s.a,b,6);s.next=time+.7}
  }
 }
 if(pets.length)pets=pets.filter(s=>s.end>time)
}
function drawSpells(change){
 const cd=Math.ceil(spellReady-time),color=leaders[chosen][4]
 change(castButton.querySelector('small'),cd>0?cd+' 秒':chosen===3?'全军守护':'点按 / 拖动')
 castButton.classList.toggle('cool',cd>0)
 const fill=cd>0?round(100*(1-(spellReady-time)/(leaders[chosen][3]*(1-.12*(growth.haste||0))))):100
 if(castButton.dataset.fill!==String(fill)){
  castButton.dataset.fill=fill;castButton.style.setProperty('--fill',fill+'%')
 }
 ctx.save()
 function circle(p,r,c,opacity=.85){
  const [x,y]=project(p.x,p.z)
  ctx.globalAlpha=opacity;ctx.strokeStyle=c;ctx.fillStyle=c;ctx.lineWidth=2.5
  ctx.beginPath();ctx.ellipse(x,y,r*pixel,r*pixel*tilt,0,0,tau);ctx.stroke()
  ctx.globalAlpha=opacity*.14;ctx.fill()
 }
 for(const e of echoes){const k=(time-e.start)/.46;circle(e,e.r*(.45+.55*k),e.color,.6*(1-k))}
 drawSignals();drawArt()
 if(aim){
  const p=targetPoint(),[x,y]=project(p.x,p.z),[u,v]=project(player.h.x,player.h.z)
  if(chosen===4){
   const theta=atan2(p.z-player.h.z,p.x-player.h.x)
   ctx.save();ctx.translate(u,v);ctx.scale(pixel,tilt*pixel);ctx.rotate(theta)
   ctx.fillStyle='#ff763c44';ctx.fillRect(0,-2.1,12.75,4.2)
   ctx.strokeStyle=color;ctx.lineWidth=.08;ctx.strokeRect(0,-2.1,12.75,4.2);ctx.restore()
  }else circle(p,[3,4,3.8,4.5,2.1,4][chosen],color)
  ctx.strokeStyle=color;ctx.lineWidth=2
  ctx.globalAlpha=.95;ctx.setLineDash([6,5]);ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(x,y);ctx.stroke()
 }
 ctx.restore()
}
function engage(a,b){
 a.g.lastFight=b.g.lastFight=time
 if(!a.g.id||!b.g.id)rest=.93
}
function hit(a,b,dmg,power=0){
 if(b.hp<=0)return
 const d=max(.1,dist(a,b))
 engage(a,b);b.killer=a.g
 if(!a.g.id)b.g.tagged=time
 const damage=dmg*(a.elite?1.4:1)*(b.g.id?1:1-growth.guard*.1)*(a.g.id?(b.g.id?.74:1)*(1+.18*growth.cleared):attack)*(a.blessed?1.25:1)*(a.fear>time?.68:1)*(b.weak>time?1.3:1)*(b.armor>time?.55:1)
 const absorbed=min(damage,b.shield)
 b.shield-=absorbed;b.hp-=damage-absorbed
 if(b.g.sanctuary>time&&!b.hero)b.hp=max(1,b.hp)
 if(!a.g.id||!b.g.id)battleAudio.hit(a,b,power,absorbed)
 if(a.drain>time&&a.hp>0)a.hp=min(a.maxhp,a.hp+damage*.28)
 if(b.hp<=0&&a.role?.name==='骷髅兵')summon(a,b.x,b.z)
 b.blink=.13
 power*=b.hero?.26:1
 b.vx+=power*(b.x-a.x)/d;b.vz+=power*(b.z-a.z)/d
 if(dist(b,player.h)<16)burst(b,0xffefad,3)
 if(b.hero&&!b.g.id)shake=.14
}
function shoot(a,b,heal=false,heavy=false){
 if(!a.g.id&&!heal)battleAudio.play('bow',.38,.18)
 shots.push({a,b,heal,heavy,x:a.x,z:a.z,t:0,duration:.09+dist(a,b)*.037})
 a.cd=heal?1.18:a.role.name==='法师'?1.7:a.kind===1?1.05:.91
 a.pulse=.23
 if(!heal)engage(a,b)
}
function impact({a,b,heal,heavy}){
 if(heal){
  if(b.hp<=0)return
  signal(a,b,'heal','#00b976')
  b.shield=max(b.shield,4);b.hp=min(b.maxhp,b.hp+(a.g.id?6:10));burst(b,0x53ffad,6)
 }else if(heavy){
  signal(a,b,'line','#ff9514');hit(a,b,a.g.id?11:17,3)
 }
 else if(a.role.name==='法师'){
  signal(a,b,'burst','#ff650e');burst(b,0xff8025,12)
  for(const g of groups)if(g!==a.g&&dist(g.h,b)<12)for(const v of g.members)if(dist(v,b)<1.65)hit(a,v,a.g.id?5:8,1)
 }else hit(a,b,a.kind===1?(a.g.id?7:11):(a.g.id?4.5:7),.5)
}
function fight(a,b,d){
 if(!b||b.hp<=0||a.silence>time||a.stun>time)return
 if(!a.hero&&a.special<=time)trigger(a,b,d)
 if(a.cd>0||b.hp<=0)return
 if(a.range){if(d<=a.range)shoot(a,b);return}
 if(d>a.r+b.r+(a.hero?.92:.4))return
 const ours=!a.g.id,charge=a.charge>0
 a.cd=(a.hero?.52:.68)+rand(-.07,.07);a.pulse=.23
 if(a.frenzy>time)a.cd*=.5
 hit(a,b,(ours?(a.hero?15:8):(a.hero?9:5.5))*(charge?1.55:1),charge?7:2.2)
 if(a.role?.name==='十字军'||charge&&a.role?.name==='冠军骑士'){
  const dx=(b.x-a.x)/max(d,.01),dz=(b.z-a.z)/max(d,.01)
  for(const g of a.g.foes)if(dist(g.h,b)<12)for(const v of g.members){
   if(v===b)continue
   const x=v.x-a.x,z=v.z-a.z,along=x*dx+z*dz
   if(charge?dist(b,v)<1.8:along>0&&along<3.25&&abs(x*dz-z*dx)<.64)hit(a,v,ours?6:4,charge?6:1)
  }
  if(charge)signal(a,b,'burst','#ff9514')
  burst(b,charge?0xff8833:0xc1efff,7)
 }
 a.charge=0
}
// Positions are spring targets in a moving frame, never hard constraints.
// Rebuild only on roster changes. Keep the same side when filling a gap.
function deploy(g,initial=false){
 const front=[],rear=[]
 for(const a of g.members){
  if(a.hero)continue
  if(a.range)rear.push(a)
  else front.push(a)
 }
 // If the shield line is wiped out, the toughest surviving shooters
 // screen the centre while healers keep their rear positions.
 if(!front.length&&rear.length){
  rear.sort((a,b)=>(a.role?.name==='牧师')-(b.role?.name==='牧师')||b.hp-a.hp)
  front.push(...rear.splice(0,Math.ceil(rear.length/3)))
 }
 const h=g.h
 g.size=g.members.length
 g.guards=front.length
 for(const line of [front,rear]){
  const sign=line===front?1:-1
  const places=[]
  for(let row=0;places.length<line.length;row++){
   const r=1.54+row*1.01
   const n=min(line.length-places.length,Math.floor(r*2.54)+1)
   for(let i=0;i<n;i++){
    const q=(i-(n-1)*.5)*.98/r
    places.push({side:r*sin(q),depth:sign*r*cos(q)})
   }
  }
  // The most durable guards take the outer arc. Healers stay behind the shooters.
  places.sort((a,b)=>b.depth-a.depth)
  line.sort((a,b)=>sign>0?b.maxhp-a.maxhp:(a.role?.name==='牧师')-(b.role?.name==='牧师')||b.range-a.range)
  for(const a of line){
   const side=a.lane??0
   let best=0
   for(let i=1;i<places.length&&places[0].depth-places[i].depth<.34;i++){
    if(abs(places[i].side-side)<abs(places[best].side-side))best=i
   }
   const slot=places.splice(best,1)[0]
   a.lane=slot.side;a.depth=slot.depth
   a.guard=false;a.screen=sign>0
   if(initial){a.x=h.x+a.lane;a.z=h.z-a.depth;a.yaw=pi}
  }
 }
 // Keep a centre screen even if the wings chase different opponents.
 front.sort((a,b)=>abs(a.lane)-abs(b.lane)||b.maxhp-a.maxhp)
 for(let i=0;i<min(3,Math.ceil(front.length*.22));i++)front[i].guard=true
}
function march(g,u,v,speed,dt){
 if(g.size!==g.members.length)deploy(g)
 const h=g.h
 let aim=g.heading,clearance=1,nearest=8,facing=null
 const len=max(.08,hypot(u,v))
 if(marching)aim=atan2(u,-v)
 for(const other of g.foes)for(const b of other.members){
  if(b.hp<=0)continue
  const x=b.x-h.x,z=b.z-h.z,d=hypot(x,z)
  const score=d-(b===g.facing?.65:0)
  if(!marching&&score<nearest){
   nearest=score;aim=atan2(x,-z);facing=b
  }
  // Only brake for a blocked path, not a near miss on the flank.
  const ahead=(x*u+z*v)/len,side=abs(x*v-z*u)/len
  if(ahead>0&&side<2.4){
   const risk=clamp(ahead/.95,0,1)*clamp((2.4-side)/1.35,0,1)
   clearance=min(clearance,1-risk*clamp((4.3-d)/2.15,0,1))
  }
 }
 g.facing=facing
 const turn=atan2(sin(aim-g.heading),cos(aim-g.heading))
 g.heading+=clamp(turn,-dt*5.8,dt*5.8)
 g.fx=sin(g.heading);g.fz=-cos(g.heading)
 // Ease into reversals so the line can get ahead without teleporting.
 if(marching&&g.guards){
  let cover=0
  for(const a of g.members)if(a.screen){
   const x=a.x-h.x,z=a.z-h.z
   if(abs(x*v-z*u)<len*2.6)cover=max(cover,(x*u+z*v)/len)
  }
  speed*=.37+.63*clamp(cover/1.55,0,1)
  if(!run)speed*=clearance
 }
 steer(h,speed*u,speed*v,speed,14,dt)
}
function escort(a,b,dt){
 const g=a.g,h=g.h,fx=g.fx,fz=g.fz
 const dx=a.x-h.x,dz=a.z-h.z
 const ahead=dx*fx+dz*fz
 const lag=a.screen?0:.065+.1*a.trail
 const depth=a.depth+(a.range?-.16:.14)*sin(a.phase+time*2.2)
 const lateral=a.lane+.11*cos(time*2+a.phase)
 // A short sample of the actual path gives the rear a soft, curved trail.
 const path=g.history[(g.head+Math.floor(lag*(run?32:60)))&31]
 let x=path[0]-fz*lateral+fx*depth,z=path[1]+fx*lateral+fz*depth
 let spring=run?7:5
 a.charge=0
 if(b){
  const bx=b.x-h.x,bz=b.z-h.z,bd=hypot(bx,bz)
  const d=max(.01,dist(a,b))
  if(a.range){
   // Step into firing range, but never pass the commander to chase a target.
   const gap=max(0,hypot(b.x-x,b.z-z)-a.range+.28)
   const advance=min(gap,max(0,-depth-.38),d*.85)
   x+=advance*(b.x-x)/d;z+=advance*(b.z-z)/d
   const back=a.screen?0:clamp((2.3-d)*.6,0,.85)
   x+=back*(a.x-b.x)/d;z+=back*(a.z-b.z)/d
  }else{
   const threat=bx*fx+bz*fz
   const intercept=bd<2.6||threat>-.5&&bd<5.7
   if(intercept&&(!a.guard||bd<2.65||threat>0&&abs(bx*fz-bz*fx)<1.55)){
    const reach=bd<2.6?1:min(1,(a.guard?2.55:3.5+abs(a.lane)*.24)/max(.1,bd))
    x=h.x+bx*reach;z=h.z+bz*reach
    if(d<1.6){
     x+=(a.x-b.x)*.84/d;z+=(a.z-b.z)*.84/d
    }
    if((a.role.name==='枪兵'||a.role.name==='冠军骑士')&&d>2.4&&d<5.5&&a.rushCD<=0){
     a.rushCD=4;a.rushUntil=time+.6
    }
    if(a.rushUntil>time)a.charge=a.rushUntil-time
    spring=a.charge?10:6
   }
  }
 }
 const follow=a.range?.96:1
 let vx=h.vx*follow+(x-a.x)*spring,vz=h.vz*follow+(z-a.z)*spring
 // Slide around the hero during a sharp turn instead of jamming against the centre.
 if(ahead*depth<0&&dx*dx+dz*dz<3.8){
  const side=(-dx*fz+dz*fx>=0?1:-1)*6
  vx-=fz*side;vz+=fx*side
 }
 steer(a,vx,vz,run?15:a.charge?12:9.8,run?12:9,dt)
}
function retainAlive(list){
 let count=0
 for(let i=0;i<list.length;i++)if(list[i].hp>0)list[count++]=list[i]
 list.length=count
}
// Full-rate near the viewport. Stagger distant AI across four ticks and
// carry elapsed time forward so reaching the camera never fast-forwards a turn.
let tick=0
const activeUnits=[]
function physics(dt){
 time+=dt;tipTime-=dt;rest=max(0,rest-dt);shake=max(0,shake-dt)
 spellStep(dt)
 for(const shot of shots){
  shot.t+=dt
  if(shot.t>=shot.duration)impact(shot)
 }
 shots=shots.filter(s=>s.t<s.duration)
 const h=player.h
 let u=stick.u+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))
 let v=stick.v+Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))
 let d=hypot(u,v),speed=5.25
 let wants=dashId!==null||keys.has('Space')
 if(wants&&!run&&energy>.18)battleAudio.play('dash',.53,.55)
 run=wants&&energy>(run?0:.18)
 energy=clamp(energy+(run?-.32:wants?0:.19)*dt,0,1)
 if(run)speed=9.7
 if(player.sanctuary>time)speed*=1.18
 marching=d>.08
 if(marching&&first){first=false;startTime=time;for(const g of groups)g.castReady+=time;hint('红圈蓄满前冲刺躲避 · 脱战复活',3)}
 const crowded=visibleUnits.length>300,dense=visibleUnits.length>150,packed=nearby>6||visibleUnits.length>260
 nearby=0
 tick++;activeUnits.length=0
 const cameraX=max(21,(span||16)*.5+10),cameraZ=max(22,cam.top/tilt+10)
 for(const g of groups){
 g.far=g.id!==0&&(abs(g.h.x-h.x)>cameraX||abs(g.h.z-h.z)>cameraZ)
 g.elapsed+=dt
 g.step=0
 // In dense fights keep nearby heroes at 60 Hz; alternate outer formations.
 g.period=g.far?4:crowded&&g.id?(dist(g.h,h)>11?4:2):packed&&dist(g.h,h)>(dense?5.5:8)?2:1
 if((tick+g.id)&(g.period-1))continue
 g.step=g.elapsed;g.elapsed=0
 g.angels.length=0
 for(const member of g.members)if(member.role?.name==='大天使')g.angels.push(member)
 let leader=g.h
 if(g.id)plan(g,g.step)
 g.foes.length=0
 if(!first)for(const other of groups){
  if(g===other||abs(leader.x-other.h.x)>13)continue
  const range=(leader.x-other.h.x)**2+(leader.z-other.h.z)**2
  if(range<10.5**2)g.foes.push(other)
  if(!g.id&&range<13**2)nearby++
 }
 if(!g.id)march(g,u/max(1,d),v/max(1,d),speed,dt)
 // A delay line traces the leader's actual path, retaining the bends.
 g.head=(g.head+31)&31
 const point=g.history[g.head]
 point[0]=leader.x;point[1]=leader.z
 for(const member of g.members)activeUnits.push(member)
 }
 for(const a of activeUnits){
 const dt=a.g.step
 if(a.hp<=0)continue
 if(a.egg&&time>a.hatchUntil)a.egg=null
 if(a.poison&&time>=a.poisonTick){
  if(time>a.poisonEnd){a.poison=null;a.egg=null}
  else{a.poisonTick=time+.5;hit(a.poison,a,a.egg?3.5:2);if(a.hp<=0)continue}
 }
 a.blessed=false
 for(const v of a.g.angels)if(v.hp>0&&dist(a,v)<4.6){a.blessed=true;break}
 a.charge=max(0,a.charge-dt);a.rushCD=max(0,a.rushCD-dt);a.cd=max(0,a.cd-dt)
 a.blink=max(0,a.blink-dt);a.pulse=max(0,a.pulse-dt);a.lock=max(0,a.lock-dt);a.spawn=max(0,a.spawn-dt)
 const hero=a.g.h,ours=!a.g.id,recall=ours?run:(time<a.g.escape||time<a.g.regroup),away=dist(hero,a)
 if(recall||away>(ours?8.3:7.5)||a.target?.hp<=0)a.target=null
 if(!recall&&a.g.foes.length&&a.lock<=0&&away<7.1){
 a.lock=rand(.09,.18)*(a.g.far?1.9:!ours&&a.g.foes.length>4?1.5:1);a.target=target(a,a.hero?2.2:a.range?7:ours?6.1:6)
 }
 let b=a.target
 if(b&&(dist(b,hero)>9.8||!a.g.foes.includes(b.g)))b=a.target=null
 if(a.role?.name==='牧师'&&a.silence<=time&&a.stun<=time&&!recall&&a.cd<=0&&(ours||!first)){
  let ally=null,lowest=.96
  for(const v of a.g.members){
   if(v.hp>0&&v.hp/v.maxhp<lowest&&dist(a,v)<5&&!shots.some(s=>s.heal&&s.b===v)){
    ally=v;lowest=v.hp/v.maxhp
   }
  }
  if(ally)shoot(a,ally,true)
 }
 if(!a.hero){
 // The leading edge can spot a threat even while the column is trailing.
 if(!b&&ours&&!recall&&away<5.8&&h.target&&dist(a,h.target)<8)b=a.target=h.target
 if(ours)escort(a,b,dt)
 else if(a.id%5===0&&!a.range&&!recall&&(!b||dist(hero,b)>3.4)){
 // Reserve a few shield carriers to intercept an attack on the commander.
 const g=a.g,side=a.id%2?1:-1
 steer(a,hero.vx+(hero.x+g.fx*1.6-g.fz*side-a.x)*4,
  hero.vz+(hero.z+g.fz*1.6+g.fx*side-a.z)*4,7.4,9,dt)
 }else if(b){
 let dx=b.x-a.x,dz=b.z-a.z,l=max(.01,hypot(dx,dz)),force=clamp((l-a.r-b.r-.06)*6,0,4.5)
 if(a.range){
  // Keep a firing line without straying too far from the leader.
  force=clamp((l-a.range*.76)*4,away>4.6?0:-3.4,5)
  steer(a,dx*force/l,dz*force/l,5,8,dt)
 }else{
 if((a.role.name==='枪兵'||a.role.name==='冠军骑士')&&l>2.4&&l<5.5&&a.rushCD<=0){
  a.charge=.67;a.rushCD=4
 }
 if(a.charge>0)force=11
 // Flow around a stalled front instead of pushing through its centre.
 let side=clamp(((a.z-hero.z)*dx-(a.x-hero.x)*dz)/l,-1,1)
 let flank=!a.charge&&l>1.3&&hypot(a.vx,a.vz)<3.5?3.95*side:0
 steer(a,(dx*force-dz*flank)/l,(dz*force+dx*flank)/l,a.charge?11:7.6,9,dt)
 }
 }else{
 a.charge=0
 let path=a.g.history,lag=Math.floor(a.trail*(recall?12:22)/a.g.period)
 let [x,z]=path[(a.g.head+lag)&31]
 let dx=x-a.x,dz=z-a.z,l=max(.01,hypot(dx,dz)),f=max(0,l-1.16)/l
 if(!recall&&a.g.mark){
  const offset=a.range?-.85:1.65
  dx+=a.g.fx*offset;dz+=a.g.fz*offset
  l=max(.01,hypot(dx,dz));f=max(0,l-1.05)/l
 }
 let push=recall?6.4:3.2
 let vx=dx*f*push+.12*sin(time*2.5+a.phase),vz=dz*f*push+.12*cos(time*2+a.phase)
 steer(a,vx,vz,recall?13.5:6.4,recall?9:5.8,dt)
 }
 }
 if(b)fight(a,b,dist(a,b))
 const pace=a.stun>time||a.root>time?0:a.slow>time?.45:a.g.sanctuary>time?1.18:1
 a.x+=a.vx*dt*pace;a.z+=a.vz*dt*pace
 }
 // Weighted circle contacts allow local compression, recoil and sliding.
 for(let rep=0;rep<(packed?2:3);rep++){
 if(!rep||rep===1&&!packed)rebuild()
 for(const a of activeUnits){
 if(rep>0&&(a.g.far||crowded&&a.g.period===4))continue
 // Only visit cells within one contact radius.
 const radius=a.r+.79,ix0=Math.floor((a.x-radius)/cell),ix1=Math.floor((a.x+radius)/cell)
 const iz0=Math.floor((a.z-radius)/cell),iz1=Math.floor((a.z+radius)/cell)
 for(let iz=iz0;iz<=iz1;iz++)for(let ix=ix0;ix<=ix1;ix++){
 const bucket=grid[8256+ix+128*iz]
 for(let b of bucket){
 if(a===b||a.id>b.id&&b.g.step&&(!rep||!(b.g.far||crowded&&b.g.period===4)))continue
 let dx=b.x-a.x,dz=b.z-a.z,r=a.r+b.r,l2=dx*dx+dz*dz
 if(l2>=r*r)continue
 let l=sqrt(l2)||.001,nx=dx/l,nz=dz/l
 const wa=a.hero?(a.g===b.g?0:.044):1,wb=b.hero?(a.g===b.g?0:.044):1,ratio=wa/(wa+wb)
 let corr=(r-l)*.92
 a.x-=nx*corr*ratio;a.z-=nz*corr*ratio;b.x+=nx*corr*(1-ratio);b.z+=nz*corr*(1-ratio)
 if(rep===0){
 let impulse=min(0,(b.vx-a.vx)*nx+(b.vz-a.vz)*nz)*.74
 a.vx+=nx*impulse*ratio;a.vz+=nz*impulse*ratio;b.vx-=nx*impulse*(1-ratio);b.vz-=nz*impulse*(1-ratio)
 }
 }
 }
 a.x=clamp(a.x,-R,R);a.z=clamp(a.z,-R,R)
 }
 }
 for(const a of activeUnits){
 if(a.g.far||abs(a.x-cx)>span*.5+5||abs(a.z-cz)>cam.top/tilt+6)continue
 let v=hypot(a.vx,a.vz);a.stride+=v*dt*3.25
 let angle=a.target?atan2(a.target.x-a.x,a.target.z-a.z):!a.g.id&&v<1.6?pi-player.heading:v>.25?atan2(a.vx,a.vz):a.yaw
 a.yaw+=atan2(sin(angle-a.yaw),cos(angle-a.yaw))*min(1,dt*14)
 }
 for(const a of units)if(a.hp<=0&&!a.hero){
  if(a.egg&&a.hatchUntil>=time)summon(a.egg,a.x,a.z,true)
  if(a.role.name==='火蜘蛛')detonations.push(a)
  if(dist(a,h)<16)burst(a,a.g.color)
  if(a.killer===player)collect(a)
  else if(a.killer)a.killer.reserve++
 }
 for(const g of groups){
  retainAlive(g.members)
  if(!g.id||g.h.hp>0)continue
  const killer=g.h.killer,ours=killer===player
  const assist=!ours&&time-g.tagged<3.5&&dist(g.h,h)<12
  if(!ours&&killer.h.hp>0){
   killer.kills++
   killer.tier=min(6,killer.tier+1)
   if(killer.h.hp<killer.h.maxhp*.7||killer.members.length<15)killer.regroup=time+1.55
  }
  if(ours)player.kills++
  if(assist)player.assists++
  for(const a of g.members){
   a.hp=0
   if(ours)collect(a)
   else killer.reserve++
   if(dist(a,h)<16)burst(a,g.color,2)
  }
  if(assist)collect(g.h)
  defeated++
  feed.unshift({text:killer.name+'  击破  '+g.name+(assist?'  ·  助攻':''),bg:killer.bg,end:time+3.8})
  feed.length=min(2,feed.length)
  if(ours||assist){pop(g.h,ours?'击破！':'助攻 +1 魂','#ffe782');shake=.14}
 }
 if(h.hp<=0||groups.length!==teamCount-defeated)groups=groups.filter(g=>g.h.hp>0)
 retainAlive(units)
 if(h.hp<=0){finish(false);return}
 if(!first)growth.remaining=max(0,growth.remaining-dt)
 if(groups.length===1){conquer();return}
 if(!growth.remaining){finish(true);return}
 if(earned>=thresholds[level]&&time>=growth.nextOffer){upgrade();return}
 if(growth.auto&&!rest&&souls&&available())revive()
 if(rest===0){h.hp=min(h.maxhp,h.hp+4*dt)}
 if(wisps.length){
  const before=wisps.length
  wisps=wisps.filter(w=>time-w.start-w.delay<.64)
  if(wisps.length<before)lastArrival=time
 }
 for(let p of sparks){p.t+=dt;p.x+=p.dx*dt;p.z+=p.dz*dt;p.h+=p.v*dt;p.v-=12*dt}
 sparks=sparks.filter(p=>p.t<.46&&p.h>0)
 for(let p of labels)p.t+=dt;labels=labels.filter(p=>p.t<1.4)
}
function drawUnit(a,compact){
 let hero=a.hero,ours=a.g.id===0,x=a.x,z=a.z,y=a.yaw,s=(hero?1.57:a.elite?1.16:1)*(1-a.spawn*1.6),speed=min(1,hypot(a.vx,a.vz)/3)
 let h=.04+.106*abs(sin(a.stride))*speed+.014*sin(time*3+a.phase),atk=sin(pi*a.pulse/.23)
 let color=a.blink>.06?0xfff5cb:a.stun>time?0xb3edff:a.g.color,dark=a.g.dark
 if(visibleUnits.length<300||hero||ours)dots(null,x+.106,.025,z-.06,s*.96,.019,s*.81)
 if(a.shield>0||a.root>time||a.poisonEnd>time)rings(a.shield?0xffda68:a.root>time?0x45ffa3:0xe076ff,x,.05,z,.52,1,.52)
 if(hero){
 rings(ours?0xffe16a:a.g.color,x,.038,z,.95,1,.95)
 rings(ours?0x166eff:dark,x,.04,z,.82,1,.82)
 }
 if(visibleUnits.length>300&&!hero&&!ours){
  blocks(color,x,h+.5*s,z,.66*s,.95*s,.63*s,y)
  blocks(a.role.color,x,h+.99*s,z,.44*s,.07*s,.42*s,y)
  return
 }
 const f=sin(y),c=cos(y)
 function part(k,side,up,forward,w,b,d,tilt=0){
 let reach=forward+.125*atk
 const drawPart=up===.745||hero&&up===.386?helmets:blocks
 drawPart(k,x+(side*c+reach*f)*s,h+up*s,z+(reach*c-side*f)*s,w*s,b*s,d*s,y,tilt)
 }
 if(a.sheep>time&&a.stun>time){
  part(0xfff6e6,0,.48,0,.78,.68,.8)
  part(0x4d4052,0,.58,.41,.44,.42,.34)
  for(const j of [-1,1])part(0x554454,j*.22,.13,0,.15,.25,.38)
  return
 }
 if(hero&&visibleUnits.length>170&&!ours){
  part(dark,0,.23,0,.59,.43,.46)
  part(color,0,.69,0,.77,.66,.74)
  part(0x182139,0,.74,.37,.6,.16,.05)
  part(gold,0,1.04,0,.77,.2,.74)
  for(const j of [-1,1])part(gold,j*.29,1.22,0,.17,.29,.58)
  return
 }
 if(hero){
  const id=a.g.champion
  commander(a,id,s,h,atk,speed)
  return
 }
 if(compact&&visibleUnits.length>150&&!ours){
  part(color,0,.51,0,.66,.91,.61)
  part(dark,0,.73,.31,.55,.17,.06)
  part(a.role.color,0,1,0,.41,.08,.38)
  return
 }
 if(compact){
  const accent=a.elite?0xffcf27:a.role.color
  part(dark,0,.17,0,.47,.31,.41)
  part(color,0,.61,0,.65,.76,.58)
  part(0x132435,0,.72,.283,.49,.14,.051)
  part(accent,0,1,-.03,.44,.08,.43)
  if(a.range)part(accent,.31,.64,.28,.14,.66,.13)
  else part(0xfaf1d7,.29,.5,.49+atk*.32,.11,.12,.76)
  if(a.role.name==='牧师')part(0xffffff,0,1.056,0,.12,.05,.42)
  if(a.blessed)rings(0xffe586,x,.05,z,.46,1,.46)
  return
 }
 for(let j of [-1,1])part(dark,j*.142,.106,j*.146*sin(a.stride)*speed,.195,.18,.24)
 part(color,0,.386,0,.57,.5,.5)
 part(a.elite?0xffb31d:ours?0xb3dbff:dark,0,.55,.01,.63,.09,.55)
 part(color,0,.745,0,.64,.398,.583)
 part(0x132435,0,.723,.281,.51,.158,.053)
 for(let j of [-1,1])part(0xfff0cd,j*.124,.736,.313,.071,.074,.025)
 const capColor=a.role.color
 part(a.elite?0xffcb21:color,0,.94,-.035,.67,.15,.61)
 part(capColor,0,1.018,-.035,.43,.07,.41)
 if(a.blessed)rings(0xffe586,x,.05,z,.46,1,.46)
 if(a.charge>0)chips(capColor,x-f*.52,.17,z-c*.52,.32,.045,1.12,y)
 if(a.role.name==='大天使')for(const j of [-1,1])part(0xfff8da,j*.42,.78,-.2,.22,.67,.19,-j*.52)
 if(a.role?.name==='牧师'){
  part(0xffffff,0,1.072,-.035,.115,.06,.41)
  part(0xffffff,0,1.072,-.035,.41,.06,.115)
 }
 if(a.range){
  if(a.kind===1){
   part(0x69422a,0,.48,.42,.115,.12,.68)
   part(gold,0,.49,.6,.87,.1,.1)
  }else{
   part(0x744831,.36,.53,.24,.09,.97,.09)
   part(capColor,.36,1.05,.24,.26,.26,.26)
  }
  return
 }
 if(a.role.name==='枪兵'||a.role.name==='冠军骑士'){
  part(dark,-.29,.44,.39,.5,.66,.13)
  part(capColor,-.29,.44,.46,.36,.49,.06)
  part(0x714325,.32,.52,.4,.085,.09,1.35)
  part(0xfff5da,.32,.52,1.08,.145,.15,.29)
  return
 }
 if(a.pulse>.1)chips(0xc1faff,x+f*1.6,.44,z+c*1.6,.24,.09,2.9,y)
 part(0xf5f5ea,-.3,.366,.18,.134,.413,.396)
 part(dark,-.369,.366,.18,.065,.31,.29)
 part(0x60463d,.303,.4,.206,.124,.16,.163)
 let l=.29+atk*.55,up=.51+atk*.08
 part(0xf2f7ff,.334,up,l,.103,.127,.565)
 part(gold,.334,up,l-.225,.17,.22,.069)
 if(a.pulse>.08)chips(0xfff3b3,x+f*.88*s,.55*s,z+c*.88*s,.66*s,.064,.07,y+atk)
}
function badge(x,y,msg,bg,color='#fff',r=12){
 ctx.font='bold '+r+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle'
 let w=ctx.measureText(msg).width+17
 ctx.fillStyle=bg;ctx.beginPath();ctx.roundRect(x-w/2,y-11,w,22,11);ctx.fill()
 ctx.fillStyle=color;ctx.fillText(msg,x,y)
}
const radar=$('radar').getContext('2d')
let radarTime=-1
function drawRadar(){
 if(!stop&&time>=radarTime&&time-radarTime<.08)return
 radarTime=time
 radar.clearRect(0,0,160,160)
 radar.strokeStyle='#98dec42b';radar.lineWidth=2
 for(let i=40;i<160;i+=40){
  radar.beginPath();radar.moveTo(i,0);radar.lineTo(i,160);radar.moveTo(0,i);radar.lineTo(160,i);radar.stroke()
 }
 for(let i=groups.length-1;i>=0;i--){
  const g=groups[i],x=80+g.h.x*68/R,y=80+g.h.z*68/R
  if(time-g.lastFight<.75){
   radar.strokeStyle='#ffcf63';radar.lineWidth=3
   radar.beginPath();radar.arc(x,y,10+sin(time*9)*3,0,tau);radar.stroke()
  }
  radar.fillStyle=g.id?'#'+g.color.toString(16).padStart(6,'0'):'#6ccfff'
  radar.lineWidth=g.id?2:4;radar.strokeStyle=g.id?'#eeeeee':'#ffde59'
  radar.beginPath()
  if(g.id)radar.arc(x,y,4.5,0,tau)
  else{radar.moveTo(x,y-12);radar.lineTo(x+11,y);radar.lineTo(x,y+12);radar.lineTo(x-11,y);radar.closePath()}
  radar.fill();radar.stroke()
 }
}
function overlay(){
 drawRadar()
 ctx.clearRect(0,0,W,H)
 const change=(o,s)=>{if(o.textContent!==s)o.textContent=s}
 drawSpells(change)
 drawWarnings()
 if(marching&&!stop){
 let v=atan2(player.h.vx,-player.h.vz),[x,y]=project(player.h.x,player.h.z)
 ctx.save();ctx.translate(x,y);ctx.rotate(v)
 ctx.fillStyle=run?'#ffe89c':'#ffffffdb'
 let L=2.25*pixel
 ctx.beginPath();ctx.moveTo(0,-L-11);ctx.lineTo(9,-L+3);ctx.lineTo(0,-L);ctx.lineTo(-9,-L+3);ctx.fill();ctx.restore()
 }
 const names=[]
 const crowded=visibleUnits.length>110
 for(const a of visibleUnits){
 if(!a.hero&&crowded&&(a.g.id||a.hp>a.maxhp*.4))continue
 if(!a.hero&&(a.hp===a.maxhp||a.blink<=0&&a.cd<=0))continue
 let [x,y]=project(a.x,a.z,a.hero?3.25:1.22)
 if(x<-1||x>W+1||y<0||y>H)continue
 let w=a.hero?55:max(12,pixel*.54)
 ctx.fillStyle='#182935';ctx.fillRect(x-w/2-1,y-1,w+2,a.hero?7:5)
 ctx.fillStyle=a.g.id?'#ffb66a':'#50edb1';ctx.fillRect(x-w/2,y,w*max(0,a.hp)/a.maxhp,a.hero?5:3)
 if(a.hero&&a.g.id&&y>(tipTime>0?207:174)&&y<H-130){
  const bx=clamp(x,40,W-40)
  if(!names.some(n=>abs(n.x-bx)<105&&abs(n.y-y)<33)){
   names.push({x:bx,y})
   const tactic=!first&&!crowded?' · '+a.g.order:''
   badge(clamp(bx,59,W-59),y-16,a.g.name+' '+(a.g.members.length-1)+tactic,a.g.bg,'#fff',11)
  }
 }
 if(a.hero&&!a.g.id&&first)badge(x,y-16,'你','#14385c')
 }
 const used=[]
 for(let g of groups.slice(1).sort((a,b)=>dist(a.h,player.h)-dist(b.h,player.h))){
 if(used.length>=6)break
 let [x,y]=project(g.h.x,g.h.z,1.8),dx=x-W/2,dy=y-H/2
 let top=H<500?90:183,low=H<500?130:192
 let k=max(abs(dx)/(W/2-35),abs(dy)/(H/2-(dy<0?top:low)))
 if(k<=1||abs(dx)<W/2-8&&y>115&&y<H-130||abs(dx)<W/2-20&&dy>0&&dy<H/2-low+50)continue
 x=W/2+dx/k;y=H/2+dy/k
 if(used.some(p=>hypot(p[0]-x,p[1]-y)<47)||names.some(n=>abs(n.x-x)<62&&abs(n.y-16-y)<38))continue
 used.push([x,y]);ctx.save();ctx.translate(x,y);ctx.rotate(atan2(dy,dx));ctx.beginPath();ctx.moveTo(24,0);ctx.lineTo(13,-7);ctx.lineTo(13,7);ctx.fillStyle=g.bg;ctx.fill();ctx.restore();badge(x,y,String(g.members.length-1),g.bg)
 }
 for(let p of labels){let [x,y]=project(p.x,p.z,2.8+p.t);badge(x,y,p.text,'#142d3b',p.color,15)}
 change($('count'),(player.members.length-1)+' / '+cap);change($('score'),groups.length+' / '+teamCount)
 for(let i=0;i<feed.length;i++)if(feed[i].end>time){
  const msg=feed[i]
  badge(W/2,(H<500?63:tipTime>0?212:172)+i*25,msg.text,msg.bg,'#fff',12)
 }
 let pct=round(100*max(0,player.h.hp)/player.h.maxhp)+'%';change($('hp'),pct);$('life').firstChild.style.width=pct
 change($('dash').lastChild,run?'收队中':energy<.995?round(energy*100)+'%':'按住收队')
 $('dash').classList.toggle('on',run)
 const mix=$('mix'),nums=counts(player),key=nums.join(',')
 if(mix.dataset.key!==key){
  mix.dataset.key=key
  mix.innerHTML=nums.map((n,i)=>n?'<i style="flex:'+n+';background:#'+roles[i].color.toString(16).padStart(6,'0')+'"></i>':'').join('')
 }
 change($('soulCount'),String(souls))
 $('wallet').classList.toggle('gain',time-lastGain<.5)
 if(wisps.length||time-lastGain<1.3)drawSouls()
 growthUI();updateRaise(change);showRevival()
 $('hint').style.opacity=tipTime>0?1:0
}
const visibleUnits=[]
let compact=false
function draw(dt){
 let h=player.h
 let k=1-Math.exp(-dt*7)
 cx+=(h.x+h.vx*.18-cx)*k;cz+=(h.z+h.vz*.18-cz)*k
 zoom+=(1+min(.35,nearby*.12)+max(0,player.members.length-17)*.009-zoom)*dt*2
 span=max(15*W/H,15.6)*zoom;pixel=W/span
 cam.left=-span/2;cam.right=span/2;cam.top=H/pixel/2;cam.bottom=-cam.top
 cam.position.set(cx+rand(-shake,shake)*.38,tilt*58,cz+rise*58)
 cam.rotation.x=-Math.asin(tilt);cam.updateProjectionMatrix()
 cullScenery()
 dynamic.forEach(a=>a.reset())
 visibleUnits.length=0
 const viewX=span*.5+1.7,viewZ=cam.top/tilt+3
 for(const a of units)if(abs(a.x-cx)<viewX&&abs(a.z-cz)<viewZ)visibleUnits.push(a)
 // Separate thresholds stop models flickering as troops cross the viewport.
 const threshold=quality<=1.25?64:90
 compact=visibleUnits.length>(compact?threshold-14:threshold)
 for(const a of visibleUnits)drawUnit(a,compact)
 for(const s of pets){
  if(abs(s.x-cx)>viewX||abs(s.z-cz)>viewZ)continue
  const r=s.spider?.42:.65
  blocks(s.spider?0xe27afb:0xcad7ee,s.x,.4,s.z,r,r,r,time*3)
  if(s.spider)for(let j=0;j<3;j++)blocks(0x43134f,s.x,.32,s.z,.85,.1,.095,(j-1)*.65)
  rings(s.a.g.color,s.x,.08,s.z,r,1,r)
 }
 for(const {a,b,x,z,t,duration,heal} of shots){
  if(abs(x-cx)>viewX+8||abs(z-cz)>viewZ+8)continue
  const k=t/duration,u=x+(b.x-x)*k,v=z+(b.z-z)*k,h=.85+sin(k*pi)*.67
  const color=heal?0x45ff9c:a.role.name==='法师'?0xff6614:a.role.color
  const y=atan2(b.x-x,b.z-z),w=a.role.name==='法师'?.34:.2
  chips(color,u,h,v,w,w,.54,y)
  chips(0xffffe8,u+sin(y)*.22,h,v+cos(y)*.22,.12,.12,.22,y)
  if(heal)chips(color,u,h,v,.52,.13,.13,y)
 }
 for(let p of sparks){
 if(abs(p.x-cx)>viewX||abs(p.z-cz)>viewZ)continue
 let w=.16*(1-p.t/.48);chips(p.color,p.x,p.h,p.z,w,w*1.56,w,p.t*8,p.t*11)
 }
 dynamic.forEach(a=>a.send());renderer.render(scene,cam);overlay()
}
let last=0,acc=0
function frame(t){
 battleAudio.mix()
 const elapsed=t-last
 if(wasPlaying&&!stop&&elapsed>0){
  while(frameSamples&&(frameSum+elapsed>3000||frameSamples===frameTimes.length)){
   frameSum-=frameTimes[frameIndex]
   frameIndex=(frameIndex+1)%frameTimes.length
   frameSamples--
  }
  frameTimes[(frameIndex+frameSamples)%frameTimes.length]=elapsed
  frameSum+=elapsed;frameSamples++
 }
 wasPlaying=!stop
 let dt=min(.08,elapsed*.001);last=t
 if(!stop){acc+=dt;while(acc>=1/60&&!stop){physics(1/60);acc-=1/60}}
 if(!stop&&dt>0&&time>1){
  sampleTime+=dt;samples++
  if(elapsed>23)slowFrames++
  if(sampleTime>=1){
   const struggling=slowFrames>samples*.1
   stable=slowFrames===0&&visibleUnits.length<80?stable+1:0
   const next=clamp(quality+(struggling?-.25:stable>=6?.25:0),touch?.85:1,maxQuality)
   if(next!==quality){quality=next;resizeWorld();stable=0}
   sampleTime=0;slowFrames=0;samples=0
  }
 }
 if(!stop||dirty){draw(dt);dirty=false}
 requestAnimationFrame(frame)
}
reset();selectHero();requestAnimationFrame(frame)
