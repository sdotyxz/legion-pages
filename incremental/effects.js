"use strict"
function commander(a,id,s,h,atk,speed){
 const c=cos(a.yaw),f=sin(a.yaw),side=[-1,1]
 const team=a.g.color,ink=0x16192f,ivory=0xfff4d9,brass=0xffb92f
 const tone=[0xffd451,0x91fcff,0xffee91,0x89ffac,0xff7626,0xff73d9][id]
 const robe=[0x192e78,0x2b4bb4,0x58358f,0x086856,0x382030,0x44205b][id]
 const lift=.035*sin(time*4+a.phase)
 const casting=!a.g.id&&time-castTime<.5?sin((time-castTime)*tau):0
 function p(mesh,k,u,v,w,sx,sy,sz,roll=0,pitch=0){
  mesh(a.blink>.08?ivory:k,a.x+(u*c+w*f)*s,h+v*s,a.z+(w*c-u*f)*s,sx*s,sy*s,sz*s,a.yaw,roll,pitch)
 }
 const body=id===5?.18:0
 for(const j of side){
  p(blocks,ink,.15*j,.105,.13*j*sin(a.stride)*speed,.22,.2,.29)
  p(blocks,team,.26*j,.41,-.32,.47,.67,.12,j*.18,-.26)
 }
 p(helmets,robe,0,.43,0,.68,.59,.54)
 p(blocks,team,0,.43,.23,.52,.29,.09)
 p(helmets,id===0?brass:robe,0,.86+body,0,.68,.6,.63)
 p(helmets,ink,0,.82+body,.238,.54,.35,.22)
 for(const j of side){
  p(chips,tone,j*.13,.83+body,.358,.105,.06,.04,j*.18)
  p(helmets,id===0?brass:team,j*.37,.56,.02,.29,.3,.42)
 }
 p(jewels,tone,0,.53,.328,.19,.27,.14)
 const hand=.5+casting*.24+atk*.08,reach=.23+.38*atk
 if(id===0){
  // A flared lion mane, crenellated crown, tower shield and broadsword.
  for(const j of side)for(let i=0;i<3;i++)
   p(helmets,i%2?0xe48018:0xffad17,j*(.36-i*.042),.81,-.22+i*.24,.22,.53,.27,j*.28)
  p(brims,brass,0,1.13,0,.84,.17,.84)
  p(brims,0xb82533,0,1.21,0,.59,.1,.59)
  for(let i=0;i<6;i++)p(spikes,0xffd75a,.34*sin(i*pi/3),1.32,.34*cos(i*pi/3),.25,.38,.25)
  p(jewels,0x65eeff,0,1.24,.427,.18,.25,.1)
  p(helmets,brass,-.54,.54,.37,.55,.81,.18)
  p(helmets,team,-.54,.54,.44,.43,.66,.13)
  p(jewels,ivory,-.54,.54,.52,.27,.49,.1)
  p(blocks,brass,.55,hand,reach,.46,.105,.16)
  p(blocks,ivory,.61,hand+.38,reach+.13,.17,.79,.125,-.16,.34)
  p(spikes,ivory,.68,hand+.8,reach+.28,.215,.28,.16,-.16,.34)
 }else if(id===1){
  p(spikes,0xe4fdff,0,.55,.345,.43,.55,.29,pi)
  p(brims,0x42daff,0,1.05,0,1.18,.09,1.18)
  p(brims,0x25318c,0,1.1,0,1.29,.09,1.29)
  p(spikes,0x4073ee,-.06,1.46,-.06,.9,.83,.9,.19,-.19)
  p(brims,brass,0,1.23,0,.78,.095,.78)
  p(jewels,tone,-.151,1.89,-.15,.21,.31,.21)
  p(blocks,ivory,.65,hand+.25,.28,.087,1.26,.087)
  p(jewels,tone,.65,hand+1+lift,.28,.42,.68,.42)
  p(blocks,brass,-.51,hand,.45,.51,.14,.4,.1,.24)
  p(blocks,ivory,-.51,hand+.07,.45,.45,.09,.35,.1,.24)
 }else if(id===2){
  // Swept feather fans and a star between the horns of a crescent.
  for(const j of side){
   for(let i=0;i<3;i++)p(helmets,[0x754be2,0xb19aff,0xf9efff][i],j*(.42+.12*i),.67+i*.12,-.34,.2,.19,1.1-.19*i,j*.33,.49+lift*2)
   p(spikes,brass,j*.36,1.24,0,.24,.61,.24,-j*.54)
   p(blocks,ivory,j*.45,.89,.02,.39,.12,.16,j*.35)
  }
  p(helmets,0xb693fe,0,1.08,-.09,.64,.31,.71)
  p(jewels,tone,0,1.43+lift,.15,.25,.6,.24)
  p(jewels,tone,0,1.43+lift,.15,.55,.24,.24)
  p(blocks,brass,.51,hand+.06,.44,.09,1.08,.09,-.38)
  p(jewels,0xd9a2ff,.75,hand+.65,.44,.28,.46,.28)
 }else if(id===3){
  for(const j of side){
   p(blocks,0xd09139,j*.38,1.16,-.08,.113,.77,.11,-j*.55)
   p(blocks,ivory,j*.66,1.44,-.08,.1,.37,.11,-j*.15)
   p(blocks,ivory,j*.41,1.46,-.08,.085,.37,.09,j*.3)
   p(helmets,0x72d83a,j*.39,.94,.17,.47,.18,.31,j*.38)
   p(spikes,0x26c470,j*.22,1.23,-.18,.37,.56,.47,-j*.69,-.45)
  }
  p(jewels,0xcaff66,0,1.21,.11,.33,.49,.25)
  p(blocks,0x985d2e,.57,hand+.21,.33,.105,1.32,.105)
  for(const j of side)p(spikes,0x90e43b,.57+j*.16,hand+.83,.33,.18,.48,.19,-j*.65)
  p(jewels,tone,.57,hand+1.02+lift,.33,.29,.41,.29)
 }else if(id===4){
  for(const j of side){
   p(blocks,0xb33816,j*.46,1.08,0,.22,.63,.28,-j*.94)
   p(spikes,0xff7323,j*.68,1.41,.01,.29,.7,.27,-j*.08)
   p(spikes,0xff4417,j*.26,1.2+lift,-.17,.39,.59,.36,-j*.3)
  }
  p(spikes,0xffad17,0,1.38-lift,-.12,.52,.85,.53,-.24)
  p(jewels,0xfff685,0,1.23,.2,.26,.51,.24)
  p(blocks,0x723129,.52,hand+.24,reach,.11,1.34,.13,-.38)
  p(helmets,0x282134,.77,hand+.68,reach,.77,.46,.24,-.25)
  p(blocks,0xff621e,.77,hand+.73,reach,.85,.107,.25,-.25)
 }else{
  p(helmets,0x731885,0,.67,-.52,.81,.77,.89)
  p(jewels,tone,0,1.08,-.62,.42,.19,.61)
  for(const j of side){
   for(let i=0;i<4;i++){
    const z=(i-1.5)*.38,reach=.65+.2*sin((i+.1)*pi/3)+.04*cos(a.stride+i)
    p(blocks,0x651673,j*reach*.56,.7,z,.81,.137,.13,j*.53)
    p(spikes,ink,j*reach,.51,z,.19,.98,.2,pi+j*.36)
    p(jewels,tone,j*(reach-.14),.93,z,.21,.22,.22)
   }
   p(spikes,ivory,j*.16,.79,.34,.12,.35,.11,pi)
   p(spikes,0xe54faa,j*.23,1.39,0,.27,.45,.24,-j*.39)
  }
  p(jewels,0xff9cec,0,1.33,.21,.29,.37,.27)
 }
}

