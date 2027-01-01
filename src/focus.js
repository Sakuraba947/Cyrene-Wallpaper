'use strict'
// A single timer owns the deadline and native audio. These controls never
// create competing alarms or run a second background clock.
const focusSettings={
 focuspanel:'专注计时',
 focuswork:[true,'专注模式'],
 workmins:[25,'每轮专注（分钟）',1,120],
 focusquiet:[true,'专注中暂停新的角色语音'],
 focusstats:[true,'记录今日专注与近七天统计'],
 focusarc:[true,'表盘内圈 · 当前阶段进度'],
 restpanel:'休息与轮次',
 shortrest:[true,'短休与专注后的休息建议'],
 shortmins:[5,'短休（分钟）',1,30],
 longrest:[true,'长休与周期建议'],
 longmins:[15,'长休（分钟）',1,60],
 rounds:[4,'每几轮建议长休',2,8],
 autorest:[false,'确认专注完成后自动开始休息'],
 autowork:[false,'确认休息结束后自动开始下一轮专注'],
 restcue:[true,'独立提醒 · 该休息了'],
 remindmins:[40,'多久后提醒休息（分钟）',1,180],
 repeatremin:[false,'确认独立休息提醒后再次计时'],
 quickpanel:'表盘快捷操作',
 quicktimer:[true,'快捷倒计时 · 1 / 5 / 10 / 30 分'],
 quickadjust:[true,'计时中快捷加减时间'],
 adjustmins:[5,'每次加减（分钟）',1,30],
 compacttimer:[true,'收起表盘时显示迷你计时条']
}
function createFocus(io){
 const opt=Object.fromEntries(Object.entries(focusSettings).filter(([,v])=>Array.isArray(v)).map(([k,v])=>[k,v[0]]))
 const s={session:null,panel:'',until:0,next:'',prev:'',auto:false,shown:0,queued:false}
 const minute=60000,store='cyrene.starsea.focus.v1',types=['work','short','long','remind']
 const labels={work:'专注',short:'短休',long:'长休',remind:'休息提醒'}
 const mins=k=>opt[({work:'workmins',short:'shortmins',long:'longmins',remind:'remindmins'})[k]]
 const enabled=k=>!!opt[({work:'focuswork',short:'shortrest',long:'longrest',remind:'restcue'})[k]]
 const clock=()=>touch.mem.time||0
 function localDay(time,shift=0){
  const d=new Date(time)
  if(shift)d.setDate(d.getDate()+shift)
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
 }
 let book={days:{},cycles:0,last:0}
 try{
  const r=JSON.parse(localStorage.getItem(store))
  if(r&&r.days&&typeof r.days==='object'&&Number.isSafeInteger(r.last)&&Number.isSafeInteger(r.cycles))book=r
 }catch{}
 const commit=()=>{try{localStorage.setItem(store,JSON.stringify(book))}catch{}}
 function reset(){
  book={days:{},cycles:0,last:0};commit()
  close()
 }
 const stats=day=>book.days[day]||{n:0,ms:0}
 function week(now=Date.now()){
  return Array.from({length:7},(_,i)=>{
   const day=localDay(now,i-6),v=stats(day)
   return {day,n:v.n,minutes:Math.round(v.ms/minute)}
  })
 }
 const available=()=>io.enabled()&&(opt.focuswork||opt.shortrest||opt.longrest||opt.restcue||opt.quicktimer||opt.focusstats)
 function close(){
  if(s.panel)s.returnAt=clock()
  s.panel='';s.next='';s.auto=false;s.until=0;s.queued=false
 }
 function open(panel){
  s.fromDial=panel==='menu'&&!s.panel
  s.panel=panel;s.until=clock()+(panel==='next'?40:23)
  s.shown=clock();visibleClock=true
 }
 function apply(p){
  for(const key in opt)if(p[key]){
   const spec=focusSettings[key],v=p[key].value
   opt[key]=spec.length===2?!!v:Number.isFinite(+v)?max(spec[2],min(spec[3],Math.round(+v))):opt[key]
  }
  if(!available()||s.panel==='week'&&!opt.focusstats||s.next&&!enabled(s.next))close()
  if(s.panel==='tools'&&(!finish.lightmenu||!opt.quicktimer))open('menu')
  if(s.session&&!enabled(s.session.kind)&&!io.alarm()){
   // A disabled feature must not erase an existing alarm. Keep its remaining
   // time as an ordinary timer, without a focus credit or follow-up.
   s.session=null;io.save()
  }
 }
 function load(o){
  if(o&&types.includes(o.kind)&&Number.isFinite(o.total)&&o.total>0)
   s.session={kind:o.kind,total:o.total,finished:Number(o.finished)||0,longDue:!!o.longDue}
 }
 function changed(before,after){
  if(s.session)s.session.total=max(0,s.session.total-before)+after
 }
 function cancel(){s.session=null;close()}
 function start(k,n){
  if(!io.enabled()||io.active()||io.alarm()||(k?!enabled(k):!opt.quicktimer))return false
  // Keep an immediate tap on the suggested break through the audio handoff.
  // The new alarm must wait until the previous one is released.
  if(io.busy()){
   if(s.panel==='next'&&s.next===k){s.queued=true;s.auto=false}
   return false
  }
  const ms=(k?mins(k):n)*minute
  if(!Number.isSafeInteger(ms)||ms<minute)return false
  close();s.session=k?{kind:k,total:ms,finished:0,longDue:false}:null
  visibleClock=true
  io.start(ms)
  return true
 }
 function complete(id){
  const a=s.session
  if(!a||a.finished===id)return
  a.finished=id
  if(a.kind==='work'){
   const day=localDay(id)
   if(book.last!==id){
    if(book.day!==day)book.cycles=0
    book.day=day;book.last=id
    book.cycles=(book.cycles%opt.rounds)+1
    book.longDue=book.cycles===opt.rounds
    if(opt.focusstats){
     const v=stats(day)
     book.days[day]={n:v.n+1,ms:v.ms+a.total}
     const oldest=localDay(id,-6)
     for(const d of Object.keys(book.days))if(d<oldest)delete book.days[d]
    }
    commit()
   }
   a.longDue=!!book.longDue
  }
  io.save()
 }
 function after(confirmed){
  const a=s.session
  s.session=null
  if(!a||!confirmed||!io.enabled()||!enabled(a.kind))return
  let next='',auto=false
  if(a.kind==='work'){
   next=a.longDue&&opt.longrest?'long':opt.shortrest?'short':''
   auto=opt.autorest
  }else if(a.kind==='remind'){
   next=opt.repeatremin?'remind':opt.shortrest?'short':''
   auto=opt.repeatremin
  }else if(opt.focuswork){next='work';auto=opt.autowork}
  if(!next)return
  s.next=next;s.auto=auto;s.prev=a.kind
  open('next')
 }
 function tick(){
  if(!s.panel)return
  if(!visibleClock&&!cfg.always||io.active()||io.alarm()||touch.mem.active?.journal||clock()>s.until){close();return}
  if(s.queued){if(!io.busy())start(s.next);return}
  if(s.auto&&s.next){
   const key=s.next==='work'?'autowork':s.next==='remind'?'repeatremin':'autorest'
   if(!opt[key])s.auto=false
   else if(clock()-s.shown>3.2&&!io.busy())start(s.next)
  }
 }
 const working=()=>!!(s.session?.kind==='work'&&io.running()&&!io.alarm())
 const quiet=()=>opt.focusquiet&&working()
 function title(mode){
  const a=s.session
  if(!a)return ''
  if(mode==='done')return {work:'专注完成',short:'短休结束',long:'长休结束',remind:'该休息了'}[a.kind]
  if(mode==='paused')return labels[a.kind]+' · 暂停'
  if(a.kind==='work'&&opt.longrest){
   const prev=book.day===localDay(Date.now())?book.cycles:0
   return '专注  '+(prev%opt.rounds+1)+' / '+opt.rounds
  }
  return labels[a.kind]
 }
 // The same set of bounds is used for drawing and for pointer input.
 function center(){
  if(finish.skyclock)return [clockAt.x,clockAt.y]
  const raised=finish.astralfocus&&!!s.panel
  const radius=raised?154:144
  return [max(view.x+radius,min(506,view.x+view.w-radius)),max(view.y+radius,min(raised?91:136,view.y+view.h-radius))]
 }
 function choices(){
  const items=[]
  const add=(key,x,y,w,h,label,style='soft')=>items.push({key,x,y,w,h,label,style})
  if(s.panel==='week'){
   add('back',0,96,90,31,'返回')
  }else if(s.panel==='next'){
   const verb=s.queued?'即将':s.next==='remind'?'再次':'开始'
   add(s.next,0,-3,204,49,s.next==='remind'?mins(s.next)+' 分钟后再提醒':verb+labels[s.next]+'  '+mins(s.next)+' 分','main')
   add('back',0,68,101,34,s.queued?'取消':s.auto?'不自动开始':'稍后')
  }else if(s.panel==='tools'){
   if(opt.restcue)add('remind',0,-46,205,38,opt.remindmins+' 分钟后提醒休息','soft')
   if(opt.quicktimer)[1,5,10,30].forEach((m,i)=>add('quick'+m,(i-1.5)*50,30,46,32,m+'′','quick'))
   add('back',0,90,90,30,'‹  返回','flat')
  }else if(s.panel==='menu'&&finish.lightmenu){
   if(opt.focusstats){
    const v=stats(localDay(Date.now()))
    add('week',0,-90,175,26,'今日 '+v.n+' 轮  ·  '+Math.round(v.ms/minute)+' 分  ›','flat')
   }
   const primary=opt.focuswork||opt.shortrest||opt.longrest
   if(opt.focuswork)add('work',0,-26,184,42,'专注   '+opt.workmins+' 分','main')
   const pair=opt.shortrest&&opt.longrest
   const row=opt.focuswork?18:-13
   if(opt.shortrest)add('short',pair?-54:0,row,pair?101:165,32,'短休 '+opt.shortmins+' 分','cool')
   if(opt.longrest)add('long',pair?54:0,row,pair?101:165,32,'长休 '+opt.longmins+' 分','cool')
   if(opt.quicktimer&&opt.restcue)add('tools',0,primary?58:0,191,30,'快捷计时与提醒  ›','flat')
   else if(opt.quicktimer)add('tools',0,primary?58:0,132,30,'快捷计时  ›','flat')
   else if(opt.restcue)add('remind',0,primary?58:0,196,30,opt.remindmins+' 分钟后提醒休息','flat')
   add('back',0,99,95,28,'‹  时钟','flat')
  }else if(s.panel==='menu'){
   const rows=[]
   if(opt.focusstats)rows.push(['summary',30])
   if(opt.focuswork)rows.push(['work',43])
   if(opt.shortrest||opt.longrest)rows.push(['rest',34])
   if(opt.restcue)rows.push(['remind',32])
   if(opt.quicktimer)rows.push(['quick',38])
   rows.push(['back',26])
   const total=rows.reduce((n,r)=>n+r[1],0)+7*(rows.length-1)
   let y=-total*.5
   for(const [k,h] of rows){
    const cy=y+h*.5;y+=h+7
    if(k==='summary'){
     const v=stats(localDay(Date.now()))
     add('week',0,cy,179,h,'今日 '+v.n+' 轮  ·  '+Math.round(v.ms/minute)+' 分  ›','flat')
    }else if(k==='work')add('work',0,cy,190,h,'专注   '+opt.workmins+' 分','main')
    else if(k==='rest'){
     const pair=opt.shortrest&&opt.longrest
     if(opt.shortrest)add('short',pair?-54:0,cy,pair?101:165,h,'短休 '+opt.shortmins+' 分','cool')
     if(opt.longrest)add('long',pair?54:0,cy,pair?101:165,h,'长休 '+opt.longmins+' 分','cool')
    }else if(k==='remind')add('remind',0,cy,211,h,opt.remindmins+' 分钟后提醒休息')
    else if(k==='quick'){
     const presets=[1,5,10,30]
     presets.forEach((v,i)=>add('quick'+v,(i-1.5)*47,cy+5,41,28,v+'′','quick'))
    }else add('back',0,cy,86,26,'‹  时钟','flat')
   }
  }
  return items
 }
 const inside=(x,y,b)=>Math.abs(x-b.x)<=b.w/2&&Math.abs(y-b.y)<=b.h/2
 function hit(x,y){
  if(!io.enabled()||io.alarm()||touch.mem.panel>.15||touch.mem.active?.journal)return ''
  if(openAmount<.2&&opt.compacttimer&&io.active()&&!cfg.always&&!visibleClock){
   return Math.abs(x-clockAt.x)<88&&Math.abs(y-clockAt.y)<24?'expand':''
  }
  if(openAmount<.55)return ''
  if(s.panel){
   const [cx,cy]=center()
   if(clock()-s.shown<(s.fromDial?.212:.134))return 'panel'
   const b=choices().find(e=>inside(x-cx,y-cy,e))
   return b?.key||(hypot(x-cx,y-cy)<=147?'panel':'outside')
  }
  if(io.busy())return ''
  const dx=x-clockAt.x,dy=y-clockAt.y,r=hypot(dx,dy)
  if(!io.active()&&available()&&r<85&&Math.abs(dx)<48&&Math.abs(dy+66)<15)return 'menu'
  if(io.active()&&opt.quickadjust&&r<85&&Math.abs(Math.abs(dx)-29)<26&&Math.abs(dy-67)<12)
   return dx>0?'add':'subtract'
  return ''
 }
 function tap(key){
  if(!key)return false
  if(key==='menu')open('menu')
  else if(key==='expand')visibleClock=true
  else if(key==='week'||key==='tools')open(key)
  else if(key==='back'&&(s.panel==='week'||s.panel==='tools'))open('menu')
  else if(key==='back'||key==='outside')close()
  else if(key==='add'||key==='subtract')io.adjust((key==='add'?1:-1)*opt.adjustmins*minute)
  else if(key.startsWith('quick'))start('',Number(key.slice(5)))
  else if(types.includes(key))start(key)
  return true
 }

 // All ornaments live on the effects canvas, in fixed stage coordinates.
 const pink='#ffd6f1',ice='#b5edff',white='#fff7ff'
 function ink(text,x,y,size,color=white,weight=500){
  g.font=weight+' '+size+'px "Segoe UI","Microsoft YaHei",sans-serif'
  g.fillStyle=color;g.textBaseline='middle';g.textAlign='center'
  g.fillText(text,x,y)
 }
 function line(x1,y1,x2,y2,a,color=pink,lw=1){
  g.globalAlpha=a;g.lineWidth=lw;g.strokeStyle=color;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()
 }
 function pill(x,y,w,h,fill,stroke,a){
  const r=h/2,l=x-w/2+r,u=x+w/2-r
  g.beginPath();g.arc(u,y,r,-Math.PI/2,Math.PI/2);g.arc(l,y,r,Math.PI/2,Math.PI*1.5);g.closePath()
  g.globalAlpha=a;g.fillStyle=fill;g.fill()
  if(stroke){g.lineWidth=1;g.strokeStyle=stroke;g.stroke()}
 }
 function diamond(x,y,r,a,color){
  g.globalAlpha=a;g.fillStyle=color;g.beginPath()
  g.moveTo(x,y-r);g.lineTo(x+r*.63,y);g.lineTo(x,y+r);g.lineTo(x-r*.63,y);g.fill()
 }
 function pointer(){
  const p=touch.mem.pointer
  return p&&!touch.mem.down?hit(p.x,p.y):''
 }
 function panel(alpha){
  if(!s.panel||alpha<=0)return
  const [cx,cy]=center(),age=clock()-s.shown
  const a=alpha*(s.fromDial?ease(.118,.26,age):ease(0,.15,age)),hover=pointer()
  if(a<.001)return
  g.save();g.translate(cx,cy)
  if(finish.astralfocus&&finish.astraldial)astral.orbit(141,a,0,'focus')
  else if(finish.astralfocus)astral.medallion(141,a,'focus',clock())
  else{
  glow(0,0,177,.87*a,'#62356e')
  const sky=g.createLinearGradient(-80,-140,75,149)
  sky.addColorStop(0,'#382556fa');sky.addColorStop(.48,'#1b1036fa');sky.addColorStop(1,'#1c2351f7')
  g.globalAlpha=a;g.fillStyle=sky;g.beginPath();g.arc(0,0,142,0,TAU);g.fill()
  const rim=g.createLinearGradient(-142,-18,130,45)
  rim.addColorStop(0,'#a9d6ff');rim.addColorStop(.42,'#ffdaf4');rim.addColorStop(.75,'#eeaede');rim.addColorStop(1,'#97ccfa')
  arc(0,0,141,1.3,rim,a*.92);arc(0,0,134,.78,rim,.48*a)
  for(let j=0;j<36;j++){
   const w=TAU*j/36
   if(j%9)line(cos(w)*135,sin(w)*135,cos(w)*138,sin(w)*138,a*.47,ice)
   else glint(cos(w)*141,sin(w)*141,7,a,w)
  }
  }
  if(s.panel==='tools'){
   g.globalAlpha=a;ink('计 时',0,-93,15,pink)
   if(opt.quicktimer)ink('快捷倒计时',0,-7,14,ice)
  }else if(s.panel==='week'){
   const days=week(),sum=days.reduce((n,d)=>n+d.minutes,0),peak=max(1,...days.map(d=>d.minutes))
   g.globalAlpha=a;ink('近七天专注',0,-96,17,pink)
   ink(sum+' 分钟',0,-59,25,white,600)
   for(const [i,d] of days.entries()){
    const x=(i-3)*31,h=d.minutes?max(5,52*d.minutes/peak):2
    const color=i===6?pink:ice
    if(finish.astralfocus){
     line(x,-15,x,39,.18*a,color,.9)
     const gr=g.createLinearGradient(x,39,x,39-h)
     gr.addColorStop(0,color+'24');gr.addColorStop(1,color+'d1')
     g.globalAlpha=a;g.fillStyle=gr;g.fillRect(x-4,39-h,8,h)
     astral.stone(g,x,39-h,d.minutes?4.7:2.5,a,color)
    }else{
     g.globalAlpha=.2*a;g.fillStyle=color;g.fillRect(x-6,-14,12,53)
     g.globalAlpha=a;g.fillStyle=color;g.fillRect(x-6,39-h,12,h)
    }
    ink(d.minutes||'·',x,29-h,11,color)
    ink(i===6?'今':String(+d.day.slice(-2)),x,54,13,color)
   }
  }else if(s.panel==='next'){
   g.globalAlpha=a
   ink(({work:'本轮专注完成',remind:'该休息了',short:'短休结束',long:'长休结束'})[s.prev],0,-86,19,pink)
   ink(s.next==='work'?'准备好再出发':s.next==='remind'?'记得起身活动一下':'抬头，看看远处的星光',0,-54,15,ice)
   if(s.queued)ink('音乐切换后开始',0,36,13,pink)
   else if(s.auto)ink(Math.ceil(max(1,3.2-age))+' 秒后自动开始',0,36,13,pink)
   else if(s.next==='long')ink('这一轮多休息一会儿',0,36,13,ice)
  }
  for(const b of choices()){
   const {key,x,y,w,h,label,style}=b,hot=hover===key
   const main=style==='main',cool=style==='cool',flat=style==='flat'
   if(finish.astralfocus){
    if(!flat||hot)astral.band(g,x,y,w,h-(main?1:2),a*(finish.lightmenu&&!hot?(main?.82:.64):1),main?'main':cool?'cool':style==='quick'?'thin':'soft',hot)
    if(main)star(x-w/2+7,y,finish.lightmenu?11:16,.65*a)
    g.save();g.globalAlpha=a;g.shadowBlur=hot?9:main?5:3;g.shadowColor=hot?'#ffb4e3':'#543461'
    ink(label,x,y,main?18:style==='quick'?16:flat?14:15,hot?white:cool?ice:flat?pink:white,main?600:500)
    g.restore()
    continue
   }
   const fill=g.createLinearGradient(x-w/2,y-h/2,x+w/2,y+h/2)
   fill.addColorStop(0,main?'#ba68a7':cool?'#343675':'#473461')
   fill.addColorStop(1,main?'#795cc1':cool?'#214462':'#392b57')
   if(!flat||hot)pill(x,y,w,h,fill,hot?'#fff4ff':main?'#ffcef4':cool?'#96dcffae':'#dac2ff82',a)
   if(hot)pill(x,y,w,h,'#ffdafa24',null,a)
   g.globalAlpha=a
   if(main){
    const left=x-w/2+19
    g.fillStyle=white;g.beginPath();g.moveTo(left,y-6);g.lineTo(left+9,y);g.lineTo(left,y+6);g.fill()
   }
   ink(label,x+(main?10:0),y,main?18:style==='quick'?16:flat?14:15,hot?white:cool?ice:flat?pink:white,main?600:500)
  }
  g.restore()
 }
 function controls(alpha,d){
  if(!io.enabled()||d?.mode==='edit'||d?.mode==='done')return
  const hover=pointer()
  g.save();g.shadowBlur=0
  if(!d&&available()){
   if(finish.airedial){
    const m=touch.mem
    alpha*=max(m.dialNear||0,ease(2.65,1.6,m.time-(m.dialShown??-10)),hover==='menu'?1:0)
    if(alpha<.005){g.restore();return}
   }
   if(finish.astralfocus&&finish.astraldial){
    const hot=hover==='menu',level=alpha*(hot?1:.79+.2*(touch.mem.dialNear||0))
    if(hot)glow(0,-66,46,alpha*.32,'#bc81c5')
    for(const k of [-1,1]){
     line(26*k,-66,42*k,-66,.43*level,pink,.8)
     diamond(26*k,-66,hot?3.8:2.7,.92*level,pink)
    }
    g.globalAlpha=level;ink(opt.focuswork?'专 注':'快 捷',0,-66,14,hot?white:pink)
    g.restore();return
   }
   if(finish.astralfocus){
    astral.band(g,0,-66,95,24,alpha,'soft',hover==='menu')
    astral.stone(g,-30,-66,5,alpha,ice)
   }else{
    pill(0,-66,91,26,hover==='menu'?'#86578bcf':'#503567b8','#e2c6faab',alpha)
    diamond(-31,-66,5,alpha,ice)
   }
   g.globalAlpha=alpha;ink(opt.focuswork?'专 注':'快 捷',-1,-66,14,white)
   line(27,-70,31,-66,alpha,white,1.5);line(31,-66,27,-62,alpha,white,1.5)
  }else if(d&&opt.quickadjust){
   for(const k of [-1,1]){
    const x=29*k,hot=hover===(k>0?'add':'subtract'),level=alpha*(k<0&&d.ms<=opt.adjustmins*minute?.34:1)
    if(finish.astralfocus)astral.band(g,x,67,48,20,level,'thin',hot)
    else pill(x,67,49,21,hot?'#87569099':'#332653bb','#ffd5fc85',level)
    g.globalAlpha=level;ink((k>0?'+':'−')+opt.adjustmins+'′',x,67,14,pink,600)
   }
  }
  if(d&&s.session&&opt.focusarc){
   const f=sat(1-d.ms/s.session.total),start=-Math.PI/2
   const color=s.session.kind==='work'?pink:ice
   arc(0,0,91,2,color,.18*alpha)
   if(f>.001)arc(0,0,91,2.6,color,.95*alpha,start,start+f*TAU)
   diamond(cos(start+f*TAU)*91,sin(start+f*TAU)*91,4.8,alpha,white)
  }
  g.restore()
 }
 function compact(clockAlpha){
  if(!opt.compacttimer||!io.enabled()||!io.active()||cfg.always||visibleClock||clockAlpha>=.99||touch.mem.panel>.01||touch.mem.active?.journal)return
  const d=io.display(Date.now())
  if(!d||d.mode==='edit'||d.mode==='done')return
  const label=d.mode==='paused'?'已暂停':labels[s.session?.kind]||'计时'
  const time=d.text.startsWith('00:')?d.text.slice(3):d.text
  const a=ease(.40,0,clockAlpha),hot=pointer()==='expand'
  if(a<.001)return
  g.save();g.translate(clockAt.x,clockAt.y)
  if(finish.lightmenu){
   g.save();g.scale(1,.39);glow(0,0,109,.88*a,'#130f31');g.restore()
   const edge=g.createLinearGradient(-89,0,89,0)
   edge.addColorStop(0,'#caabff00');edge.addColorStop(.55,hot?'#fff4fe':'#ebc4ecad');edge.addColorStop(1,'#b2e4ff00')
   g.globalAlpha=a;g.strokeStyle=edge;g.lineWidth=1
   g.beginPath();g.moveTo(-89,8);g.quadraticCurveTo(-23,24,89,9);g.stroke()
   star(-69,-2,hot?16:11,.88*a)
   g.globalAlpha=a;ink(label,-34,-2,14,pink)
   g.font=(time.length>7?18:24)+'px "Times New Roman",serif'
   g.fillStyle=white;g.fillText(time,35,-2)
   g.restore();return
  }else if(finish.astralfocus)astral.mini(a,hot)
  else{
   pill(0,0,177,43,hot?'#422653fa':'#190e34e8','#eabefabb',a)
   diamond(-70,0,6,a,ice)
  }
  g.globalAlpha=a;ink(label,-32,0,14,pink);ink(time,37,0,time.length>7?17:22,white,600)
  g.restore()
 }
 return {opt,s,load,changed,apply,complete,after,cancel,start,quiet,working,title,tick,close,reset,
   controls,compact,panel,hit,tap,available,week,choices,center}
}
