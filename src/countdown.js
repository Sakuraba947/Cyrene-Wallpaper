'use strict'
// Dial angles are measured in the same 1920-unit space as the clock.
function createCountdown(){
 const hour=3600000,minute=60000,store='cyrene.starsea.countdown.v1'
 const opt={countdown:true,timertrail:true,timervoice:true,backgroundvoice:true,songmatch:true,songfade:true}
 let deadline=0,paused=0,origin=-Math.PI/2,drag=null,notice=0
 let level=34,owner='',nextCheck=0,checking=false
 const vocal=new Audio()
 vocal.loop=true;vocal.preload='none';vocal.src='TruE-vocal.ogg'
 const remain=(now=Date.now())=>paused||Math.max(0,deadline-now)
 const active=()=>!!(deadline||paused)
 const alarm=()=>opt.countdown&&notice>0
 // Only the paired copy installed on this PC has a loopback endpoint.
 const reminderURL=''
 const audible=()=>opt.countdown&&opt.timervoice&&level>0
 const cycleMs=187500,fadeMs=1500
 let blend=0,transition=null,waiting=false,primed=0,localTail=false,notified=0,localOnly=false
 let retryRelease=0,received=0,preparing=false,checkingReturn=false,expedite=null
 const musicOn=()=>cfg.music&&cfg.volume>0
 const position=()=>Math.round(1000*(song.currentTime||0))%cycleMs
 // A zero-volume media element can advance on a silent clock after a long
 // pause, then stall when the audio device opens at the first fade frame.
 // Open the output at -100 dB relative to the chosen gain before measuring.
 const warmGain=.00001
 const musicGain=()=>preparing?warmGain:1-blend
 const replacesMusic=()=>waiting||(audible()&&!!(notice||(deadline&&deadline<=Date.now()))&&(!transition||blend>=1))
 function cue(id,mode,now){
  const at=opt.songmatch&&musicOn()?(position()+(mode==='arm'?id-now:0))%cycleMs:0
  return !opt.songmatch&&!opt.songfade?mode:mode+'~'+Number(opt.songfade)+'~'+at
 }
 function advanceMix(){
  if(!transition)return
  const k=min(1,max(0,(Date.now()-transition.at)/fadeMs)),w=k*k*(3-2*k)
  blend=transition.from+(transition.to-transition.from)*w
  if(owner==='local'||localTail)vocal.volume=level/100*blend
  if(k===1){
   transition=null
   if(blend===1)song.pause()
   else if(localTail){localTail=false;vocal.pause();vocal.currentTime=0}
  }
 }
 function mixTo(to,smooth,at=Date.now()){
  transition=null
  if(smooth&&blend!==to)transition={at,from:blend,to}
  else{blend=to;if(to)song.pause()}
 }
 function localStart(){
  owner='local'
  if(opt.songmatch&&musicOn())vocal.currentTime=position()/1000
  localAudio()
 }
 function respond(id){
  if(typeof companion!=='undefined')companion.react(id,clockAt.x,clockAt.y)
 }
 const enabled=()=>reminderURL&&opt.backgroundvoice&&audible()
 const focus=createFocus({
  active,alarm,display,enabled:()=>opt.countdown,running:()=>!!deadline&&!paused,
  busy:()=>waiting||!!transition||!!drag||!!retryRelease,
  save:()=>save(false),
  start(ms){
   origin=-Math.PI/2;paused=0;deadline=Date.now()+ms
   save();respond('set')
  },
  adjust(delta){
   const now=Date.now(),before=remain(now),ms=before+delta
   if(!active()||!before||ms<=0||drag||notice)return
   focus.changed(before,ms)
   if(paused)paused=ms
   else deadline=now+ms
   save()
  }
 })
 let sent=0,stamp=null,retryAt=Infinity,offline=false,serial=Promise.resolve(),generation=0
 function send(cmd,time,vol=0){
  // Keep quick pause/resume and duration corrections in order.
  serial=serial.then(async()=>{
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),1100)
   try{
    const r=await fetch(reminderURL+cmd+'/'+time+'/'+vol,{method:'POST',credentials:'omit',
     referrerPolicy:'no-referrer',cache:'no-store',redirect:'error',keepalive:true,signal:controller.signal})
    return r.ok?await r.text():''
   }catch{return ''}finally{clearTimeout(timeout)}
  })
  return serial
 }
 function sync(leaving=false){
  if(!reminderURL)return
  if(expedite&&(leaving||stopped||document.hidden))expedite()
  if(notice)return
  const now=Date.now(),id=deadline,vol=level
  const mode=leaving||stopped||document.hidden?'sleep':'arm'
  const next=enabled()&&id?[mode,id,vol,opt.songmatch,opt.songfade,!!musicOn()].join('/'):''
  if(next===stamp&&now<retryAt)return
  if(sent&&(!next||sent!==id))send('cancel',sent)
  stamp=next;sent=next?id:0;retryAt=Infinity
  if(!next||id<=now){offline=false;return}
  send(cue(id,mode,now),id,vol).then(result=>{
   if(stamp!==next)return
   offline=result!=='armed'
   retryAt=Date.now()+(offline?4000:60000)
  })
 }
 // Recover the same pending alarm if WE re-creates the desktop renderer.
 function restore(){
  if(!ready||!enabled()||active()||notice||drag||waiting||received||checkingReturn)return
  if(retryRelease){notice=retryRelease;owner='helper';blend=1;dismiss(true);return}
  const token=generation
  checkingReturn=true
  send('current',1).then(async value=>{
   const id=Number(value)
   const stale=()=>token!==generation||active()||notice||drag||!enabled()||waiting||received
   if(!Number.isSafeInteger(id)||id<0||stale())return
   if(!id){
    if(!value)return
    const back=readCue(await send('resume',1))
    if(back?.id&&!stale())returnFromHelper(back)
    return
   }
   focus.close();deadline=id;save()
   if(id<=Date.now())song.pause()
  }).finally(()=>{checkingReturn=false})
 }
 function save(update=true){
  try{
   if(active()||notice||retryRelease)localStorage.setItem(store,JSON.stringify({deadline,paused,origin,notice,retryRelease,phase:focus.s.session}))
   else localStorage.removeItem(store)
  }catch{}
  if(update)sync()
 }
 try{
  const o=JSON.parse(localStorage.getItem(store))
  if(o&&[o.deadline,o.paused,o.origin].every(Number.isFinite)&&o.deadline>=0&&o.paused>=0){
   deadline=o.deadline;paused=o.paused;origin=o.origin%TAU
   if(!active()&&Number.isSafeInteger(o.notice)&&o.notice>0)notice=o.notice
   if(reminderURL&&!active()&&!notice&&Number.isSafeInteger(o.retryRelease)&&o.retryRelease>0)retryRelease=o.retryRelease
   if(reminderURL)sent=deadline
   if(active()||notice||retryRelease)focus.load(o.phase)
  }
 }catch{}
 function localAudio(){
  advanceMix()
  vocal.volume=level/100*blend
  if((!localTail&&(owner!=='local'||!notice))||!audible()||stopped||document.hidden){
   if(!vocal.paused)vocal.pause()
  }else if(vocal.paused){
   vocal.play().catch(()=>{})
  }
 }
 function acknowledge(id){
  if(!reminderURL||!id)return
  let retries=0
  const attempt=()=>send('ack',id).then(ok=>{if(!ok&&retries++<30)setTimeout(attempt,2000)})
  attempt()
 }
 function readCue(result){
  const [tag,ms,at,id,fade]=result.split('/')
  if(tag!=='at'||!(+ms>=0&&+ms<cycleMs&&+at>0))return null
  return {ms:+ms,at:+at,id:Number(id)||0,fade:fade==='0'?0:fadeMs}
 }
 const elapsed=c=>min(c.fade,max(0,Date.now()-c.at))
 const drift=(target,actual)=>(target-actual+cycleMs*1.5)%cycleMs-cycleMs*.5
 function align(c,warm=false){
  if(!c||!opt.songmatch||!musicOn())return
  const goal=(c.ms+(warm?min(900,max(0,Date.now()-c.at)):elapsed(c)))%cycleMs
  if(warm||song.paused||Math.abs(drift(goal,position()))>55)song.currentTime=goal/1000
 }
 // Start the decoder below audibility before the native track fades. Its
 // release response supplies the authoritative playback and fade clocks.
 async function preRoll(id,token){
  const cue=readCue(await send('position',id))
  if(!cue||cue.id||cue.ms>=186000||generation!==token||stopped||document.hidden||!musicOn()||!opt.songmatch)return
  const wait=ms=>new Promise(done=>setTimeout(done,ms))
  const rate=song.playbackRate,pitch=song.preservesPitch
  preparing=true;song.volume=cfg.volume*warmGain
  try{
   align(cue,true)
   await Promise.race([song.play(),wait(280)])
   const valid=()=>token===generation&&waiting&&!stopped&&!document.hidden&&!song.paused&&musicOn()
   if(!valid()||!Number.isFinite(rate))return
   // After a long suspension the decoder can report 'playing' while its
   // clock is frozen. Wait for sustained progress before handing audio back.
   const moving=async()=>{
    const start=Date.now(),limit=start+670
    let t=start,at=position(),stable=0
    while(valid()&&Date.now()<limit){
     await wait(38)
     const now=Date.now(),cur=position(),dt=now-t
     stable=!song.seeking&&song.readyState>=2&&Math.abs(drift(cur,at)-dt)<Math.max(19,dt*.32)?stable+dt:0
     if(stable>=105)return true
     at=cur;t=now
    }
    return false
   }
   if(!await moving()||!valid())return
   const error=()=>drift(cue.ms+Date.now()-cue.at,position())
   // Re-seek a cold decoder while the vocal track is still at full gain,
   // leaving time to verify the new clock before starting the crossfade.
   if(Math.abs(error())>100){
    song.currentTime=((cue.ms+Date.now()-cue.at)%cycleMs)/1000
    if(!await moving()||!valid())return
   }
   if(Math.abs(error())>12){
    const limit=Date.now()+430
    song.preservesPitch=false
    while(valid()&&Date.now()<limit){
     const lag=error()
     if(Math.abs(lag)<9)break
     song.playbackRate=1+max(-.4,min(.5,lag/97))
     await wait(18)
    }
    song.playbackRate=rate
    await wait(65)
   }
  }catch{}finally{
   if(Number.isFinite(rate))song.playbackRate=rate
   if(typeof pitch==='boolean')song.preservesPitch=pitch
  }
 }
 function returnFromHelper(c){
  if(!c||!c.id)return
  received=c.id;retryRelease=0
  const stillFading=c.fade&&elapsed(c)<c.fade
  if(opt.songmatch&&musicOn())align(c)
  blend=opt.songfade?1:0
  mixTo(0,opt.songfade&&c.fade>0,stillFading?c.at:Date.now())
  save(false)
  if(ready)audioState()
 }
 function reportReturn(){
  if(!received||transition||waiting||stopped||document.hidden)return
  if(musicOn()&&(song.paused||song.seeking||song.readyState<2))return
  const id=received
  received=0
  send('received',id)
 }
 function dismiss(manual=false){
  const id=notice
  if(!id)return
  const local=owner==='local',native=enabled()&&!local&&manual&&!localOnly
  const smooth=manual&&opt.songfade&&audible()
  retryRelease=native?id:0
  notice=0;owner='';checking=false;nextCheck=0;notified=0;localOnly=false
  const token=++generation
  focus.after(manual)
  save(false)
  if(manual)respond('ack')
  const resume=(ms,at,c=null)=>{
   if(token!==generation)return
   waiting=false;preparing=false
   if(c){
    align(c)
    if(c.id===id)received=id
   }else if(opt.songmatch&&musicOn()&&ms>=0&&Number.isFinite(ms))
    song.currentTime=((ms+min(500,max(0,Date.now()-at)))%cycleMs)/1000
   retryRelease=0;save(false)
   localTail=!!(local&&smooth&&blend>0)
   if(!localTail){vocal.pause();vocal.currentTime=0}
   mixTo(0,smooth&&(!c||c.fade!==0),c&&elapsed(c)<c.fade?c.at:Date.now())
   if(ready)audioState()
  }
  if(native&&(opt.songmatch||smooth)){
   waiting=true
   let sentRelease=false
   const finish=async()=>{
    if(sentRelease||token!==generation)return
    sentRelease=true;expedite=null
    let result=await send('release',id,smooth?1:0)
    if(!result)result=await send('release',id,smooth?1:0)
    const c=readCue(result)
    if(!c&&result!=='cleared')acknowledge(id)
    resume(-1,Date.now(),c)
   }
   // A pause can freeze decoder events and JS timers during pre-roll.
   // Submit the same release immediately in that case, once only.
   expedite=finish
   if(opt.songmatch&&musicOn()&&blend>.98&&song.paused&&typeof song.play==='function'&&!stopped&&!document.hidden){
    preRoll(id,token).then(finish,finish)
   }else finish()
  }else{
   // A local fallback may have taken over while the helper was starting.
   // Acknowledge the same ID there too so it cannot continue invisibly.
   if(!local||enabled())acknowledge(id)
   resume(local?vocal.currentTime*1000:-1,Date.now())
  }
 }
 function checkPlayer(){
  if(!notice||!audible()||checking||owner==='local')return
  if(!enabled()||localOnly){localStart();return}
  const id=notice,token=generation
  checking=true
  send(owner?'check':'claim',id,level).then(result=>{
   if(id!==notice||token!==generation)return
   checking=false
   if(result==='playing'||result==='armed'){
    owner='helper';nextCheck=Date.now()+(result==='armed'?250:450)
   }else if(result==='played'){
    checking=true
    send('resume',id).then(value=>{
     if(id!==notice||token!==generation)return
     checking=false
     const c=readCue(value)
     if(c?.id===id){
      notice=0;owner='';notified=0;generation++;focus.after(true);returnFromHelper(c)
     }else dismiss()
    })
   }else if(result==='local'||offline){
    localStart()
   }else{
    offline=true;nextCheck=Date.now()+450
   }
  })
 }
 function cancel(){deadline=paused=0;drag=null;focus.cancel();dismiss();save()}
 function apply(p){
  for(const id in opt)if(p[id])opt[id]=!!p[id].value
  focus.apply(p)
  if(p.timerlevel)level=max(0,min(100,Math.round(+p.timerlevel.value)))
  if(!opt.countdown){
   drag=null;dismiss()
   if(deadline){paused=remain();deadline=0;save()}
  }
  if(!audible()||(!opt.songfade&&localTail)){
   localTail=false;vocal.pause();vocal.currentTime=0
   mixTo(0,false)
  }
  if(notice){
   if(!audible()||(!opt.backgroundvoice&&(owner==='helper'||checking))){
    if(owner!=='local'&&!localOnly)acknowledge(notice)
    // A stopped native reminder is marked as played. If the user unmutes
    // this same notice, retain the acknowledgement button and play locally.
    localOnly=true
    owner='';generation++;checking=false
   }
   if(audible()&&(owner===''&&!transition||!opt.songfade))mixTo(1,false)
   nextCheck=0;localAudio()
  }
  if(ready)sync()
 }
 function step(){
  if(!opt.countdown||stopped||document.hidden)return
  const now=Date.now()
  advanceMix()
  reportReturn()
  focus.tick()
  if(deadline>now&&deadline-now<3000&&primed!==deadline){
   primed=deadline;retryAt=0
   if(!enabled())vocal.preload='auto'
  }
  if(deadline>now&&now>=retryAt)sync()
  if(deadline&&now>=deadline&&!drag?.moved){
   notice=deadline;generation++
   deadline=sent=0;stamp='';retryAt=Infinity;drag=null;save(false)
   delete touch.mem.active.journal
  }
  if(notice&&notified!==notice){
   notified=notice
   focus.close();focus.complete(notice)
   respond('due')
   if(audible())mixTo(1,opt.songfade&&now-notice<650)
  }
  if(notice&&now>=nextCheck)checkPlayer()
 }
 function control(x,y){
  if(!opt.countdown||openAmount<.4||touch.mem.panel>.25||waiting)return ''
  if(focus.s.panel&&!notice)return 'hold'
  x-=clockAt.x;y-=clockAt.y
  const r=hypot(x,y)
  if(notice)return Math.abs(x)<=68&&Math.abs(y-35)<=26?'dismiss':r<=126?'hold':''
  if(r>=86&&r<=126)return 'ring'
  if(active()&&Math.abs(y-37)<=19&&Math.abs(Math.abs(x)-36)<=33)return x<0?'toggle':'cancel'
  return ''
 }
 function begin(x,y){
  if(focus.hit(x,y))return false
  if(control(x,y)!=='ring')return false
  const a=Math.atan2(y-clockAt.y,x-clockAt.x),base=remain()
  drag={last:a,base,raw:base,origin:a-TAU*(base%hour)/hour,moved:false,wasPaused:paused>0}
  return true
 }
 function move(x,y){
  if(!drag)return false
  const a=Math.atan2(y-clockAt.y,x-clockAt.x)
  if(hypot(x-clockAt.x,y-clockAt.y)<38){drag.last=null;return true}
  if(drag.last!==null){
   const d=a-drag.last
   // Signed shortest step across the atan2 seam. Avoid counting a turn
   // when an impatient pointer crosses the centre in a single event.
   const delta=Math.atan2(sin(d),cos(d))
   if(Math.abs(delta)<=Math.PI*.82){
    drag.raw=max(0,drag.raw+hour*delta/TAU)
    if(!drag.raw&&delta<0)drag.origin=a
    if(Math.abs(drag.raw-drag.base)>=minute*.48)drag.moved=true
   }
  }else drag.origin=a-TAU*(drag.raw%hour)/hour
  drag.last=a
  return true
 }
 function release(x,y){
  if(!drag)return false
  move(x,y)
  const d=drag;drag=null
  if(d.moved){
   const ms=Math.round(d.raw/minute)*minute
   if(!ms){cancel();return true}
   focus.changed(d.base,ms)
   origin=d.origin%TAU
   paused=d.wasPaused?ms:0
   deadline=paused?0:Date.now()+ms
   save()
   if(deadline)respond('set')
  }
  return true
 }
 function tap(x,y){
  const key=focus.hit(x,y)
  if(key)return focus.tap(key)
  switch(control(x,y)){
   case 'cancel':cancel();return true
   case 'toggle':
    if(paused){deadline=Date.now()+paused;paused=0}
    else if(deadline){paused=remain();deadline=0}
    save();return true
   case 'dismiss':dismiss(true);return true
   case 'hold':return true
   case 'ring':return true
  }
  return false
 }
 function display(now){
  if(!opt.countdown)return null
  const setting=drag?.moved
  if(!active()&&!setting&&!notice)return null
  const ms=setting?drag.raw:remain(now)
  const seconds=setting?60*Math.round(ms/minute):Math.ceil(ms/1000)
  const text=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(x=>String(x).padStart(2,'0')).join(':')
  const mode=notice?'done':setting?'edit':paused?'paused':'run'
  const phase=setting||offline&&!notice?'':focus.title(mode)
  return {mode,ms,text,phase,start:setting?drag.origin:origin,key:mode+text+phase+(offline?'-offline':'')}
 }
 function labels(c,s,d){
  c.save();c.scale(s,s);c.shadowBlur=(finish.astraldial?3.5:7)*s
  const edit=d.mode==='edit',done=d.mode==='done',hold=d.mode==='paused'
  const label=(str,x,y,size,color)=>{
   c.fillStyle=color;c.font='500 '+size+'px "Microsoft YaHei",sans-serif'
   c.fillText(str,x,y)
  }
  label(d.phase||(done?'时 间 到':edit?'设 定 时 长':hold?'已 暂 停':offline?'仅桌面提醒':'倒 计 时'),0,-43,15,'#ffd5ef')
  // Keep each numeral in a fixed slot as the seconds tick over.
  const digit=min(20,160/(d.text.length-1))
  c.font=finish.astraldial?'400 '+digit*1.85+'px "Times New Roman",serif':'600 '+digit*1.68+'px "Segoe UI",Arial,sans-serif'
  c.fillStyle='#fff9ff';c.shadowBlur=(finish.astraldial?3:5)*s
  if(finish.astraldial)c.shadowColor='#140f33'
  let left=-(d.text.length-1)*digit/2
  for(const ch of d.text){
   const step=ch===':'?digit/2:digit
   c.fillText(ch,left+step/2,-6)
   left+=step
  }
  if(done){
   if(finish.astraldial)astral.band(c,0,35,123,34,1,'main')
   else{
    c.beginPath();c.arc(37,35,17,-Math.PI/2,Math.PI/2);c.arc(-37,35,17,Math.PI/2,Math.PI*1.5);c.closePath()
    c.fillStyle='#fa87c840';c.fill();c.lineWidth=1.2;c.strokeStyle='#ffd6f2';c.stroke()
   }
   label('我知道了',0,34,16,'#fff3fa')
  }else if(edit){
   label(!d.ms||d.ms<minute/2?'松开取消':paused?'松开保存':'松开开始',0,34,15,'#ffdeef')
  }else{
   for(const x of [-36,36]){
    if(finish.astraldial)astral.band(c,x,37,62,26,1,x<0?'soft':'cool')
    else{
    c.beginPath();c.arc(x+15,37,13,-Math.PI/2,Math.PI/2);c.arc(x-15,37,13,Math.PI/2,Math.PI*1.5);c.closePath()
    c.fillStyle=x<0?'#eb98de33':'#e3b7ff12';c.fill()
    c.strokeStyle=x<0?'#ffcbefb8':'#e4cffd73';c.lineWidth=1;c.stroke()
    }
    label(x<0?(hold?'继续':'暂停'):'取消',x,37,14,'#fff4ff')
   }
  }
  c.restore()
 }
 function trail(d,op){
  const done=d.mode==='done',turns=d.ms/hour,n=Math.floor(turns),part=turns-n
  const end=d.start+TAU*part
  g.save()
  if(opt.timertrail){
   const tint=k=>k<=0?0:.24+.69*(k-1)/(k+1.2)
   const base=tint(n),more=tint(n+1)
   const band=(a,b,alpha)=>{
    if(alpha<=0||b-a<.00001)return
    g.globalAlpha=op*alpha;g.beginPath();g.arc(0,0,104.5,a,b,false);g.stroke()
   }
   g.lineWidth=finish.astraldial?8:14;g.strokeStyle='#ff8ec8';g.shadowColor='#ff76c5';g.shadowBlur=10
   if(done)band(0,TAU,.64+.17*sin(Date.now()*.005))
   else{
    band(0,TAU,base)
    band(d.start,end,(more-base)/(1-base))
   }
  }
  if(!done){
   g.globalAlpha=op;g.shadowBlur=7;g.shadowColor='#ff9eca'
   g.translate(105*cos(end),105*sin(end));g.rotate(end)
   g.fillStyle='#ffddf4';g.beginPath();g.moveTo(-8,0);g.lineTo(0,-5);g.lineTo(8,0);g.lineTo(0,5);g.closePath();g.fill()
  }
  g.restore()
 }
 return {opt,focus,apply,alarm,step,begin,move,release,tap,display,labels,trail,sync,restore,replacesMusic,localAudio,musicGain,
  confirmHit:(x,y)=>!!notice&&control(x,y)==='dismiss',
  abort(){drag=null},get dragging(){return !!drag}}
}
