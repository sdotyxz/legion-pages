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
const terrain=batch(tile,lit,9000),pines=batch(cone,lit,1000),stones=batch(rock,lit,720),shadows=batch(disc,shadow,720),woods=batch(box,lit,390)
const blocks=batch(tile,lit,4800),helmets=batch(box,lit,240),dots=batch(disc,shadow,480),rings=batch(ring,flat,520),chips=batch(tile,flat,1200)
const dynamic=[blocks,helmets,dots,rings,chips]
const R=58
let seed=142;function rng(){seed=seed*16807%2147483647;return seed/2147483647}
function world(){
 terrain(0x82b993,0,-.36,0,120,.7,120)
 for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++)terrain([0x87bb94,0x8dbf98,0x8abc96][Math.floor(rng()*3)],i*5.6,-.036,j*5.6,5.601,.07,5.601)
 for(let i=0;i<460;i++){
 let x=rng()*114-57,z=rng()*114-57
 for(let j=0;j<4;j++){
 let a=x+rng()*.95,b=z+rng()*.73
 terrain(i%3?0x71a966:0x649d62,a,.11,b,.084,.28,.11,0,.54)
 terrain(i%3?0x92b865:0xffd565,a-.071,.252,b,.125,.109,.113)
 }
 }
 for(let i=0;i<2680;i++){
 const x=rng()*118-59,z=rng()*118-59
 terrain(rng()<.52?0x7eae87:0xaacc9c,x,.005,z,.13+rng()*.39,.01,.09+rng()*.2,rng()*.6)
 if(i%4===0)terrain(i%12?0xe6efa5:0xffebb6,x+.13,.05,z,.095,.11,.1)
 }
 for(let j=0;j<4;j++)for(let i=0;i<80;i++){
 let t=i*1.485-59,rx=cos(j*pi/2),rz=sin(j*pi/2),d=59+rng()*.62,x=t*rx-d*rz,z=t*rz+d*rx;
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
 while(clusters.length<48){
  const x=rng()*110-55,z=rng()*110-55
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
 return {batch,count:m.count,matrices:m.instanceMatrix.array.slice(),colors:m.instanceColor?.array.slice()}
})
let lastCell=''
function cullScenery(){
 const x=round(cx/4)*4,z=round(cz/4)*4,w=Math.ceil(span/8)*4+3,h=Math.ceil(cam.top/tilt/4)*4+6
 const cellKey=[x,z,w,h].join()
 if(lastCell===cellKey)return
 lastCell=cellKey
 for(const {batch,count,matrices,colors} of scenery){
  const mesh=batch.mesh
  batch.reset()
  for(let i=0;i<count;i++){
   const j=i*16
   if(!(batch===terrain&&i===0)&&(abs(matrices[j+12]-x)>w+abs(matrices[j])||abs(matrices[j+14]-z)>h+abs(matrices[j+10])))continue
   const n=mesh.count++
   for(let k=0;k<16;k++)mesh.instanceMatrix.array[n*16+k]=matrices[j+k]
   if(colors)for(let k=0;k<3;k++)mesh.instanceColor.array[n*3+k]=colors[i*3+k]
  }
  batch.send()
 }
}
const gold=0xffc33a
let player,groups,units,sparks,labels,souls,earned,defeated,attack,cap,time,clock,rest,energy,stop,mode,tipTime,level,first,serial=0,marching,shake=0;
let saved=0;try{saved=Number(localStorage.getItem('legion-guards-1'))||0}catch{}
const keys=new Set(),stick={id:null,x:0,y:0,u:0,v:0};let dashId=null,run=false
function hint(t,d=2){$('hint').textContent=t;tipTime=d}
function pop(a,text,color='#fff'){labels.push({x:a.x,z:a.z,text,color,t:0})}
function burst(a,color,n=6){
 if(abs(a.x-cx)>span*.5+4||abs(a.z-cz)>cam.top/tilt+4)return
 for(let i=0;i<n;i++){let q=rand(0,tau),v=rand(.9,3.4);sparks.push({x:a.x,z:a.z,h:.48,dx:v*cos(q),dz:v*sin(q),v:rand(1.1,3.7),color,t:0})}
}
// Role order also drives the roster, the spawn mix and helmet colours.
const milestones=[4,9]
const roles=[
 {name:'枪兵',desc:'持盾冲锋，击退前排',color:0x75ccff,hp:1.24,weight:7},
 {name:'猎弩',desc:'保持距离，弩箭狙击',color:0xffb530,hp:.73,weight:4,range:6},
 {name:'牧师',desc:'优先治疗伤兵，空闲发射光球',color:0x37edaa,hp:.78,weight:2,range:5},
 {name:'十字军',desc:'剑气贯穿一列敌人',color:0xf2f6ff,hp:1.12,weight:2},
 {name:'法师',desc:'爆裂火球，轰击密集敌群',color:0xc281ff,hp:.66,weight:1,range:5.6},
 {name:'冠军骑士',desc:'重甲冲锋，震退周围敌人',color:0xff794f,hp:1.52,weight:3,unlock:milestones[0]},
 {name:'大天使',desc:'附近友军伤害提升 25%，不叠加',color:0xffed74,hp:1.12,weight:1,unlock:milestones[1],range:4.8}
]
let focus=-1,shots=[]
const unlocked=(r,wins)=>wins>=(r.unlock||0)
function counts(g){
 const result=roles.map(()=>0)
 for(const a of g.members)if(!a.hero)result[a.kind]++
 return result
}
function recruit(g){
 if(!g.id&&focus>=0)return focus
 const wins=g.id?(g.tier>=5?milestones[1]:g.tier>=3?milestones[0]:0):defeated,nums=counts(g)
 let best=-1,index=0
 roles.forEach((r,i)=>{
  const score=r.weight/(nums[i]+.5)
  if(unlocked(r,wins)&&score>best){best=score;index=i}
 })
 return index
}
function roster(){
 if(stop)return
 const nums=counts(player)
 show('军团编队','厚甲在前，将军居中，远程与治疗在后。选择复活时补充的兵种。1 魂补 1 人。',[])
 const card=document.querySelector('article')
 function row(i,title,desc,color,locked=false){
  const b=document.createElement('button')
  b.className='choice';b.disabled=locked
  b.setAttribute('aria-pressed',String(focus===i))
  b.innerHTML='<i style="background:'+color+'"></i><span>'+title+'<small>'+desc+'</small></span><strong>'+(locked?'剩 '+(teamCount-roles[i].unlock)+' 队':i<0?'自动':nums[i]+' 人')+'</strong>'
  b.onclick=()=>{focus=i;close();hint('复活补兵 · '+(roles[i]?.name||'均衡混编'))}
  card.appendChild(b)
 }
 function close(){stop=false;$('modal').hidden=true}
 row(-1,'均衡混编','根据现有阵容，优先补齐缺口','linear-gradient(135deg,#75ccff 50%,#37edaa 50%)')
 roles.forEach((r,i)=>row(i,r.name,r.desc,'#'+r.color.toString(16).padStart(6,'0'),!unlocked(r,defeated)))
 let back=document.createElement('button');back.textContent='返回战场';back.onclick=close;card.appendChild(back)
 card.scrollTop=0
}
$('roster').onclick=roster

