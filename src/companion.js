'use strict'
// No actor geometry is changed here. Targets are stage positions, moods are
// weights on the existing eyelid, mouth, cheek and brow drawings.
const companionSettings={
 attentionpanel:'相伴 · 目光与心情',
 gazehover:'靠近菱星 · 偶尔看向它',
 gazecollect:'点亮星星 · 看向掌心再回望',
 staremotion:'点亮星星 · 微笑与惊喜',
 stardust:'点亮星星 · 星光飞向掌心',
 gazedial:'调整倒计时 · 看向表盘',
 gazetimeup:'时间到 · 看表盘再回望',
 gazeack:'确认提醒 · 温柔回望',
 acksmile:'确认提醒 · 闭眼微笑',
 ackwave:'确认提醒 · 晶体涟漪',
 speechlook:'对话 · 说话时回望',
 speechfeel:'对话 · 随台词改变神情',
 replypanel:'相伴 · 情景语音',
 starline:'寻星时偶尔回应',
 finishline:'集齐五颗 · 语音回应',
 setline:'设置倒计时 · 偶尔回应',
 ackline:'确认提醒 · 偶尔回应',
 skymessage:'接住流星或稀有星 · 语音回应',
 stillpanel:'自然待机',
 freegaze:'静候时偶尔欣赏星空',
 idlesmile:'静候时偶尔浅笑',
 variedblink:'不定时自然眨眼',
 softblink:'偶尔轻眨',
 doubleblink:'偶尔连续眨眼',
 softpace:'待机动作 · 轻微节奏变化',
 eventpanel:'星空奇遇',
 wishmeteor:'偶遇流星 · 轻点许愿',
 rarestar:'稀有星辰 · 粉晶、暖金与虹彩',
 eventgaze:'星空奇遇 · 目光跟随',
 eventmood:'星空奇遇 · 惊喜回应',
 eventcount:'在回忆星盘记录奇遇次数'
}
function createCompanion(){
 const opt=Object.fromEntries(Object.keys(companionSettings).filter(k=>!k.endsWith('panel')).map(k=>[k,true]))
 const m=touch.mem,R=(a,b)=>a+(b-a)*Math.random(),pick=a=>a[Math.floor(R(0,a.length))]
 const state={action:null,flight:[],hover:'',hoverAt:0,hoverReady:0,nextRest:R(8,17),idle:null,
  nextBlink:R(1.5,4),blink:null,blinkDepth:0,nextVoice:0,pending:null,look:null,
  smile:0,peace:0,wide:0,lid:0,wave:-Infinity,visitor:null,burst:null,
  nextMeteor:R(28,56),nextRare:R(114,225),pacePhase:R(0,TAU)}
 const b=state
 const gazeKeys={star:'gazecollect',finish:'gazecollect',set:'gazedial',due:'gazetimeup',ack:'gazeack',wish:'eventgaze',rare:'eventgaze',hover:'gazehover'}
 const replies={
  star:['starline',.30,[16,23,36],.83],finish:['finishline',1,[38,37,35,36,31],.45],
  set:['setline',.56,[12,9,8],.52],ack:['ackline',.48,[34,31,26],1.65],
  wish:['skymessage',.84,[30,35,26,23],.53],rare:['skymessage',.92,[36,13,37,38],.53]
 }
 function apply(p){
  for(const id in opt)if(p[id])opt[id]=!!p[id].value
  if(!opt.stardust)b.flight.length=0
  if(!opt.ackwave)b.wave=-Infinity
  if(!opt.acksmile)b.lid=0
  if(!opt.variedblink){b.blink=null;b.blinkDepth=0}
  if(b.pending&&!opt[b.pending.key])b.pending=null
  if(b.visitor&&!opt[b.visitor.key])b.visitor=null
  if(b.burst&&!opt[b.burst.key])b.burst=null
 }
 const shape=(t,a,c,d)=>ease(0,a,t)*ease(d,c,t)
 function react(id,x,y){
  const t=m.time
  b.action={id,t,x,y};b.idle=null;b.nextRest=t+R(10,21);b.hoverReady=t+3
  if(id==='star'||id==='finish'){
   const len=hypot(gem[0]-x,gem[1]-y)
   b.action.path={x,y,t,life:min(1.62,.82+len/1600),phase:R(0,TAU)}
   if(opt.stardust)b.flight.push(b.action.path)
  }
  if(id==='ack'&&opt.ackwave)b.wave=t
  if(id==='hover')return
  b.pending=null
  const r=replies[id]
  if(!r||!opt[r[0]]||!cfg.voice||!cfg.voicelevel||!touch.opts.contextvoice)return
  if(id!=='finish'&&(!speech.paused||voicePending))return
  if(id!=='finish'&&(t<b.nextVoice||t-m.voiceAt<5||Math.random()>=r[1]))return
  const travel=b.action.path?.life
  const delay=travel?travel+(id==='finish'?.18:.09):r[3]
  b.pending={key:r[0],id,choices:r[2],at:t+delay,until:t+5.4,voiceAt:m.voiceAt}
 }
 function speak(){
  const p=b.pending
  if(!p||m.time<p.at)return
  // Let a sentence already in progress finish. Discard stale congratulations
  // on another interaction, a long gap, or an incoming alarm.
  if(p.id==='finish'&&m.time<p.until&&p.voiceAt===m.voiceAt&&!timer.alarm()&&
    opt.finishline&&touch.opts.constellation&&touch.opts.contextvoice&&cfg.voice&&cfg.voicelevel){
   if(!speech.paused||voicePending){p.waiting=true;return}
   if(p.waiting){p.waiting=false;p.at=m.time+.42;return}
  }
  b.pending=null
  if(p.id==='finish'&&(m.time>=p.until||p.voiceAt!==m.voiceAt))return
  if(!opt[p.key]||!cfg.voice||!cfg.voicelevel||!speech.paused||voicePending||timer.alarm()||
     m.time-m.voiceAt<.68||m.time-p.at>.75||!touch.opts.contextvoice)return
  if((p.id==='star'||p.id==='finish')&&!touch.opts.constellation)return
  if((p.id==='set'||p.id==='ack')&&!timer.opt.countdown)return
  if(p.id==='set'&&timer.display(Date.now())?.mode!=='run')return
  if(p.id==='wish'&&!opt.wishmeteor||p.id==='rare'&&!opt.rarestar)return
  // Do not substitute an unrelated battle line when this round runs out.
  const avail=p.choices.filter(id=>{
   const i=voices.order.indexOf(id,voices.next)
   return i>=0&&(voices.next>=6||!voices.recent?.includes(id))
  })
  if(!avail.length)return
  const first=Math.random()<.74?avail[0]:pick(avail)
  if(playVoice([first])){m.voiceAt=m.time;b.nextVoice=m.time+R(11,19)}
 }
 function blinkStep(now){
  b.blinkDepth=0
  if(!face.opt.autolids||!opt.variedblink){b.blink=null;return}
  if(!b.blink&&now>=b.nextBlink){
   if(m.lid>.01||face.s.wide>.06||b.lid>.01){b.nextBlink=now+R(.7,1.5);return}
   const half=opt.softblink&&Math.random()<.16
   b.blink={at:now,close:R(.085,.126),hold:R(.018,.043),rise:R(.14,.207),
    amount:half?R(.46,.72):1,again:!half&&opt.doubleblink&&Math.random()<.11}
  }
  const a=b.blink
  if(!a)return
  const end=a.close+a.hold+a.rise,u=now-a.at
  b.blinkDepth=a.amount*shape(u,a.close,a.close+a.hold,end)
  if(u>end){
   if(a.again&&opt.doubleblink){a.at=now+R(.07,.14);a.again=false;a.amount=.91;a.close=.087;a.rise=.157}
   else{b.blink=null;b.nextBlink=now+R(2.8,6.85)}
  }
 }
 // Eyes and light share one curve. The gaze leads the light by the eye's
 // response time, then lingers on the crystal before returning to the viewer.
 function flightPoint(p,v){
  const low=p.y>445,far=p.x>698
  const y=far?(low?max(606,p.y):max(view.y+17,min(-22,p.y-66))):p.y+(low?-111:-43)
  const k=ease(0,1,v),h=1-k
  const x=h*h*h*p.x+3*h*h*k*(p.x+(far?-126:72))+3*h*k*k*426+k*k*k*gem[0]
  return [x,h*h*h*p.y+3*h*k*y+k*k*k*gem[1]+6*sin(k*TAU+p.phase)*sin(k*Math.PI)]
 }
 function focus(x,y,weight){
  if(weight<.001)return
  const a=touch.anchor(835,247),dx=(x-a[0])/518,dy=(y-a[1])/382
  const k=.91/Math.sqrt(.82+dx*dx+dy*dy)
  b.look={x:dx*k,y:dy*k,weight:sat(weight)}
 }
 function animate(dt){
  const t=m.time,p=m.pointer,a=b.action,u=a?t-a.t:Infinity
  const talking=!speech.paused&&!speech.ended&&speech.readyState>=2&&cfg.voice&&cfg.voicelevel>0
  const quiet=!talking&&!voicePending&&!m.down&&!timer.alarm()&&!m.panel&&(!p||t-p.t>3.6)
  b.look=null;b.smile=b.wide=b.peace=b.lid=0
  if(quiet&&t>=b.nextRest&&(opt.freegaze||opt.idlesmile)){
   const [x,y]=pick(m.game)
   b.idle={x,y,t,smile:Math.random()<.53}
   b.nextRest=t+R(12,27)
  }
  if(b.idle){
   const age=t-b.idle.t
   if(!quiet||age>3.2)b.idle=null
   else{
    if(opt.freegaze)focus(b.idle.x,b.idle.y,.54*shape(age,.43,1.46,2.56))
    if(opt.idlesmile&&b.idle.smile)b.smile=.28*shape(age-.38,.74,1.45,2.79)
   }
  }
  if(talking){
   const sec=speech.currentTime,total=speech.duration||4
   const w=shape(sec,.34,max(.4,total-.6),total)
   if(opt.speechlook&&(!p||t-p.t>.31))focus(896,240,.87*w)
   if(opt.speechfeel&&face.opt.speechmood){
    const line=face.s.line
    if([8,9,11,12,15,16,17,19,23,25,30,35].includes(line))b.peace=.32*w
    else if([5,13,29,36,37,38].includes(line)&&!(a?.id==='finish'&&u<3.3))b.wide=.31*shape(sec,.23,.56,1.1)
    b.smile=(line===3||line===17?.08:.35)*w
   }
  }
  const v=b.visitor
  if(visible()&&opt.eventgaze&&quiet&&v.watch)focus(v.x,v.y,.62*shape(v.age,.52,1.55,2.37))
  if(a&&u<3.8){
   const id=a.id,sky=id==='star'||id==='finish',bonus=id==='wish'||id==='rare'
   const allowed=sky||id==='hover'?touch.opts.constellation:bonus?opt[id==='wish'?'wishmeteor':'rarestar']:timer.opt.countdown
   if(!allowed){b.action=null;return}
   if(opt[gazeKeys[id]]&&(!p||p.t<=a.t+.14||hypot(p.x-a.x,p.y-a.y)<52)){
    const end=id==='hover'?1.45:id==='set'?2.55:sky?max(2.92,a.path.life+1.74):2.92
    let x=a.x,y=a.y
    if(sky)[x,y]=flightPoint(a.path,(u-.045)/a.path.life)
    if(id!=='hover'){
     const home=id==='ack'?ease(.12,.68,u):sky?ease(.26,.93,u-a.path.life):ease(.68,1.34,u)
     x+=(902-x)*home;y+=(240-y)*home
    }
    focus(x,y,shape(u-.06,.16,end-.72,end))
   }
   if((sky&&opt.staremotion)||(bonus&&opt.eventmood)){
    const start=sky?a.path.life-.49:.45
    b.smile=max(b.smile,(id==='star'?.42:.66)*shape(u-start,.65,1.45,2.58))
    if(id==='finish')b.wide=.76*shape(u,.24,.54,a.path.life+.13)
    if(bonus)b.wide=.71*shape(u,.23,.63,1.36)
   }
   if(id==='ack'&&opt.acksmile){
    b.lid=.98*shape(u,.19,.39,.71)
    b.smile=max(b.smile,.74*shape(u,.43,1.16,2.06))
   }
  }
  if(timer.dragging&&opt.gazedial)focus(clockAt.x,clockAt.y,.93)
 }
 function watchHover(){
  const p=m.pointer
  if(!opt.gazehover||!touch.opts.constellation||!p||m.down||timer.alarm()||m.panel>.25)return
  const i=m.game.findIndex(([x,y],j)=>!(touch.data.puzzle>>j&1)&&hypot(x-p.x,y-p.y)<47)
  if(i!==b.hover){b.hover=i;b.hoverAt=m.time}
  if(i<0||m.time-b.hoverAt<.26||m.time<b.hoverReady)return
  b.hoverAt=Infinity
  if(Math.random()<.72)react('hover',...m.game[i])
 }
 function visitor(){
  const t=m.time
  if(b.burst&&t-b.burst.at>2.35)b.burst=null
  if(timer.alarm()||m.active.finish||m.active.festival||m.panel>.15){
   if(b.visitor)b.visitor.last=t
   return
  }
  if(!b.visitor){
   const rare=opt.rarestar&&t>=b.nextRare
   if(!rare&&!(opt.wishmeteor&&t>=b.nextMeteor))return
   const candidates=m.skySlots.filter(([x,y])=>m.game.every(([a,c])=>hypot(x-a,y-c)>85))
   if(!candidates.length){b.nextRare=t+50;b.nextMeteor=t+25;return}
   let from=pick(candidates),to=from
   if(!rare){
    // Use an open lane, including the tail and the pointer's pickup radius.
    const pairs=[]
    for(const [x,y] of candidates){
     for(const length of [325,216,128,82]){
      const end=[x-length,y+length*.24]
      const u=sat((x-clockAt.x+.24*(clockAt.y-y))/(length*1.0576))
      if(hypot(x-length*u-clockAt.x,y+length*.24*u-clockAt.y)<175)continue
      if(end[0]<max(94,view.x+50)||end[1]>view.y+view.h-70)continue
      if(!((y< -48&&end[1]< -44&&x<=1040)||(x<337&&end[1]<100)||(x<345&&y>687)))continue
      if(m.game.some(([a,c])=>{const f=sat((x-a+.24*(c-y))/(length*1.0576));return hypot(x-length*f-a,y+length*.24*f-c)<68}))continue
      pairs.push([[x,y],end,length]);break
     }
    }
    if(pairs.length){
     const long=pairs.filter(o=>o[2]>=205)
     ;[from,to]=pick(long.length?long:pairs)
    }else to=[from[0]-18,from[1]+14]
   }
   b.visitor={from,to,x:from[0],y:from[1],age:0,last:t,rare,watch:Math.random()<.58,
    life:rare?R(26,44):R(4.6,6.4),key:rare?'rarestar':'wishmeteor',color:pick(['#ffca72','#ff97d2','rainbow'])}
  }
  const v=b.visitor,p=m.pointer
  const near=p?ease(90,32,hypot(p.x-v.x,p.y-v.y)):0
  v.age+=(t-v.last)*(1-.81*near);v.last=t
  const u=sat(v.age/v.life)
  v.x=v.from[0]+(v.to[0]-v.from[0])*u;v.y=v.from[1]+(v.to[1]-v.from[1])*u+4*sin(u*TAU)
  v.opacity=shape(v.age,.5,v.life-.66,v.life)
  if(u>=1)retire(v)
 }
 function retire(v){
  if(v.rare)b.nextRare=m.time+R(245,460)
  else b.nextMeteor=m.time+R(64,133)
  b.visitor=null
 }
 const visible=()=>b.visitor&&!m.active.finish&&!m.active.festival&&!timer.alarm()&&m.panel<=.15
 function hit(x,y){
  if(!visible()||b.visitor.opacity<.08)return false
  const v=b.visitor
  return hypot(x-v.x,y-v.y)<(v.rare?32:39)
 }
 function catchStar(){
  if(!visible())return false
  const v=b.visitor
  b.burst={...v,at:m.time};retire(v)
  react(v.rare?'rare':'wish',v.x,v.y)
  return true
 }
 function step(dt){
  if(b.slots!==m.skySlots){
   b.slots=m.skySlots;b.visitor=b.burst=b.idle=null;b.hover=''
   b.flight.length=0
  }
  while(b.flight.length&&m.time-b.flight[0].t>2.61)b.flight.shift()
  if(!touch.opts.constellation)b.flight.length=0
  watchHover();visitor();speak();animate(dt);blinkStep(m.time)
 }
 const pace=()=>opt.softpace?1+.034*sin(m.time*.30+b.pacePhase)+.018*sin(m.time*.127+1.8):1
 return {opt,state,apply,step,hit,catchStar,react,visible,pace,flightPoint}
}
