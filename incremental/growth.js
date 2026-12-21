// Run state is separate from the permanent campaign and from the original game.
const techKey='legion-incremental-tech-1'
const research=[
 ['征召','开局兵力 +2','精兵','全体士兵生命 +12%'],
 ['铸魂','开局携带 3 魂','共鸣','每 5 次收魂额外得 1 魂'],
 ['王座','统帅生命 +18%','战旗','全军伤害 +10%']
]
let campaign={points:0,paths:[0,0,0]},canSave=true
try{
 const data=JSON.parse(localStorage.getItem(techKey))
 if(data&&Number.isSafeInteger(data.points)&&data.points>=0&&Array.isArray(data.paths)&&data.paths.length===3&&data.paths.every(n=>[0,1,2].includes(n)))campaign=data
}catch{canSave=false}
function persist(){
 try{localStorage.setItem(techKey,JSON.stringify(campaign));canSave=true}catch{canSave=false}
}
const saveNote=()=>canSave?'仅保存在此浏览器 · 与原版独立':'无法写入存档 · 仅本次打开有效'
function technology(back){
 const {points,paths}=campaign
 show('永久科技树','军功 <b>'+points+'</b>　·　每条路线依次研究<br>'+saveNote(),[])
 research.forEach((r,i)=>{
  const n=paths[i],cost=n?5:2
  const b=document.createElement('button')
  b.className='path'
  b.innerHTML='<strong>'+(n===2?'完成':cost+' 军功')+'</strong>'+[0,1].map(j=>'<span class="'+(j<n?'done':j===n?'current':'later')+'">'+(j<n?'✓ ':j===n?'◆ ':'└ ')+r[2*j]+' · '+r[2*j+1]+'</span>').join('')
  b.disabled=n===2||points<cost
  b.onclick=()=>{campaign.points-=cost;paths[i]++;persist();technology(back)}
  document.querySelector('article').appendChild(b)
 })
 const b=document.createElement('button')
 b.textContent='返回';b.onclick=back;document.querySelector('article').appendChild(b)
}
const thresholds=[4,12,24,42,68,100,145,200]
let growth
function newRun(){
 growth={remaining:300,cleared:0,auto:false,harvest:campaign.paths[1]===2?1:0,carry:0,eliteSlots:0,orders:[],forge:0,drills:0,guard:0,healing:0,lastUI:'',nextOffer:0}
}
function tierAccess(){return level>=4?18:level>=2?8:0}
function promote(){
 let left=growth.eliteSlots,changed=0
 for(const a of player.members)if(a.elite)left--
 for(const a of player.members){
  if(left<=0)break
  if(a.hero||a.elite||a.hp<=0)continue
  left--;a.elite=true;changed++
  const bonus=round(a.maxhp*.5)
  a.maxhp+=bonus;a.hp+=bonus
  if(changed<=4)burst(a,0xffd34a,4)
 }
 if(changed&&!stop)battleAudio.play('gold',.38,.5)
 if(changed)pop(player.h,'金甲进化 +'+changed,'#ffdf68')
}
function upgrade(){
 battleAudio.play('level',.64,.5,'level',true)
 level++
 growth.nextOffer=time+1.8
 const free=level===2?'解锁自动复活与五阶兵':level===4?'解锁六阶兵':level>2?'金甲名额 +4':'开启军团天赋'
 if(level===2)growth.auto=true
 if(level>=2){growth.eliteSlots+=4;promote()}
 cap=min(52,cap+3)
 for(const a of player.members)a.hp=min(a.maxhp,a.hp+a.maxhp*.22)
 const options=[
  level%2?['破阵','全军伤害 +22%',()=>attack+=.22]:['突袭','英雄技能冷却缩短 12%',()=>growth.haste=(growth.haste||0)+1],
  level%2?['坚壁','全军受到的伤害降低 10%',()=>growth.guard++]:['军医','每次收魂，统帅恢复 2 生命',()=>growth.healing+=2],
  growth.harvest<4&&level%2?['聚魂','每 5 次收魂额外得 1 魂',()=>growth.harvest++]:['金甲卫队','额外 4 个精锐名额，立即进化',()=>{growth.eliteSlots+=4;promote()}]
 ]
 show('Lv.'+(level+1)+'　选择一项天赋',free+(level===2||level===4?' · 金甲 +4':'')+'<br>人口上限 '+cap+' · 全军恢复 22% 生命',options.map(([title,desc,act])=>[title+'　'+desc,()=>{
  growth.orders.push(title);act()
  hint(title+' · '+(level===2?'脱战后自动补兵':level>=2?'金甲士兵已进化':'再收 8 魂解锁自动复活'),3)
 }]))
 document.querySelectorAll('article button').forEach((b,i)=>{
  b.className='talent';b.innerHTML='<span>'+['锋','盾','魂'][i]+'</span><b>'+options[i][0]+'</b><small>'+options[i][1]+'</small>'
 })
}
function camp(){
 const price=8+4*growth.forge
 const actions=[]
 if(level>=2)actions.push(['自动复活　'+(growth.auto?'开 · 点击关闭':'关 · 点击开启'),()=>{growth.auto=!growth.auto;camp()}])
 if(growth.forge<4)actions.push([price+' 魂 · 金甲名额 +4',()=>{souls-=price;growth.forge++;growth.eliteSlots+=4;promote();hint('金甲名额 +4')},price])
 if(growth.harvest<4)actions.push(['10 魂 · 每收 5 次多得 1 魂',()=>{souls-=10;growth.harvest++;hint('聚魂强化 · 经验也会增加')},10])
 if(level===thresholds.length){
  const cost=30+growth.drills*15
  actions.push([cost+' 魂 · 全军训练，攻击 +8%',()=>{
   souls-=cost;growth.drills++;attack+=.08;hint('全军训练 · 本局累计攻击 +'+round(100*(attack-1))+'%')
  },cost])
 }
 actions.push(['返回战场',()=>{}])
 show('军团成长 · '+souls+' 魂','累计 '+earned+' 魂 · '+(level<2?'12 魂解锁脱战自动复活': '脱战可移动补兵，1 魂补 1 人')+'<br>每 5 次收魂额外 +'+growth.harvest+' · 金甲名额 '+growth.eliteSlots+'<br>金甲生命 +50%、伤害 +40%，补兵可继承<br>已选天赋 · '+(growth.orders.join(' / ')||'暂无')+'<br>投资只花本局灵魂，经验保留。',actions)
 document.querySelectorAll('article button').forEach((b,i)=>{b.disabled=actions[i][2]>souls})
}
function growthUI(){
 const seconds=Math.ceil(growth.remaining)
 if(seconds!==growth.seconds){
  growth.seconds=seconds
  $('timer').textContent='岛 '+(growth.cleared+1)+' · '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
 }
 const key=earned*100+level*2+Number(growth.auto)
 if(key===growth.lastUI)return
 growth.lastUI=key
 const last=thresholds[level-1]||0,next=thresholds[level]
 $('xpText').textContent='Lv.'+(level+1)+'　'+earned+(next?' / '+next:'')+(next?' 魂':' 魂 · 满级')
 $('xpBar').style.width=(next?min(100,100*(earned-last)/(next-last)):100)+'%'
 $('xpMode').textContent=level<2?'12 魂自动复活':growth.auto?'自动补兵':'手动补兵'
}
function conquer(){
 battleAudio.play('victory',.72,1,'end',true)
 growth.cleared++
 if(!growth.remaining)return finish(true)
 show('第 '+growth.cleared+' 岛 · 征服成功','剩余 '+Math.ceil(growth.remaining)+' 秒 · 已赢得 '+(growth.cleared*5)+' 额外军功<br>继续可带走部队、灵魂和天赋，全军回满生命。下一岛敌军更强，战败仍保留已得军功。',[
  ['继续远征',()=>{
   growth.nextOffer=0;growth.seconds=-1
   reset({growth,level,earned,souls,cap,attack,focus,kills:player.kills,assists:player.assists,kinds:player.members.filter(a=>!a.hero).map(a=>a.kind)})
  }],['现在结算',()=>finish(true)]
 ])
}
function finish(win){
 if(mode==='over')return
 mode='over'
 battleAudio.play(win?'victory':'defeat',.76,1,'end',true)
 const reward=(earned||player.assists||player.kills||growth.cleared?2:0)+Math.floor(earned/20)+player.kills+growth.cleared*5
 campaign.points+=reward;persist()
 function results(){
  show(win?(growth.remaining?'远征胜利':'五分钟挑战完成'):'本岛第 '+min(teamCount,groups.length+1)+' 名','征服 '+growth.cleared+' 岛 · Lv.'+(level+1)+' · 击破 '+player.kills+' 队 · 助攻 '+player.assists+' 次 · '+earned+' 魂<br>军功 +'+reward+'　现有 '+campaign.points+' 军功<br>'+(reward?'研究科技后，下一局立即生效。':'收获灵魂或参与击破即可获得军功。')+'<br>'+saveNote(),[['永久科技树',()=>technology(results)],['再次出征',reset],['换统帅',()=>selectHero()]])
 }
 results()
}