function make(g,x,z,hero=false){
 let maxhp=hero?(g.id===0?220:131+g.tier*6):(g.id?31+g.tier:41)
 const kind=hero?-1:recruit(g),role=roles[kind]
 if(role)maxhp=round(maxhp*role.hp)
 let a={g,x,z,kind,range:role?.range||0,charge:0,rushCD:0,id:serial++,hero,hp:maxhp,maxhp,r:hero?.79:.433,vx:0,vz:0,yaw:g.id?pi:0,cd:rand(.05,.45),pulse:0,blink:0,phase:rand(0,tau),target:null,lock:0,trail:rand(.25,1),stride:0,spawn:0,blessed:false,killer:null,guard:false,screen:false,lane:0,depth:0,rushUntil:0,delay:0}
 units.push(a);g.members.push(a);return a
}
function army(id,x,z,n){
 const [name,color,bg]=banners[id]
 const g={id,tier:id?(id-1)%6+1:0,name,color,bg,dark:parseInt(bg.slice(1),16),members:[],history:Array.from({length:32},()=>[x,z]),head:0,angels:[],foes:[],side:Math.random()<.5?-1:1,
  escape:0,regroup:0,nextEscape:0,reserve:0,refill:0,tagged:-10,lastFight:-10,kills:0,assists:0}
 g.h=make(g,x,z,true);groups.push(g)
 for(let i=0;i<n;i++){let q=i*2.4,r=1.25+.23*sqrt(i)+.043*i;make(g,x+r*cos(q),z+r*sin(q))}
 if(!id){g.heading=0;deploy(g,true)}
 return g
}
// Award immediately. The flight is cosmetic, including when an upgrade pauses play.
let wisps=[],chainGain=0,lastGain=-10,lastArrival=-10
function collect(a){
 souls++;earned++
 chainGain=time-lastGain<1.15?chainGain+1:1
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
function reset(){
 frameIndex=frameSamples=frameSum=0;wasPlaying=false
 startTime=0;feed=[];nearby=0
 wisps=[];chainGain=0;lastGain=lastArrival=-10
 focus=-1;shots=[];revival=null;readyLast=false
 units=[];groups=[];sparks=[];labels=[];souls=earned=defeated=0;cap=28;attack=1;level=0;energy=1;rest=0;time=0;stop=false;mode='play';first=true;zoom=1;shake=0
 player=army(0,0,6,16+min(10,saved*2));cx=0;cz=6
 ;[[-5,-3,13],[5,-3,14],[-21,6,17],[-16,21,18],[18,-20,20],[22,-6,21],
   [-46,-38,17],[-30,-45,18],[26,-44,19],[45,-34,17],
   [-45,26,19],[-35,44,18],[24,40,20],[44,30,19]].forEach(([x,z,n],i)=>army(i+1,x,z,n))
 $('modal').hidden=true;hint('前排开路 · 将军居中 · 远程殿后',7)
}
function release(){
 stick.id=dashId=null;stick.u=stick.v=0;keys.clear();$('stick').removeAttribute('style');$('knob').style.transform='';$('dash').className=''
}
function show(title,line,buttons){
 dirty=true;stop=true;release();let card=document.querySelector('article')
 card.replaceChildren();card.innerHTML='<small>LEGION　/　军团远征</small><h2>'+title+'</h2><p>'+line+'</p>'
 for(let [msg,fn] of buttons){let b=document.createElement('button');b.textContent=msg;b.onclick=()=>{stop=false;$('modal').hidden=true;fn()};card.appendChild(b)}
 $('modal').hidden=false
}
// Three seconds of uncapped frame intervals from the device running this match.
const frameTimes=new Float64Array(1024)
let frameIndex=0,frameSamples=0,frameSum=0,wasPlaying=false
function frameReport(){
 if(frameSum<500)return ''
 return '<br>最近 '+(frameSum/1000).toFixed(1)+' 秒 · 平均 '+round(frameSamples*1000/frameSum)+' 帧/秒 · 场上 '+units.length+' 人'
}
function pause(){
 if(stop)return
 show('暂停','拖动军团行进，厚甲开路，将军居中，远程与牧师殿后。松手自动朝向附近敌人。按住冲刺会停火召回全队，脱战后可边移动边点复活补兵。14 支 AI 军团也会相互厮杀。地图上金边菱形是你，闪圈代表交战。击杀士兵得灵魂，助攻击破英雄得 1 魂。剩 11 队和 6 队时强化，存活到最后获胜。<br>电脑可用 WASD / 方向键移动，空格冲刺，R 复活。<br>常驻老兵 +'+min(10,saved*2)+'　攻击 +'+round(100*(attack-1))+'%'+frameReport(),[['继续战斗',()=>{}],['重新开局',reset]])
}
function finish(win){
 mode='over';if(player.kills||player.assists||win){saved=min(5,saved+1);try{localStorage.setItem('legion-guards-1',saved)}catch{}}
 show(win?'全岛第一':'本局第 '+min(teamCount,groups.length+1)+' 名','击破 '+player.kills+' 队 · 助攻 '+player.assists+' 次 · 收集 '+earned+' 魂。<br>击破、助攻或获胜可留下 2 名老兵。下轮以 '+(16+saved*2)+' 名士兵开局。',[['再次出征',reset]])
}
function upgrade(){
 level++;let heal=()=>{for(let a of player.members)a.hp=min(a.maxhp,a.hp+a.maxhp*.24);hint('全军恢复 24% 生命',1.5)}
 show('还剩 '+groups.length+' 支军团','解锁'+(level===1?'冠军骑士':'大天使')+'，可在兵种中指定补充。<br>选一项本轮强化。全军同时恢复 24% 生命。<br>现有 '+souls+' 个灵魂，回到战场后点「复活」补兵。',[['扩编　人口上限 '+cap+' → '+(cap+12),()=>{cap+=12;heal()}],['磨砺　全军攻击 +30%',()=>{attack+=.3;heal()}]])
}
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
 const main=ready?'复活 +'+n:full?'已满员':busy?'交战中':'复活'
 const sub=full?souls+' 魂待用':busy?souls+' 魂 · 待脱战':ready?(roles[focus]?.name||'均衡混编'):'缺少灵魂'
 change(el.querySelector('b'),main);change(el.querySelector('small'),sub)
 change(el.querySelector('em'),souls+' 魂 · 可复活 '+n+' 人')
 const tag=main+'，'+sub
 if(el.getAttribute('aria-label')!==tag){el.setAttribute('aria-label',tag);el.setAttribute('aria-disabled',String(!ready))}
 if(ready&&!readyLast&&!stop)hint('已脱战 · 点击右下角复活',2.4)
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
 if(player.members.length>cap)return hint('兵力已满，下次升级可选扩编')
 if(rest>0)return hint('仍在交战，按住冲刺拉开距离')
 if(!souls)return hint('击杀其他军团的士兵可收集灵魂')
 let n=available()
 if(n<=0)return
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
 souls-=n;hint('军团兵力  '+(player.members.length-1-n)+' → '+(player.members.length-1)+'  人',1.85)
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
addEventListener('keydown',e=>{if(e.repeat)return;if(e.code==='Escape'){if(!stop)pause();else if(document.querySelector('article h2')?.textContent==='暂停')document.querySelector('article button').click();return}if(stop)return;keys.add(e.code);if(e.code==='KeyR')revive();if(e.code==='Space')e.preventDefault()})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{release();if(!stop&&!first)pause()})
addEventListener('contextmenu',e=>e.preventDefault())
// Fixed timestep. Each unit steers independently. Only occupied cells are visited.
// A bounded grid avoids clearing every cell visited since the start.
const cell=2.5,grid=Array.from({length:64*64},()=>[]),occupied=[]
function rebuild(){
 for(const bucket of occupied)bucket.length=0
 occupied.length=0
 for(const a of units){
  const bucket=grid[2080+Math.floor(a.x/cell)+Math.floor(a.z/cell)*64]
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
 ['暮光',0x6054d6,'#383683'],['霜叶',0xff785c,'#ac3524']
]
const teamCount=banners.length
let startTime=0,feed=[],nearby=0
function plan(g,dt){
 const h=g.h
 if(first){steer(h,0,0,1,8,dt);return}
 const age=time-startTime
 if(!g.mark||g.mark.h.hp<=0||time>=g.think){
  g.think=time+rand(.55,.98)
  let best=Infinity
  for(const other of groups){
   if(other===g||other.h.hp<=0)continue
   const d=dist(h,other.h)
   const weakness=1-other.h.hp/other.h.maxhp
   const risk=clamp((other.members.length-g.members.length)*.24,-3,4)
   const opening=(age<3&&other.id===(g.id%2?g.id+1:g.id-1))?7:0
   const score=d+risk-weakness*6-(other===g.mark?3:0)-opening
    -(time-other.lastFight<2?g.id%2?4:1:0)+rand(-1,1)
   if(score<best){g.mark=other;best=score}
  }
  if(!g.mark)return
  if(time>g.nextEscape&&dist(h,g.mark.h)<6.5&&
    (h.hp<h.maxhp*.36||g.members.length<g.mark.members.length*.53)){
   g.escape=time+1.55;g.nextEscape=time+9;g.side*=-1
  }
 }
 if(!g.mark)return
 const b=g.mark.h,dx=b.x-h.x,dz=b.z-h.z,d=max(.01,hypot(dx,dz))
 const fleeing=time<g.escape||time<g.regroup
 const flank=g.side*(d<4?1.55:d<12?2.4:.7)
 let speed=3.1+g.id%3*.39
 if(fleeing)speed=6.6
 const standoff=g.id%2?2.45:3.55
 const drive=fleeing?-6:h.hp>h.maxhp*.55&&b.hp<b.maxhp*.31?4:clamp((d-standoff)*2,-2,speed)
 const edge=v=>clamp(v,5-R,R-5)-v
 const lead=d>5&&!fleeing?.23:0
 steer(h,(dx*drive-dz*flank)/d+edge(h.x)*2+b.vx*lead,
  (dz*drive+dx*flank)/d+edge(h.z)*2+b.vz*lead,speed,6,dt)
 if(time-g.lastFight>1.25){
  h.hp=min(h.maxhp,h.hp+4*dt)
  if(g.reserve>=2&&g.members.length<29&&time>g.refill){
   g.refill=time+.23;g.reserve-=2
   const recruit=make(g,h.x+rand(-1,1),h.z+rand(-1,1));recruit.spawn=.4
  }
 }
}
function target(a,limit){
 let best=null,d=limit
 for(const group of a.g.foes)for(const b of group.members){
  if(b.hp<=0)continue
  const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz
  if(l>limit*limit)continue
  const score=sqrt(l)+(b.hero&&group.members.length>2?.42:0)-(a.target===b?.28:0)
   -(group===a.g.mark?.3:0)-(b.hp<b.maxhp*.27?.46:0)
  if(score<d){best=b;d=score}
 }
 return best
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
 b.hp-=dmg*(a.g.id?(b.g.id?.74:1):attack)*(a.blessed?1.25:1)
 b.blink=.13
 power*=b.hero?.26:1
 b.vx+=power*(b.x-a.x)/d;b.vz+=power*(b.z-a.z)/d
 if(dist(b,player.h)<16)burst(b,0xffefad,3)
 if(b.hero&&!b.g.id)shake=.14
}
function shoot(a,b,heal=false){
 shots.push({a,b,heal,x:a.x,z:a.z,t:0,duration:.09+dist(a,b)*.037})
 a.cd=heal?1.18:a.kind===4?1.7:a.kind===1?1.05:.95
 a.pulse=.23
 if(!heal)engage(a,b)
}
function impact({a,b,heal}){
 if(heal){
  if(b.hp<=0)return
  b.hp=min(b.maxhp,b.hp+(a.g.id?6:10));burst(b,0x53ffad,6)
 }else if(a.kind===4){
  burst(b,0xff8025,12)
  for(const g of groups)if(g!==a.g&&dist(g.h,b)<12)for(const v of g.members)if(dist(v,b)<1.65)hit(a,v,a.g.id?5:8,1)
 }else hit(a,b,a.kind===1?(a.g.id?7:11):(a.g.id?3:5),.5)
}
function fight(a,b,d){
 if(!b||b.hp<=0||a.cd>0)return
 if(a.range){if(d<=a.range)shoot(a,b);return}
 if(d>a.r+b.r+(a.hero?.92:.4))return
 const ours=!a.g.id,charge=a.charge>0
 a.cd=(a.hero?.52:.68)+rand(-.07,.07);a.pulse=.23
 hit(a,b,(ours?(a.hero?15:8):(a.hero?9:5.5))*(charge?1.55:1),charge?7:2.2)
 if(a.kind===3||charge&&a.kind===5){
  const dx=(b.x-a.x)/max(d,.01),dz=(b.z-a.z)/max(d,.01)
  for(const g of groups)if(g!==a.g&&dist(g.h,b)<12)for(const v of g.members){
   if(v===b)continue
   const x=v.x-a.x,z=v.z-a.z,along=x*dx+z*dz
   if(charge?dist(b,v)<1.8:along>0&&along<3.25&&abs(x*dz-z*dx)<.64)hit(a,v,ours?6:4,charge?6:1)
  }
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
  rear.sort((a,b)=>(a.kind===2)-(b.kind===2)||b.hp-a.hp)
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
  line.sort((a,b)=>sign>0?b.maxhp-a.maxhp:(a.kind===2)-(b.kind===2)||b.range-a.range)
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
    if((a.kind===0||a.kind===5)&&d>2.4&&d<5.5&&a.rushCD<=0){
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
function physics(dt){
 time+=dt;tipTime-=dt;rest=max(0,rest-dt);shake=max(0,shake-dt)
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
 run=wants&&energy>(run?0:.18)
 energy=clamp(energy+(run?-.32:wants?0:.19)*dt,0,1)
 if(run)speed=9.7
 marching=d>.08
 if(marching&&first){first=false;startTime=time;hint('按住冲刺收队 · 脱战后复活',2)}
 nearby=0

 for(let g of groups){
 g.angels.length=0
 for(const member of g.members)if(member.kind===6)g.angels.push(member)
 let leader=g.h
 if(g.id)plan(g,dt)
 g.foes.length=0
 if(!first)for(const other of groups){
  if(g===other)continue
  const range=(leader.x-other.h.x)**2+(leader.z-other.h.z)**2
  if(range<10.5**2)g.foes.push(other)
  if(!g.id&&range<13**2)nearby++
 }
 if(!g.id)march(g,u/max(1,d),v/max(1,d),speed,dt)
 // A delay line traces the leader's actual path, retaining the bends.
 g.head=(g.head+31)&31
 const point=g.history[g.head]
 point[0]=leader.x;point[1]=leader.z
 }
 for(let a of units){
 if(a.hp<=0)continue
 a.blessed=false
 for(const v of a.g.angels)if(v.hp>0&&dist(a,v)<4.6){a.blessed=true;break}
 a.charge=max(0,a.charge-dt);a.rushCD=max(0,a.rushCD-dt);a.cd=max(0,a.cd-dt)
 a.blink=max(0,a.blink-dt);a.pulse=max(0,a.pulse-dt);a.lock=max(0,a.lock-dt);a.spawn=max(0,a.spawn-dt)
 const hero=a.g.h,ours=!a.g.id,recall=ours?run:(time<a.g.escape||time<a.g.regroup),away=dist(hero,a)
 if(recall||away>(ours?8.3:7.5)||a.target?.hp<=0)a.target=null
 if(!recall&&a.g.foes.length&&a.lock<=0&&away<7.1){
 a.lock=rand(.09,.18);a.target=target(a,a.hero?2.2:a.range?7:ours?6.1:4.4)
 }
 let b=a.target
 if(b&&(dist(b,hero)>9.8||!a.g.foes.includes(b.g)))b=a.target=null
 if(a.kind===2&&!recall&&a.cd<=0&&(ours||!first)){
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
 else if(b){
 let dx=b.x-a.x,dz=b.z-a.z,l=max(.01,hypot(dx,dz)),force=clamp((l-a.r-b.r-.06)*6,0,4.5)
 if(a.range){
  // Keep a firing line without straying too far from the leader.
  force=clamp((l-a.range*.76)*4,away>4.6?0:-3.4,5)
  steer(a,dx*force/l,dz*force/l,5,8,dt)
 }else{
 if((a.kind===0||a.kind===5)&&l>2.4&&l<5.5&&a.rushCD<=0){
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
 let path=a.g.history,lag=Math.floor(a.trail*(recall?12:22))
 let [x,z]=path[(a.g.head+lag)&31]
 let dx=x-a.x,dz=z-a.z,l=max(.01,hypot(dx,dz)),f=max(0,l-1.16)/l
 let push=recall?6.4:2.7
 let vx=dx*f*push+.12*sin(time*2.5+a.phase),vz=dz*f*push+.12*cos(time*2+a.phase)
 steer(a,vx,vz,recall?13.5:5.3,recall?9:5.8,dt)
 }
 }
 if(b)fight(a,b,dist(a,b))
 a.x+=a.vx*dt;a.z+=a.vz*dt
 }
 // Weighted circle contacts allow local compression, recoil and sliding.
 for(let rep=0;rep<3;rep++){
 if(rep<2)rebuild()
 for(let a of units){
 // Only visit cells within one contact radius.
 const radius=a.r+.79,ix0=Math.floor((a.x-radius)/cell),ix1=Math.floor((a.x+radius)/cell)
 const iz0=Math.floor((a.z-radius)/cell),iz1=Math.floor((a.z+radius)/cell)
 for(let iz=iz0;iz<=iz1;iz++)for(let ix=ix0;ix<=ix1;ix++){
 const bucket=grid[2080+ix+64*iz]
 for(let b of bucket){
 if(a.id>=b.id)continue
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
 for(let a of units){
 if(abs(a.x-cx)>span*.5+5||abs(a.z-cz)>cam.top/tilt+6)continue
 let v=hypot(a.vx,a.vz);a.stride+=v*dt*3.25
 let angle=a.target?atan2(a.target.x-a.x,a.target.z-a.z):!a.g.id&&v<1.6?pi-player.heading:v>.25?atan2(a.vx,a.vz):a.yaw
 a.yaw+=atan2(sin(angle-a.yaw),cos(angle-a.yaw))*min(1,dt*14)
 }
 for(const a of units)if(a.hp<=0&&!a.hero){
  if(dist(a,h)<16)burst(a,a.g.color)
  if(a.killer===player)collect(a)
  else if(a.killer)a.killer.reserve++
 }
 for(const g of groups){
  retainAlive(g.members)
  if(!g.id||g.h.hp>0)continue
  const killer=g.h.killer,ours=killer===player
  const assist=!ours&&time-g.tagged<3.5&&dist(g.h,h)<12
  if(!ours&&killer.h.hp>0&&killer.h.hp<killer.h.maxhp*.65)killer.regroup=time+1.1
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
 if(groups.length===1){finish(true);return}
 if(level<milestones.length&&defeated>=milestones[level])upgrade()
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
 let hero=a.hero,ours=a.g.id===0,x=a.x,z=a.z,y=a.yaw,s=(hero?1.57:1)*(1-a.spawn*1.6),speed=min(1,hypot(a.vx,a.vz)/3)
 let h=.04+.106*abs(sin(a.stride))*speed+.014*sin(time*3+a.phase),atk=sin(pi*a.pulse/.23)
 let color=a.blink>.06?0xfff5cb:a.g.color,dark=a.g.dark
 dots(null,x+.106,.025,z-.06,s*.96,.019,s*.81)
 if(hero){
 rings(ours?0xffe16a:a.g.color,x,.038,z,.95,1,.95)
 rings(ours?0x166eff:dark,x,.04,z,.82,1,.82)
 }
 const f=sin(y),c=cos(y)
 function part(k,side,up,forward,w,b,d,tilt=0){
 let reach=forward+.125*atk
 const drawPart=up===.745||hero&&up===.386?helmets:blocks
 drawPart(k,x+(side*c+reach*f)*s,h+up*s,z+(reach*c-side*f)*s,w*s,b*s,d*s,y,tilt)
 }
 if(compact&&!hero){
  const accent=roles[a.kind].color
  part(dark,0,.17,0,.47,.31,.41)
  part(color,0,.61,0,.65,.76,.58)
  part(0x132435,0,.72,.283,.49,.14,.051)
  part(accent,0,1,-.03,.44,.08,.43)
  if(a.range)part(accent,.31,.64,.28,.14,.66,.13)
  else part(0xfaf1d7,.29,.5,.49+atk*.32,.11,.12,.76)
  if(a.kind===2)part(0xffffff,0,1.056,0,.12,.05,.42)
  if(a.blessed)rings(0xffe586,x,.05,z,.46,1,.46)
  return
 }
 for(let j of [-1,1])part(dark,j*.142,.106,j*.146*sin(a.stride)*speed,.195,.18,.24)
 part(color,0,.386,0,.57,.5,.5)
 part(ours?0xb3dbff:dark,0,.55,.01,.63,.09,.55)
 part(color,0,.745,0,.64,.398,.583)
 part(0x132435,0,.723,.281,.51,.158,.053)
 for(let j of [-1,1])part(0xfff0cd,j*.124,.736,.313,.071,.074,.025)
 if(hero){
 part(gold,0,.958,0,.688,.15,.628)
 for(let b of [-1,1])for(let k of [-1,1])part(gold,b*.265,1.097,k*.231,.148,.21,.148)
 part(0xfff4b2,0,1.08,0,.215,.223,.214)
 }else{
 const capColor=roles[a.kind].color
 part(color,0,.94,-.035,.67,.15,.61)
 part(capColor,0,1.018,-.035,.43,.07,.41)
 if(a.blessed)rings(0xffe586,x,.05,z,.46,1,.46)
 if(a.charge>0)chips(capColor,x-f*.52,.17,z-c*.52,.32,.045,1.12,y)
 if(a.kind===6)for(const j of [-1,1])part(0xfff8da,j*.42,.78,-.2,.22,.67,.19,-j*.52)
 if(a.kind===2){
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
 if(a.kind===0||a.kind===5){
  part(dark,-.29,.44,.39,.5,.66,.13)
  part(capColor,-.29,.44,.46,.36,.49,.06)
  part(0x714325,.32,.52,.4,.085,.09,1.35)
  part(0xfff5da,.32,.52,1.08,.145,.15,.29)
  return
 }
 if(a.pulse>.1)chips(0xc1faff,x+f*1.6,.44,z+c*1.6,.24,.09,2.9,y)
 }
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
  if(g.id)radar.arc(x,y,5.6,0,tau)
  else{radar.moveTo(x,y-12);radar.lineTo(x+11,y);radar.lineTo(x,y+12);radar.lineTo(x-11,y);radar.closePath()}
  radar.fill();radar.stroke()
 }
}
function overlay(){
 drawRadar()
 ctx.clearRect(0,0,W,H)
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
 let [x,y]=project(a.x,a.z,a.hero?2.18:1.22)
 if(x<-1||x>W+1||y<0||y>H)continue
 let w=a.hero?55:max(12,pixel*.54)
 ctx.fillStyle='#182935';ctx.fillRect(x-w/2-1,y-1,w+2,a.hero?7:5)
 ctx.fillStyle=a.g.id?'#ffb66a':'#50edb1';ctx.fillRect(x-w/2,y,w*max(0,a.hp)/a.maxhp,a.hero?5:3)
 if(a.hero&&a.g.id&&y>130&&y<H-130){
  const bx=clamp(x,40,W-40)
  if(!names.some(n=>abs(n.x-bx)<75&&abs(n.y-y)<33)){
   names.push({x:bx,y})
   badge(bx,y-16,a.g.name+' '+(a.g.members.length-1),a.g.bg)
  }
 }
 if(a.hero&&!a.g.id&&first)badge(x,y-16,'你','#14385c')
 }
 const used=[]
 for(let g of groups.slice(1).sort((a,b)=>dist(a.h,player.h)-dist(b.h,player.h))){
 if(used.length>=6)break
 let [x,y]=project(g.h.x,g.h.z,1.8),dx=x-W/2,dy=y-H/2
 let top=H<500?90:154,low=H<500?130:192
 let k=max(abs(dx)/(W/2-35),abs(dy)/(H/2-(dy<0?top:low)))
 if(k<=1||abs(dx)<W/2-20&&dy>0&&dy<H/2-low+50)continue
 x=W/2+dx/k;y=H/2+dy/k
 if(used.some(p=>hypot(p[0]-x,p[1]-y)<47)||names.some(n=>abs(n.x-x)<62&&abs(n.y-16-y)<38))continue
 used.push([x,y]);ctx.save();ctx.translate(x,y);ctx.rotate(atan2(dy,dx));ctx.beginPath();ctx.moveTo(24,0);ctx.lineTo(13,-7);ctx.lineTo(13,7);ctx.fillStyle=g.bg;ctx.fill();ctx.restore();badge(x,y,String(g.members.length-1),g.bg)
 }
 for(let p of labels){let [x,y]=project(p.x,p.z,2.8+p.t);badge(x,y,p.text,'#142d3b',p.color,15)}
 const change=(o,s)=>{if(o.textContent!==s)o.textContent=s}
 change($('count'),(player.members.length-1)+' / '+cap);change($('score'),groups.length+' / '+teamCount)
 for(let i=0;i<feed.length;i++)if(feed[i].end>time){
  const msg=feed[i]
  badge(W/2,(H<500?63:tipTime>0?176:136)+i*25,msg.text,msg.bg,'#fff',12)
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
 updateRaise(change);showRevival()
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
 for(const {a,b,x,z,t,duration,heal} of shots){
  if(abs(x-cx)>viewX+8||abs(z-cz)>viewZ+8)continue
  const k=t/duration,u=x+(b.x-x)*k,v=z+(b.z-z)*k,h=.85+sin(k*pi)*.67
  const color=heal?0x45ff9c:a.kind===4?0xff6614:roles[a.kind].color
  const y=atan2(b.x-x,b.z-z),w=a.kind===4?.34:.2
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
reset();requestAnimationFrame(frame)
