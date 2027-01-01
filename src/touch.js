'use strict';
// Defaults also drive the editor controls in project.json (work/touch/build.cjs).
const touchSettings={
 touchpanel:'轻触与陪伴',
 tapclock:[true,'轻点身体 · 时钟与日期'],
 tapvoice:[true,'轻点身体 · 语音'],
 headtap:[true,'轻点发顶 · 星光'],
 stroke:[true,'来回轻抚发顶 · 落花'],
 cheek:[true,'轻点脸颊 · 害羞回应'],
 closeeyes:[true,'互动时轻闭双眼'],
 rose:[true,'互动时脸颊泛红'],
 strand:[true,'划过长发 · 发梢流光'],
 holdhand:[true,'上方手掌 · 牵手光带'],
 giveflower:[true,'下方手掌 · 赠送水晶花'],
 ripple:[true,'掌间晶体 · 记忆涟漪'],
 combo:[true,'连续轻点三次 · 特殊回应'],
 longhold:[true,'按住角色一秒 · 安静陪伴'],
 glint:[true,'点击位置的星屑'],
 safeinput:[true,'忽略拖选与误触'],
 cooldown:[true,'重复互动冷却'],
 voicepanel:'语音与问候',
 contextvoice:[true,'按互动情景挑选语音'],
 firsthello:[true,'每日首次轻点身体 · 问候'],
 morning:[true,'清晨问候 · 5 至 10 时'],
 night:[true,'深夜问候 · 22 至 5 时'],
 idleline:[false,'互动后安静 15 分钟 · 主动搭话一次'],
 recordpanel:'回忆与星空',
 journal:[true,'轻点腰花 · 回忆星盘'],
 affection:[true,'好感度与阶段特效'],
 together:[true,'记录相伴天数与时长'],
 weekly:[true,'每相伴七天 · 流星雨'],
 constellation:[true,'每日寻星 · 点亮五颗菱星'],
 starwander:[true,'寻星 · 轻微漂移'],
 starhint:[true,'寻星 · 靠近时泛光'],
 shower:[true,'集齐星星 · 流星雨'],
 cycle:[true,'随本地时间变化的天光'],
 birthdayfx:[true,'生日祝福与花雨'],
 birthday:['','生日月日（例如 06-18）'],
 datefx:[true,'纪念日祝福与花雨'],
 specialday:['','纪念日月日（留空为初遇周年）'],
 clearable:[false,'允许重置记录 · 长按星盘再确认']
};
function createTouch(){
 const opts=Object.fromEntries(Object.entries(touchSettings).filter(([,s])=>Array.isArray(s)).map(([k,v])=>[k,v[0]]))
 const dbKey='cyrene.starsea.memories.v2';
 const fresh=()=>({dates:[],seconds:0,score:0,day:'',earned:0,puzzle:0,flower:0,welcomed:{},fest:[],first:'',lastWeek:0,weekCount:0,weekDate:""})
 let record=fresh()
 try{
  const saved=JSON.parse(localStorage.getItem(dbKey))
  if(saved&&Array.isArray(saved.dates)&&Array.isArray(saved.fest)&&saved.welcomed&&Number.isFinite(saved.score)&&Number.isFinite(saved.seconds))Object.assign(record,saved)
 }catch{}
 const levelNames=['初遇','相识','相伴','铭记','永恒'],thresholds=[0,8,24,52,90]
 const level=()=>opts.affection?thresholds.reduce((k,v,i)=>record.score>=v?i:k,0):0
 const write=()=>{try{localStorage.setItem(dbKey,JSON.stringify(record))}catch{}}
 const key=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
 const md=s=>{let z=String(s).trim().match(/^(\d{1,2})[-/.月](\d{1,2})日?$/);return z?z[1].padStart(2,'0')+'-'+z[2].padStart(2,'0'):''}
 const mem={time:0,P:null,active:{},pointer:null,down:null,press:[],day:'',hour:12,game:[],nextCheck:0,
  shy:0,lid:0,path:[],last:{},warm:0,panel:0,
  nextSave:30,entered:false,dirty:false,canReset:0,idleAt:Infinity,voiceAt:-10}
 const age=id=>mem.active[id]?mem.time-mem.active[id].at:Infinity
 const envelope=(id,rise,fall,end)=>{const t=age(id);return t<end?ease(0,rise,t)*ease(end,fall,t):0}
 function fire(id,life,props={}){
  mem.active[id]={at:mem.time,life,...props}
 }
 const anchor=(x,y,P=mem.P)=>{
  if(!P)return [x,y]
  const local=[];localPose(x,y,P,local);x=local[0];y=local[1]
  return [924+P.tx+P.c*(x-924)-P.s*(y-536),536+P.ty+P.s*(x-924)+P.c*(y-536)]
 }
 function rest(x,y){
  const P=mem.P;if(!P)return [x,y]
  const dx=x-924-P.tx,dy=y-536-P.ty
  const q=P.scale*P.scale
  const a=924+(P.c*dx+P.s*dy)/q,b=536+(-P.s*dx+P.c*dy)/q,pt=[]
  localPose(a,b,P,pt)
  const u=2*a-pt[0],v=2*b-pt[1]
  localPose(u,v,P,pt)
  return [a+u-pt[0],b+v-pt[1]]
 }
 function syncDay(d=new Date()){
  const today=key(d)
  mem.hour=d.getHours()+d.getMinutes()/60;mem.nextCheck=mem.time+12
  if(mem.day===today)return
  mem.day=today;mem.pops=Array(5).fill(-Infinity);delete mem.active.finish
  mem.entered=false
  if(record.day!==today){
    record.day=today;record.earned=0;record.puzzle=0;record.flower=0;record.fest=[];record.welcomed={}
  }
  layout()
 }
 // Date-local streams keep positions stable through reloads and don't affect
 // the ambient sky, voice shuffle or the random sequence used by the shower.
 function daily(stream){
  let seed=Number(mem.day.replace(/-/g,''))^stream
  return ()=>{
   let x=seed=(seed+0x6d2b79f5)|0
   x=Math.imul(x^(x>>>15),x|1)
   x^=x+Math.imul(x^(x>>>7),x|61)
   return ((x^(x>>>14))>>>0)/4294967296
  }
 }
 function layout(){
  const rand=daily(701),style=daily(2683),rain=daily(9167)
  // Clear patches from the union of the rig's animated alpha masks, in
  // stage coordinates. Leave room for clock, title, screen edges and taskbar.
  const patches=[
   [118,-180,1040,-54],[1060,-180,1220,-140],[1470,-180,1615,-151],
   [120,-54,322,97],[665,-54,723,39],[327,-49,396,-13],
   [120,693,332,902],[1760,718,1812,764]
  ]
  // On extra-wide monitors the upper and lower sky may both be cropped.
  // The title's right edge, the gap above the hands and left margin remain.
  if(view.h<790&&!view.fit)patches.push(
   [96,186,126,268],[302,273,348,360],[387,465,439,498],
   [679,181,690,200],[48,210,57,607],[283,406,319,462])
  const samples=[]
  for(let [x1,y1,x2,y2] of patches){
   if(view.fit){
    const z=view.fit.scale
    x1=960+z*(x1-960);x2=960+z*(x2-960)
    y1=view.y+z*(y1+216);y2=view.y+z*(y2+216)
   }
   const l=max(view.x+47,x1),r=min(view.x+view.w-47,x2)
   const top=max(view.y+37,y1),bottom=min(view.y+view.h-68,y2)
   if(l>r||top>bottom)continue
   const amount=14+Math.ceil((r-l)*(bottom-top)/930)
   for(let k=0;k<amount;k++){
    const x=l+(r-l)*rand(),y=top+(bottom-top)*rand()
    if(view.fit&&x<425&&y>5&&y<706)continue
    if(!finish.skyclock&&finish.astralfocus&&hypot(x-506,y-max(view.y+154,91))<171)continue
    if(hypot(x-clockAt.x,y-clockAt.y)<181||hypot(x-506,y-136)<171||hypot(x-215,y-45)<36)continue
    samples.push([x,y])
   }
  }
  mem.skySlots=samples
  const pts=[]
  // Random sequential inhibition. Relax the spacing only on narrow crops.
  for(const spacing of [148,104,76,63]){
   const pool=samples.slice()
   while(pts.length<5&&pool.length){
    const p=pool.splice(Math.floor(rand()*pool.length),1)[0]
    if(pts.every(q=>hypot(p[0]-q[0],p[1]-q[1])>spacing))pts.push(p)
   }
  }
  // Last resort for unusually small custom render targets.
  if(pts.length<5){
   pts.length=0
   for(let i=0;i<5;i++)pts.push([view.x+44+rand()*17,view.y+view.h*(.12+i*.18+(rand()-.5)*.04)])
  }
  mem.orbits=pts.map(([x,y])=>({
   x,y,phase:TAU*style(),delay:TAU*style(),speed:.26+.25*style(),
   size:11+3.5*style(),tint:['#f898cb','#9acbff','#d5a2ff','#ffcfab'][Math.floor(style()*4)],
   width:3.2+3.7*style(),height:2.5+2.2*style(),hover:0,clock:mem.time
  }))
  mem.game=pts
  mem.rain=Array.from({length:18+Math.floor(rain()*10)},()=>Array.from({length:6},rain))
  moveStars(0)
 }
 function moveStars(dt){
  const m=mem,p=m.pointer
  for(let i=0;i<5;i++){
   const s=m.orbits[i],a=m.game[i],hit=record.puzzle>>i&1
   const dist=p?hypot(p.x-a[0],p.y-a[1]):Infinity
   const near=hit?0:ease(74,23,dist)
   s.hover+=((opts.starhint?near:0)-s.hover)*(1-Math.exp(-dt*10))
   if(!hit&&opts.starwander)s.clock+=dt*(1-near)
   const t=s.clock*s.speed
   a[0]=s.x+(opts.starwander?s.width*(.72*sin(t+s.phase)+.28*sin(1.69*t+s.delay)):0)
   a[1]=s.y+(opts.starwander?s.height*cos(t*1.31+s.delay):0)
  }
 }
 function award(n){
  if(!opts.affection||record.earned>=12||record.score>=90)return
  const prev=level()
  let points=Math.min(12-record.earned,n,90-record.score)
  record.earned+=points;record.score+=points;mem.dirty=true
  if(prev!==level())fire('advance',4.8,{rank:level()})
 }
 function visit(){
  if(!mem.entered){
   mem.entered=true
   if(!record.first&&(opts.together||opts.datefx))record.first=mem.day
   if(opts.together&&!record.dates.includes(mem.day))record.dates.push(mem.day)
   if(opts.weekly&&record.weekDate!==mem.day){record.weekCount++;record.weekDate=mem.day}
   if(!record.earned)award(3)
   mem.dirty=true
  }
 }
 function calendar(){
  const today=mem.day.slice(5),n=record.weekCount
  const b=opts.birthdayfx&&md(opts.birthday)===today
  const a=opts.datefx&&(opts.specialday.trim()?md(opts.specialday)===today:record.first!==mem.day&&record.first.slice(5)===today)
  const w=opts.weekly&&n>0&&n%7===0&&record.lastWeek<n
  for(const [flag,id,words] of [[b,'birthdayfx','生日快乐'],[a,'datefx','纪念日快乐'],[w,'weekly','相伴第 '+n+' 天']]){
   if(!flag||record.fest.includes(id))continue
   if(id==='weekly')record.lastWeek=n
   record.fest.push(id);mem.dirty=true;fire('festival',6.8,{id,words})
   return true
  }
  return false
 }
 function point(x,y){
  const [a,b]=rest(x,y),inside=(u,v,w,h)=>((a-u)/w)**2+((b-v)/h)**2<=1
  if(hypot(x-gem[0],y-gem[1])<43*(mem.P?.scale??1))return 'ripple'
  if(mem.panel>.25&&hypot(x-journalAt().x,y-journalAt().y)<123)return 'panel'
  if(mem.panel<.25&&openAmount>.4&&hypot(x-clockAt.x,y-clockAt.y)<108)return 'clock'
  if(opts.constellation){
   let i=mem.game.findIndex(p=>hypot(p[0]-x,p[1]-y)<27)
   if(i>=0)return 'star'+i
  }
  if(companion.hit(x,y))return 'visitor'
  if(!parts.some(p=>p.pick(x,y)))return ''
  if(inside(952,599,56,58))return 'journal'
  if(inside(532,400,120,53)||inside(549,436,59,37))return 'giveflower'
  if(inside(610,321,91,71)||inside(645,370,55,44))return 'holdhand'
  if(inside(841,261,84,76)&&b>212)return 'cheek'
  if(inside(846,165,134,100)||inside(835,92,90,73))return 'headtap'
  return 'body'
 }
 const pool={
  headtap:[5,8,9,13,37],stroke:[5,9,17,29,32],cheek:[18,19,5,7,29,28],holdhand:[15,31,39,40,9],
  giveflower:[20,13,24,36,21],ripple:[11,35,1,22,23,3],longhold:[9,8,40,15,39],combo:[7,37,5,29,38],
  finish:[38,36,35,24,31],idleline:[5,7,32,14],birthdayfx:[20,21,28],datefx:[35,22,26],weekly:[30,26,25]
 }
 function phrase(id){
  if(!cfg.voice||cfg.voicelevel<=0||!speech.paused||voicePending)return
  if(opts.cooldown&&mem.time-mem.voiceAt<.65)return
  let mark,preferred=[]
  if(id==='body'){
   let h=mem.hour
   if(opts.morning&&h>=5&&h<10&&!record.welcomed.morning){preferred=[27,34,4];mark='morning'}
   else if(opts.night&&(h<5||h>=22)&&!record.welcomed.night){preferred=[16,33,8];mark='night'}
   else if(opts.firsthello&&!record.welcomed.firsthello){preferred=[4,6,10];mark='firsthello'}
  }
  if(!preferred.length&&opts.contextvoice)preferred=pool[id]||[]
  if(playVoice(preferred,()=>{
   if(mark){record.welcomed[mark]=true;record.welcomed.firsthello=true;write()}
  }))mem.voiceAt=mem.time
 }
 function collect(i){
  let bit=1<<i;if(record.puzzle&bit)return false
  record.puzzle|=bit;mem.pops[i]=mem.time
  if(record.puzzle===31){
   record.flower=i
   fire('finish',6.9);award(2)
  }
  companion.react(record.puzzle===31?'finish':'star',...mem.game[i])
  write();return true
 }
 function reset(){
  timer.focus.reset()
  record=fresh();mem.day='';syncDay();write()
  mem.canReset=0;mem.entered=false;mem.warm=0
  mem.active={};fire('journal',5,{cleared:true})
 }
 function act(id,x,y){
  if(stopped||document.hidden||!ready||!id)return false
  if(id==='panel'){
    if(mem.canReset>mem.time&&hypot(x-journalAt().x,y-journalAt().y)<59){reset();return true}
    mem.canReset=0;delete mem.active.journal;return true
  }
  if(id==='clock'){visibleClock=false;return true}
  if(id==='visitor'){
   const k=companion.state.visitor?.rare?'rareCount':'wishCount'
   if(!companion.catchStar())return false
   if(companion.opt.eventcount){record[k]=(record[k]||0)+1;write()}
   return true
  }
  if(id.startsWith('star'))return opts.constellation&&collect(+id.slice(4))
  if(id==='journal'&&opts.journal){
   if(mem.active.journal){delete mem.active.journal;mem.canReset=0}
   else fire('journal',8)
   return true
  }
  if(id==='journal')return false
  if(id!=='body'&&!opts[id])return false
  const now=mem.time
  if(id!=='body'&&opts.cooldown&&now-(mem.last[id]??-30)<({giveflower:4.7,holdhand:2,ripple:1.3,stroke:2.2}[id]||.72))return false
  mem.last[id]=now
  const quiet=id==='stroke'||id==='longhold'
  let talk=true
  if(id==='body'){
   if(!opts.tapclock&&!opts.tapvoice&&!opts.glint)return false
   if(opts.tapclock&&!cfg.always){visibleClock=!visibleClock;delete mem.active.journal}
   talk=opts.tapvoice&&(!opts.tapclock||visibleClock||cfg.always)
  }else{
   const life={longhold:3,headtap:2.15,cheek:2.55,stroke:2.8,combo:3.2,giveflower:5.6,holdhand:4.2,ripple:3.25}[id]
   fire(id,life,{x,y,from:rest(x,y),tx:x,ty:y})
  }
  if(opts.glint&&!quiet)clickFx={x,y,age:0}
  visit()
  if(now-(mem.last.point??-20)>10){award(1);mem.last.point=now}
  if(!quiet&&age('festival')>7)calendar()
  if(id!=='stroke'||mem.down){
   mem.idleAt=now+900
   audioState()
   if(talk)phrase(id==='body'&&age('festival')<.1?mem.active.festival.id:id)
  }
  if(mem.dirty){write();mem.dirty=false}
  return true
 }
 function tap(x,y){
  if(!ready||document.hidden)return false
  if(timer.confirmHit(x,y))return timer.tap(x,y)
  if(stopped)return false
  if(timer.tap(x,y))return true
  syncDay()
  let id=point(x,y)
  if(!id)return false
  if(opts.combo&&['headtap','cheek','body','holdhand','giveflower'].includes(id)){
   mem.press=mem.press.filter(p=>mem.time-p.t<1.7&&hypot(x-p.x,y-p.y)<100)
   mem.press.push({t:mem.time,x,y})
   if(mem.press.length===3){mem.press=[];return act('combo',x,y)}
  }
  return act(id,x,y)
 }
 function input(e){
  const box=stage.getBoundingClientRect()
  return [view.x+(e.clientX-box.left)*view.w/box.width,view.y+(e.clientY-box.top)*view.h/box.height]
 }
 function move(x,y){
  if(!ready||stopped||document.hidden)return
  const m=mem.pointer,now=mem.time
  mem.pointer={x,y,t:now}
  if(timer.move(x,y))return
  if(mem.down&&hypot(x-mem.down.x,y-mem.down.y)>12)mem.down.moved=true
  if(!m||hypot(x-m.x,y-m.y)>105||now-m.t>.46){mem.path=[];return}
  const [a,b]=rest(x,y)
  if(opts.stroke&&((a-842)/132)**2+((b-161)/79)**2<1&&b<216){
   mem.path=mem.path.filter(p=>now-p.t<1.45)
   if(mem.path.length===0||Math.abs(mem.path[mem.path.length-1].x-x)>3)mem.path.push({x,t:now})
   const path=mem.path.map(p=>p.x)
   if(path.length>=5){
    const first=path[0],lo=min(...path),hi=max(...path)
    if((hi-first>46&&hi-x>38)||(first-lo>46&&x-lo>38)){
     if(act('stroke',x,y)&&mem.down)mem.down.used=true
     mem.path=[]
    }
   }
  }else mem.path=[]
  if(opts.strand&&a>1040&&a<1780&&b>224&&b<535&&now-(mem.last.strand||-10)>.16){
    const piece=parts.find(p=>p.id==='tress')
    if(piece&&piece.pick(x,y)){
     mem.last.strand=now
     mem.hair={at:now,x:a,y:b}
    }
  }
 }
 function down(x,y){
  if(!ready||document.hidden)return
  if(timer.confirmHit(x,y)){
   mem.down={x,y,at:mem.time,id:'acknowledge'};mem.cancelClick=false
   return
  }
  if(stopped)return
  const shortcut=timer.focus.hit(x,y)
  if(shortcut){
   mem.down={x,y,at:mem.time,id:'shortcut',shortcut};mem.cancelClick=false
   mem.pointer={x,y,t:mem.time};return
  }
  const ring=timer.begin(x,y)
  mem.down={x,y,at:mem.time,id:ring?'timer':point(x,y)};mem.cancelClick=false
  mem.pointer={x,y,t:mem.time}
 }
 function up(x,y){
  const d=mem.down;if(!d)return
  if(d.id==='shortcut'){
   mem.down=null;mem.cancelClick=true
   if(!stopped&&!document.hidden&&(!opts.safeinput||!d.moved&&hypot(d.x-x,d.y-y)<=12)&&timer.focus.hit(x,y)===d.shortcut)timer.tap(x,y)
   return
  }
  // Wallpaper Engine may deliver a down/up pair without a separate click.
  // Allow movement inside the button, never a drag starting outside it.
  if(d.id==='acknowledge'){
   mem.down=null;mem.cancelClick=true
   if(!document.hidden&&timer.confirmHit(x,y))timer.tap(x,y)
   return
  }
  mem.cancelClick=timer.release(x,y)||d.id==='timer'||d.used||opts.safeinput&&(d.moved||hypot(d.x-x,d.y-y)>12)
  mem.down=null
 }
 function release(){
  timer.abort()
  mem.down=null;mem.pointer=null;mem.path=[];mem.press=[]
  mem.hair=null;mem.cancelClick=false;mem.idleAt=Infinity;mem.canReset=0
  if(mem.dirty){write();mem.dirty=false}
 }
 function listen(){
  stage.addEventListener('mousedown',e=>{if(e.button===0)down(...input(e))})
  stage.addEventListener('mousemove',e=>move(...input(e)))
  window.addEventListener('mouseup',e=>{if(e.button===0)up(...input(e))})
  stage.addEventListener('click',e=>{
   if(e.button!==0)return
   if(mem.cancelClick){mem.cancelClick=false;return}
   tap(...input(e))
  })
  stage.addEventListener('mouseleave',()=>{timer.abort();mem.pointer=null;mem.down=null;mem.path=[]})
  window.addEventListener('blur',release);window.addEventListener('pagehide',release)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)release();else syncDay()})
 }
 function step(dt){
  const m=mem,d=m.down
  const p=m.pointer
  const proximity=p&&openAmount>.1?ease(179,121,hypot(p.x-clockAt.x,p.y-clockAt.y)):0
  m.dialNear=(m.dialNear||0)+(proximity-(m.dialNear||0))*(1-Math.exp(-dt*12))
  const t=m.time+=dt
  const opened=openAmount>.08
  if(opened&&!m.sawClock)m.dialShown=t
  m.sawClock=opened
  const calm=finish.quietwork&&timer.focus.working()?1:0
  m.calm=(m.calm||0)+(calm-(m.calm||0))*(1-Math.exp(-dt*(calm?1.55:2.4)))
  if(t>=m.nextCheck)syncDay()
  if(opts.constellation)moveStars(dt)
  if(t>5&&!m.entered&&(opts.together||opts.affection||opts.weekly))visit()
  if(m.entered){
   if(opts.together){record.seconds+=dt;m.dirty=true}
   if(opts.affection&&record.earned<12){
    m.warm+=dt
    if(m.warm>=1200){m.warm-=1200;award(1)}
   }
  }
  if(t>=m.nextSave){if(m.dirty)write();m.dirty=false;m.nextSave=t+30}
  for(const [id,o] of Object.entries(m.active))if(t-o.at>=o.life)delete m.active[id]
  if(m.hair&&t-m.hair.at>.94)m.hair=null
  if(d&&!d.moved&&!d.used&&d.id){
   if(d.id==='panel'&&opts.clearable&&m.active.journal&&t-d.at>2.5){
    m.canReset=t+4;d.used=true;fire('journal',6)
   }else if(opts.longhold&&t-d.at>=.93&&['body','headtap','cheek','holdhand','giveflower'].includes(d.id)){
    d.used=true;act('longhold',d.x,d.y)
   }
  }
  if(opts.idleline&&t>=m.idleAt&&speech.paused){m.idleAt=Infinity;phrase('idleline')}
  for(const id of ['giveflower','holdhand']){
   let o=m.active[id]
   if(!o||!m.pointer)continue
   let v=m.pointer,dx=v.x-o.x,dy=v.y-o.y
   let dist=hypot(dx,dy),scale=min(1,(id==='holdhand'?355:405)/max(1,dist))
   let mix=1-Math.exp(-dt*(id==='holdhand'?6.6:3.2))
   o.tx+=mix*(o.x+dx*scale-o.tx);o.ty+=mix*(o.y+dy*scale-o.ty)
  }
  m.panel=sat(m.panel+(m.active.journal?1:-1)*dt*3.5)
  m.lid=opts.closeeyes?max(envelope('headtap',.16,.57,.98),envelope('cheek',.13,.26,.51),envelope('stroke',.23,1.27,1.78),
   envelope('combo',.13,.36,.67),envelope('longhold',.31,1.82,2.48)):0
  m.shy=opts.rose?max(envelope('cheek',.45,1.3,2.54),envelope('combo',.33,1.87,3.05),.64*envelope('stroke',.41,1.64,2.76)):0
  companion.step(dt)
 }
 function apply(props){
  for(const id in opts){
   if(!props[id])continue
   const val=props[id].value
   const changed=val!==opts[id]
   opts[id]=typeof opts[id]==='string'?String(val||'').trim():!!val
   if(changed&&['together','affection','weekly'].includes(id))mem.entered=false
   if(!opts[id]){
    delete mem.active[id]
    if(id==='constellation'){mem.pops.fill(-Infinity);delete mem.active.finish}
    if(id==='stroke')mem.path=[]
    if(id==='strand')mem.hair=null
    if(id==='combo')mem.press=[]
    if(id==='affection')delete mem.active.advance
    if(id==='journal'){mem.panel=0;mem.canReset=0}
    if(id==='clearable')mem.canReset=0
    if(id==='closeeyes')mem.lid=0
    if(id==='rose')mem.shy=0
    if(id==='tapclock')visibleClock=false
    if(id==='glint')clickFx=null
    if(id==='longhold'&&mem.down)mem.down.used=true
    if(id==='idleline')mem.idleAt=Infinity
    if(mem.active.festival?.id===id)delete mem.active.festival
   }
  }
  if(props.framing)layout()
 }
 syncDay()
 return {opts,mem,age,envelope,anchor,level,levelNames,thresholds,get data(){return record},layout,listen,apply,step,move,down,up,tap,point,release,syncDay}
}