// The commander has one active spell at a time. Draw in map units so
// camera movement and zoom never separate a hit from its impact mark.
let spellArt=null
function startArt(id,h,p,angle){
 spellArt={id,x:p.x,z:p.z,origin:{x:h.x,z:h.z},angle,point:p,bursts:[],targets:[]}
}
function drawArt(){
 const e=spellArt
 if(!e)return
 const t=time-castTime,life=[3.22,1.65,2.65,3,.84,4][e.id]
 if(t>=life){spellArt=null;return}
 const tint=leaders[e.id][4],fade=clamp((life-t)*3.5,0,1)
 const at=(p,paint)=>{
  const [x,y]=project(p.x,p.z)
  ctx.save();ctx.translate(x,y);ctx.scale(pixel,pixel*tilt);paint();ctx.restore()
 }
 function line(color,width,alpha=1){
  ctx.globalAlpha=alpha*fade;ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
 }
 function fill(color,alpha=1){
  ctx.globalAlpha=alpha*fade;ctx.fillStyle=color;ctx.fill()
 }
 function arc(r,from=0,to=tau){
  ctx.beginPath();ctx.arc(0,0,r,from,to)
 }
 function glow(r,c,opacity){
  const g=ctx.createRadialGradient(0,0,0,0,0,r)
  g.addColorStop(0,'#ffffff');g.addColorStop(.38,c);g.addColorStop(1,c+'00')
  arc(r);fill(g,opacity)
 }
 function star(x,y,r,c,alpha=1){
  ctx.beginPath()
  for(let i=0;i<8;i++){
   const d=i%2?r*.25:r
   ctx.lineTo(x+cos(i*pi/4)*d,y+sin(i*pi/4)*d*1.35)
  }
  ctx.closePath();fill(c,alpha)
 }
 function seal(r,c){
  arc(r);fill(c,.115);line('#102443',.17,.42);line(c,.115)
  arc(r-.18);line('#ffffff',.045,.95)
  for(let i=0;i<8;i++){
   const q=i*pi/4+t*.83
   arc(r+.1,q,q+.42);line(c,.065)
   star((r-.1)*cos(q),(r-.1)*sin(q),.21,'#fff')
  }
 }
 function impact(r,k,c){
  if(k>=1)return
  arc(r*(1-(1-k)**3));line(c,.23*(1-k)+.04,1-k);line('#ffffff',.07,1-k)
  for(let i=0;i<9;i++){
   const a=i*2.4,d=r*(.25+.72*k)
   star(d*cos(a),d*sin(a)-sin(k*pi),.25*(1-k),i%2?c:'#ffffff',1-k)
  }
 }
 ctx.save()
 ctx.lineCap='round';ctx.lineJoin='round'
 if(e.id===0){
  at(e.point,()=>{
   seal(3,tint)
   const k=(t% .48)/.48
   impact(3,k,tint);glow(2.6,tint,.55)
   const g=ctx.createLinearGradient(0,0,0,-10)
   g.addColorStop(0,'#fff6bc');g.addColorStop(.58,'#ffd43d9e');g.addColorStop(1,'#ffac0000')
   for(let i=-2;i<=2;i++){
    const x=i*.62+sin(time*5+i)*.21,w=i===0?.57:.18
    ctx.beginPath();ctx.moveTo(x-w,0);ctx.lineTo(x-w*2,-10);ctx.lineTo(x+w*2,-10);ctx.lineTo(x+w,0);fill(g,i===0?.89:.59)
   }
   star(0,-3.8,.84,'#fff59d');star(0,-3.8,.55,'#fff')
   for(let i=0;i<15;i++)star(2.1*cos(i*4),-((i*2.2+t*3.7)%6),.12,'#fffacb')
  })
 }
 if(e.id===1){
  if(t<.55)at(e.origin,()=>impact(3,t/.55,tint))
  at(e,()=>{
   const k=min(1,t*5)
   seal(4,tint);glow(4,'#5eefff',.28);impact(4,t/.55,tint)
   for(let i=0;i<14;i++){
    const a=i*tau/14,x=3.64*cos(a),y=3.64*sin(a)
    const height=(i%2?1.15:2.1)*k
    ctx.beginPath();ctx.moveTo(x-.29,y);ctx.lineTo(x+.28*cos(a),y-height);ctx.lineTo(x+.32,y);ctx.lineTo(x,y+.18);ctx.closePath()
    fill('#31b6ff',.86);line('#dffcff',.055)
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+.28*cos(a),y-height);ctx.lineTo(x+.32,y);fill('#beffff',.9)
   }
  })
 }
 if(e.id===2){
  at(e,()=>seal(3.8,tint))
  for(const m of e.bursts)at(m,()=>{
   const k=(time-m.when)/.43
   if(k>=0&&k<1){impact(2.45,k,'#b580ff');glow(2.2,'#995bff',.85*(1-k));star(0,0,1-k,'#fff')}
  })
  const next=e.point.meteor
  if(next&&e.point.count<8)at(next,()=>{
   const k=clamp((e.point.next-time)/.27,0,1)
   arc(2.45);line('#f6d8ff',.055,.7)
   ctx.translate(4*k,-8*k)
   ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(3,-6)
   const g=ctx.createLinearGradient(0,0,3,-6)
   g.addColorStop(0,'#ffffff');g.addColorStop(.34,'#a561ff');g.addColorStop(1,'#b875ff00')
   line(g,.47,.97);line(g,.18);glow(1.2,'#945aff',.89)
   star(0,0,.5,'#fff')
  })
 }
 if(e.id===3)at(player.h,()=>{
  const r=4.5+.12*sin(t*6)
  seal(r,tint);impact(r,t/.5,tint)
  const dome=ctx.createRadialGradient(0,0,.25,0,0,r)
  dome.addColorStop(0,'#13ffae00');dome.addColorStop(.83,'#07e7ad33');dome.addColorStop(1,'#81ffbfaa')
  arc(r);fill(dome)
  for(let j=0;j<12;j++){
   const a=j*pi/6+t*.8
   ctx.save();ctx.translate(r*cos(a),r*sin(a)-.45-.4*cos(a*3));ctx.rotate(a)
   ctx.beginPath();ctx.moveTo(-.36,0);ctx.quadraticCurveTo(0,-.33,.36,0);ctx.quadraticCurveTo(0,.33,-.36,0);fill('#97ff72');line('#fff',.05)
   ctx.restore()
  }
  for(let i=0;i<18;i++)star(3.6*sin(i*5),2.8*cos(i*5)-((t*2+i)%3),.12,'#fff')
 })
 if(e.id===4)at(e.point,()=>{
  ctx.rotate(e.angle)
  for(let i=3;i>=0;i--){
   const x=-i*.42
   ctx.beginPath();ctx.moveTo(x-1.1,-2.12);ctx.quadraticCurveTo(x+3.8,0,x-1.1,2.12)
   ctx.quadraticCurveTo(x+1.5,0,x-1.1,-2.12)
   fill(i?'#ff4015':'#ffb422',i?.25:1)
   if(!i)line('#fff7b6',.115)
  }
  for(let i=0;i<20;i++){
   const k=(i*.17+t*3)%1,y=2*sin(i*4)
   star(.48-y*y*.28-2.7*k,y,.15*(1-k),'#ffeb83')
  }
 })
 if(e.id===5){
  at(e,()=>{
   const k=min(1,t*5)
   arc(4);fill('#7c005b',.18);line(tint,.09,.8)
   ctx.beginPath()
   for(let i=0;i<10;i++){
    const a=i*tau/10,b=a+tau/10
    ctx.moveTo(0,0);ctx.lineTo(4*k*cos(a),4*k*sin(a))
    for(let r=.95;r<4;r+=.96){
     ctx.moveTo(r*k*cos(a),r*k*sin(a))
     ctx.quadraticCurveTo(.74*r*k*cos(a+pi/10),.74*r*k*sin(a+pi/10),r*k*cos(b),r*k*sin(b))
    }
   }
   line('#6a1058',.114,.5);line('#ffaaff',.055,.74)
   impact(4,t/.54,tint)
  })
  for(const v of e.targets)if(v.hp>0&&v.egg)at(v,()=>{
   ctx.translate(0,-1.04+.1*sin(t*8+v.id));arc(.18);fill('#a41591');line('#ffe5ff',.06)
  })
 }
 ctx.restore()
}

