// One decoded sprite, shared output and a hard voice budget for crowded battles.
const battleAudio=(()=>{
 const storageKey='legion-incremental-volume'
 const levels=[0,.22,.46,.72],names=['关','低','中','高']
 let volume=2,ctx,master,buffer,loading,failed=false,sequence=0,pending
 const musicKey='legion-incremental-music',musicLevels=[0,.095,.185,.31]
 let music=2,score,drums,output,started=false,musicFailed=false,scene=-1
 const active=new Set(),next=new Map()
 try{
  const m=localStorage.getItem(musicKey)
  if(m!==null&&musicLevels[+m]!==undefined)music=+m
  const v=localStorage.getItem(storageKey)
  if(v!==null&&levels[+v]!==undefined)volume=+v
 }catch{}
 function load(){
  if(loading||buffer)return
  loading=fetch('battle.wav?v=1').then(r=>{
   if(!r.ok)throw Error('Sound bank unavailable')
   return r.arrayBuffer()
  }).then(data=>ctx.decodeAudioData(data)).then(bank=>{
   buffer=bank;failed=false
   if(pending&&performance.now()-pending.at<550)play(...pending.args)
   pending=null
  }).catch(()=>{failed=true}).finally(()=>{loading=null;refresh()})
 }
 // Both stems share a single start time and an integer number of bars.
 async function startMusic(){
  if(started||!music||musicFailed)return
  started=true
  try{
   const stems=await Promise.all(['march','charge'].map(async name=>{
    const r=await fetch(name+'.mp3?v=1')
    if(!r.ok)throw Error('Score unavailable')
    return ctx.decodeAudioData(await r.arrayBuffer())
   }))
   score=ctx.createGain();drums=ctx.createGain()
   score.gain.value=drums.gain.value=0
   score.connect(output);drums.connect(score)
   const when=ctx.currentTime+.05
   stems.forEach((bank,i)=>{
    const src=ctx.createBufferSource()
    src.buffer=bank;src.loop=true;src.loopEnd=i?16:64
    src.connect(i?drums:score);src.start(when)
   })
   scene=-1;mix()
  }catch{musicFailed=true;started=false;refresh()}
 }
 function mix(){
  if(!score)return
  const current=stop?0:rest>0?2:1
  if(scene===current)return
  scene=current
  score.gain.cancelScheduledValues(ctx.currentTime)
  score.gain.setTargetAtTime(musicLevels[music]*[.42,1,.87][scene],ctx.currentTime,music?.14:.009)
  drums.gain.setTargetAtTime(scene===2?.85:0,ctx.currentTime,scene===2?.12:.45)
 }
 function unlock(){
  if((!volume&&!music)||document.hidden)return
  try{
   if(!ctx){
    const Audio=window.AudioContext||window.webkitAudioContext
    ctx=new Audio({latencyHint:'interactive'})
    master=ctx.createGain()
    master.gain.value=levels[volume]
    const limit=ctx.createDynamicsCompressor()
    limit.threshold.value=-10;limit.knee.value=8;limit.ratio.value=7
    limit.attack.value=.002;limit.release.value=.13
    output=limit;master.connect(limit);limit.connect(ctx.destination)
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{})
   if(!failed&&volume)load()
   startMusic()
  }catch{failed=true;refresh()}
 }
 for(const evt of ['pointerdown','touchend','keydown'])addEventListener(evt,unlock,{capture:true,passive:true})
 function silence(){
  pending=null;next.clear()
  for(const src of active)src.stop()
  active.clear()
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){silence();if(ctx)ctx.suspend().catch(()=>{})}
  else if(ctx)unlock()
 })
 function play(key,amount=.6,interval=.12,group=key,priority=false,pitch=1){
  if(!volume||!ctx||document.hidden||failed)return
  if(!buffer){
   if(priority)pending={args:[key,amount,interval,group,priority,pitch],at:performance.now()}
   return
  }
  const now=ctx.currentTime
  if(ctx.state!=='running'||now<(next.get(group)||0)||active.size>=(priority?10:7))return
  next.set(group,now+interval)
  // Short dips make critical cues legible over both marching and combat stems.
  if(score&&music&&['skill','level','hero','end'].includes(group)){
   const g=score.gain
   g.cancelScheduledValues(now);g.setTargetAtTime(musicLevels[music]*.22,now,.014)
   g.setTargetAtTime(musicLevels[music]*[.42,1,.87][scene],now+.22,.15)
  }
  const src=ctx.createBufferSource(),gain=ctx.createGain()
  src.buffer=buffer
  src.playbackRate.value=pitch
  gain.gain.value=amount
  src.connect(gain);gain.connect(master)
  active.add(src)
  src.onended=()=>{active.delete(src);src.disconnect();gain.disconnect()}
  const [offset,length]=battleCues[key]
  src.start(now,offset,length)
 }
 function hit(a,b,power,absorbed){
  if(!volume||(!a.g.id&&!b.g.id)||(a.g.id&&b.g.id))return
  if(b.hero&&!b.g.id)return play('shield',.8,.24,'hero',true)
  if(absorbed>0)return play('shield',.45,.16,'armor')
  if(power>=3||a.hero||b.hp<=0)return play('crush',.86,.17,'heavy',true)
  if(a.range)return play('arrow',.38,.115)
  // No gameplay RNG consumed by the audio mix.
  sequence=(sequence+1)%17
  play('slash'+sequence%3,a.g.id?.49:.72,.078,'blade',false,.91+.012*sequence)
 }
 function refresh(){
  const bg=document.getElementById('music')
  if(bg)bg.textContent='音乐 · '+(music&&musicFailed?'重试':names[music])
  const button=document.getElementById('sound')
  if(button)button.textContent='音效 · '+(volume&&failed?'重试':names[volume])
 }
 function control(){
  const card=document.querySelector('article')
  const button=document.createElement('button')
  button.id='sound'
  button.onclick=()=>{
   if(failed&&volume)failed=false
   else volume=(volume+1)%levels.length
   try{localStorage.setItem(storageKey,volume)}catch{}
   if(!volume)silence()
   else unlock()
   if(master)master.gain.setTargetAtTime(levels[volume],ctx.currentTime,.008)
   refresh();play('slash0',.72,.08,'preview',true)
  }
  const bg=document.createElement('button')
  bg.id='music'
  bg.onclick=()=>{
   if(musicFailed&&music)musicFailed=false
   else music=(music+1)%musicLevels.length
   try{localStorage.setItem(musicKey,music)}catch{}
   if(music)unlock()
   scene=-1;mix();refresh()
  }
  const box=document.createElement('div')
  box.className='audioControls'
  box.append(button,bg)
  card.querySelector('small').after(box);refresh()
 }
 return {play,hit,control,silence,mix}
})()