// Cap short-lived unit effects separately so a crowd never hides the hero spell.
const signals=[]
function signal(a,b,kind,color){
 if(a.g.id||signals.length>=10)return
 signals.push({x:a.x,z:a.z,to:b,kind,color,start:time})
}
function drawSignals(){
 if(!signals.length)return
 ctx.save()
 ctx.lineCap='round'
 for(let i=signals.length-1;i>=0;i--){
  const s=signals[i],p=(time-s.start)/.45
  if(p>=1){signals.splice(i,1);continue}
  const [x,y]=project(s.to.x,s.to.z,.88),[u,v]=project(s.x,s.z,1)
  ctx.globalAlpha=1-p*p
  ctx.beginPath()
  if(s.kind==='heal'){
   const dy=y-p*pixel*1.3,r=.21*pixel
   ctx.moveTo(x-r,dy);ctx.lineTo(x+r,dy);ctx.moveTo(x,dy-r);ctx.lineTo(x,dy+r)
  }else if(s.kind==='burst'){
   for(let j=0;j<7;j++){
    const a=j*tau/7,r=1.7*pixel*(1-(1-p)**3)
    ctx.moveTo(x+cos(a)*r*.6,y+sin(a)*r*.6);ctx.lineTo(x+cos(a)*r,y+sin(a)*r)
   }
  }else{
   ctx.moveTo(u,v)
   if(s.kind==='bolt')for(let j=1;j<7;j++){
    ctx.lineTo(u+(x-u)*j/7+cos(j*3)*pixel*.18,v+(y-v)*j/7+sin(j*4)*pixel*.15)
   }
   ctx.lineTo(x,y)
  }
  ctx.strokeStyle=s.color;ctx.lineWidth=s.kind==='heal'?7:5;ctx.stroke()
  ctx.strokeStyle='#ffffec';ctx.lineWidth=s.kind==='heal'?3:1.6;ctx.stroke()
 }
 ctx.restore()
}

const spellIcons=[
 'M12 2V22M3 9H21M6 3L4 1M18 3L20 1M6 16L3 19M18 16L21 19',
 'M12 2V22M3 7L21 17M21 7L3 17M9 4L12 7L15 4M9 20L12 17L15 20M3 11L7 9L6 5M21 11L17 9L18 5M3 13L7 15L6 19M21 13L17 15L18 19',
 'M2 15L7 14L9 9L11 14L16 15L11 17L9 22L7 17Z M12 9L19 2M15 11L22 4M6 10L11 5',
 'M12 22Q3 18 3 5L12 2L21 5Q21 18 12 22Z M8 15L15 8M9 14Q6 8 16 7Q16 16 9 14Z',
 'M2 18Q16 18 20 3Q24 22 2 18Z M3 13Q12 11 13 3',
 'M12 2L22 9L18 20H6L2 9Z M12 2V13L22 9M18 20L12 13L6 20M12 13L2 9M12 7L17 11L15 16H9L7 11Z'
]
