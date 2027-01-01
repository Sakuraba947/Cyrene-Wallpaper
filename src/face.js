'use strict';
// Face controls are also read by the project builder.
const faceOptions={
 eyepanel:'目光与眼睑',
 lookat:[true,'双眼跟随鼠标'],
 gazeamount:[83,'视线移动幅度',0,100],
 idleeyes:[true,'静止时微小视线变化'],
 eyeglow:[true,'虹膜高光呼吸'],
 facefocus:[true,'让星光避开眼睛和嘴唇'],
 autolids:[true,'自然眨眼'],
 layerlids:[true,'独立眼睑和睫毛'],
 expressionpanel:'互动表情',
 beam:[true,'微笑 · 摸头、牵手与送花'],
 timid:[true,'含羞 · 脸颊与轻抚'],
 wonder:[true,'惊喜 · 晶体、连点与寻星'],
 serene:[true,'安心 · 长按与轻抚'],
 browmotion:[true,'眉梢随表情变化'],
 vocalpanel:'台词口型',
 lipsync:[true,'角色语音同步口型'],
 visemes:[true,'按发音变化唇形'],
 mouthgain:[85,'嘴部张合幅度',0,100],
 leadms:[35,'口型提前量（毫秒）',0,95],
 speechmood:[true,'说话时的眼神与表情'],
 sidepanel:'右侧画面',
 showrail:[false,'显示原画右侧七枚元素标记']
};
function buildFace(){
 const opt=Object.fromEntries(Object.entries(faceOptions).filter(([,v])=>Array.isArray(v)).map(([k,v])=>[k,v[0]]))
 const s={lookX:0,lookY:0,aimX:0,aimY:0,vx:0,vy:0,last:-1,restX:0,restY:0,restAmount:1,holdTo:-2,
  quietUntil:-1,skipBlink:false,natural:0,blendLid:0,previousLid:0,lipRest:0,
  eyeL:0,eyeR:0,glow:0,smile:0,shy:0,wide:0,peace:0,tone:0,activity:0,shape:new Float32Array(6),line:0}
 const curves=syllableCurves.map(v=>v?Uint8Array.from(atob(v),x=>x.charCodeAt(0)):null)
 const canvas=document.createElement('canvas');canvas.width=600;canvas.height=510
 const c=canvas.getContext('2d',{alpha:true})
 let src=null,img=null,irisArt=[],dirty=true,prior=''
 const mix=(a,b,t)=>a+(b-a)*t
 function readTrack(id,seconds,enabled){
  const v=s.shape,track=curves[id]
  s.lipRest=0
  if(!enabled||!track||seconds<0||seconds*50>=track.length/6){v.fill(0);return}
  const f=min(track.length/6-1,50*(seconds+opt.leadms*.001)),a=Math.floor(f)*6,b=min(track.length-6,a+6)
  for(let i=0;i<6;i++)v[i]=mix(track[a+i],track[b+i],f%1)/255
  // Lip tension relaxes more slowly than the jaw. Use the playback clock even
  // after a seek, and never carry an open vowel into a break between phrases.
  if(opt.lipsync&&opt.mouthgain>0&&v[5]<1){
   let hold=0
   for(let j=-10;j<=4;j++){
    const p=a+j*6
    if(!j||p<0||p>=track.length)continue
    const w=j<0?ease(11,1,-j):.68*ease(5,0,j)
    hold=max(hold,w*mix(track[p+5],track[min(p+11,track.length-1)],f%1)/255)
   }
   s.lipRest=hold*(1-v[5])*ease(0,5,track.length/6-1-f)
  }
 }
 function apply(p){
  for(let id in opt)if(p[id]){
   const raw=p[id].value,k=faceOptions[id]
   opt[id]=k.length>2?min(k[3],max(k[2],Number.isFinite(+raw)?+raw:k[0])):!!raw
   if(id==='lookat'&&!opt.lookat){s.lookX=s.lookY=s.vx=s.vy=s.aimX=s.aimY=0;s.holdTo=-2}
   if(id==='showrail')dirty=true
  }
  prior=''
 }
 function watch(dt,t){
  const m=touch.mem,p=m.pointer
  // Two eyes fixate the same target, with a bounded, damped movement in each socket.
  const now=m.time
  if(opt.lookat&&p&&now-p.t<.21&&p.t!==s.last){
   s.last=p.t
   const a=touch.anchor(835,247)
   const x=(p.x-a[0])/509,y=(p.y-a[1])/363
   const gain=1/Math.sqrt(.76+x*x+y*y)
   const X=x*gain,Y=y*gain
   if(hypot(X-s.aimX,Y-s.aimY)>.022||now>=s.holdTo){
    s.aimX=X;s.aimY=Y
   }
   s.holdTo=now+2.24
  }
  const cue=companion.state.look
  const lock=opt.lookat&&now<s.holdTo
  if(!lock)s.aimX=s.aimY=0
  // Analytic critically damped spring is stable at low and variable refresh rates.
  const omega=finish.softgaze?(cue?13.7:lock?15.2:5.1):(cue?14.5:lock?18.5:6.4),decay=Math.exp(-omega*dt)
  for(let k of ['X','Y']){
   let target=s['aim'+k]
   if(cue)target=mix(target,k==='X'?cue.x:cue.y,cue.weight)
   const err=s['look'+k]-target,vc='v'+k.toLowerCase(),h=s[vc]+omega*err
   s['look'+k]=target+(err+h*dt)*decay;s[vc]=(s[vc]-omega*h*dt)*decay
  }
  const f=(t%12.8)/12.8
  const focused=lock||cue?.weight>.1
  s.restAmount+=((focused?.25:1)-s.restAmount)*(1-Math.exp(-dt*(focused?15:6)))
  const amp=opt.idleeyes?s.restAmount*(finish.softgaze?(focused?.28:.82):1):0
  s.restX=amp*(.135*(ease(.13,.158,f)-ease(.26,.33,f))-.17*(ease(.50,.526,f)-ease(.68,.727,f))+.048*sin(f*TAU*4))
  s.restY=amp*(.134*(ease(.11,.15,f)-ease(.27,.32,f))-.069*(ease(.46,.51,f)-ease(.69,.735,f)))
  if(finish.softgaze){
   const a=.44*now
   s.restX+=amp*.044*sin(a+.42*sin(.38*a))
   s.restY+=amp*.018*cos(1.36*a-.7)
  }
  s.glow=opt.eyeglow?.49+.25*sin(f*TAU*2)+.2*sin(f*TAU*5):0
 }
 function eyelid(t){
  const m=touch.mem,lid=max(m.lid,touch.opts.closeeyes?companion.state.lid:0)
  const cycle=opt.autolids?(companion.opt.variedblink?companion.state.blinkDepth:blink(t)):0
  // Suppress the entire idle blink when it starts inside an interaction.
  // Re-enabling it partway through a cycle would make the eye snap shut.
  if(lid>.0001||s.wide>.01)s.quietUntil=m.time+.88
  if(cycle<=0)s.skipBlink=false
  else if(s.natural===0&&m.time<s.quietUntil)s.skipBlink=true
  const natural=s.skipBlink?0:cycle
  if(lid>s.previousLid&&natural>lid)s.blendLid=max(natural,s.blendLid)
  if(lid<=s.previousLid||lid>=s.blendLid||!opt.autolids)s.blendLid=0
  s.previousLid=lid;s.natural=natural
  return max(lid,natural,s.blendLid)
 }
 function advance(dt,t,id,sec,audible){
  readTrack(id,sec,audible)
  const E=touch.envelope
  const tone=opt.speechmood&&audible?s.shape[5]*(.24+.76*s.shape[0]):0
  s.tone+=(tone-s.tone)*(1-Math.exp(-dt*(tone>s.tone?10:5.4)))
  if(!opt.speechmood)s.tone=0
  s.smile=opt.beam?max(.8*E('headtap',.34,1.17,2.07),E('giveflower',1.22,3.38,5.35),.86*E('holdhand',.74,2.31,4.1),.76*E('stroke',.4,1.45,2.76)):0
  s.shy=opt.timid?max(E('cheek',.32,1.36,2.52),.69*E('combo',.47,1.98,3.06),.49*E('stroke',.58,1.45,2.48)):0
  s.wide=opt.wonder?max(E('ripple',.22,.81,1.86),.85*E('combo',.3,.83,1.56)):0
  s.peace=opt.serene?max(E('longhold',.36,1.99,2.92),.74*E('stroke',.64,1.43,2.68)):0
  // Smooth additions only. Keep the original clip envelopes and socket bounds.
  for(const [name,key] of [['smile','beam'],['wide','wonder'],['peace','serene']]){
   const prev=s['extra'+name]||0,want=companion.state[name]
   const value=opt[key]?mix(prev,want,1-Math.exp(-dt*(want>prev?13:7))):0
   s['extra'+name]=value
   s[name]=max(s[name],value)
  }
  s.smile*=1-.48*s.shy
  watch(dt,t)
  const amp=opt.gazeamount*.01
  const x=(s.lookX+s.restX)*amp,y=(s.lookY+s.restY)*amp
  s.eyeL=max(-1,min(1,x-.19*s.shy));s.eyeR=max(-1,min(1,y+.46*s.shy+.17*s.peace-.105*s.tone))
  if(opt.eyeglow)s.glow=min(1,s.glow+.22*s.tone)
  s.activity=audible&&opt.lipsync&&opt.mouthgain>0?s.shape[5]:0
 }
 const path=(a,d,paint)=>{a.fillStyle=paint;a.fill(new Path2D(d))}
 const ellipse=(a,x,y,rx,ry,color,rot=0)=>{a.beginPath();a.ellipse(x,y,rx,ry,rot,0,TAU);a.fillStyle=color;a.fill()}
 function linear(a,x,y,u,v,stops){
  let g=a.createLinearGradient(x,y,u,v)
  for(let [p,col] of stops)g.addColorStop(p,col)
  return g
 }
 function light(a,x,y,r,color,alpha){
  let q=a.createRadialGradient(x,y,0,x,y,r)
  q.addColorStop(0,color);q.addColorStop(1,color+'00')
  a.save();a.globalAlpha*=alpha;a.fillStyle=q;a.fillRect(x-r,y-r,r*2,r*2);a.restore()
 }
 function diamond(a,x,y,w,h,color){
   a.beginPath();a.moveTo(x,y-h);a.bezierCurveTo(x+w*.2,y-h*.52,x+w*.87,y-h*.29,x+w,y)
   a.bezierCurveTo(x+w*.79,y+h*.4,x+w*.27,y+h*.54,x,y+h)
   a.bezierCurveTo(x-w*.44,y+h*.62,x-w*.85,y+h*.33,x-w,y)
   a.bezierCurveTo(x-w*.86,y-h*.37,x-w*.35,y-h*.55,x,y-h);a.fillStyle=color;a.fill()
 }
 // Local iris artwork in a unit disk. The palpebral aperture alone clips the globe.
 function iris(side,art){
  const disk=document.createElement('canvas');disk.width=disk.height=280
  const a=disk.getContext('2d')
  a.translate(140,140)
  const wash=(stops)=>linear(a,0,-96,0,100,stops)
  ellipse(a,0,0,101,100,wash([[0,'#813682'],[.29,'#79379d'],[.55,'#cf61d4'],[.89,'#ee9ace'],[1,'#f8c3d9']]))
  ellipse(a,0,-1,93,95,wash([[.12,'#81398d'],[.36,'#824abb'],[.54,'#b956db'],[.73,'#ffade2'],[.94,'#fff3df']]))
  a.save();a.beginPath();a.ellipse(0,0,93,94,0,0,TAU);a.clip()
  light(a,-45,23,56,'#ffbc98',.88);light(a,side?45:-32,49,48,'#8ce7ff',.90)
  light(a,6,79,86,'#fcfff4',.8);light(a,0,83,43,'#fff8e8',.82)
  light(a,-2,8,60,'#ffbdfe',.8)
  for(let j=0;j<13;j++){
   let angle=.16+.229*j
   ellipse(a,cos(angle)*78,sin(angle)*79,13,1.5,'#fffbff31',angle)
  }
  a.restore()
  diamond(a,-6,-7,37,43,'#f9e5ffd7')
  diamond(a,-6,-8,28,34,wash([[.29,'#713598'],[.48,'#ab42cb'],[.59,'#ec7dda']]))
  light(a,-9,32,39,'#fff4ee',.84)
  // Recover the painted iris detail in globe-local coordinates. Do not sample lashes or skin.
  const painted=document.createElement('canvas');painted.width=painted.height=280
  const b=painted.getContext('2d'),X=side?942:448,Y=side?582:643
  b.translate(140,140);b.scale(100/(side?99:66),100/(side?110:84));b.rotate(side?-.065:.185)
  b.drawImage(art,864,752,400,340,-X,-Y,1400,1190)
  b.setTransform(1,0,0,1,140,140)
  b.globalCompositeOperation='destination-in'
  b.fillStyle=linear(b,0,-45,0,0,[[0,'#0000'],[.28,'#0000'],[.94,'#000']]);b.fillRect(-140,-140,280,280)
  const edge=b.createRadialGradient(0,0,0,0,0,100)
  edge.addColorStop(.76,'#000');edge.addColorStop(1,'#0000')
  b.fillStyle=edge;b.fillRect(-140,-140,280,280)
  a.globalAlpha=.8;a.drawImage(painted,-140,-140);a.globalAlpha=1
  return disk
 }
 // Eye coordinates use a common 7:1 design grid, anchored to the character UV.
 const openings=[
   'M351 647 Q381 605 457 618 Q509 623 532 659 C526 706 490 734 418 730 Q364 724 351 647Z',
   'M766 619 Q894 520 1054 558 Q1044 646 1016 684 C936 710 820 671 766 619Z'
 ]
 function eyeball(side,lid){
  const x=side?942:448,y=side?582:643
  const dx=(side?39:28)*s.eyeL,dy=(side?21:15)*s.eyeR
  const radius=(side?101:67)*(1-.021*s.wide)
  const height=(side?112:85)*(1-.021*s.wide)
  const A=x+dx,B=y+dy
  c.save()
  c.clip(new Path2D(openings[side]))
  if(lid>0&&!opt.layerlids){
   // The upper lashes slide over the iris. Do not move the eye outline or bangs.
   const start=side?263:126,width=side?115:79
   c.beginPath();c.moveTo(210,824)
   for(let px=210;px<=1220;px+=12){
    const u=sat((((px-196)/3.5+104)-start)/width)
    const high=side?164-67*u+48*u*u:172-32*u+34*u*u
    const low=(side?165:178)+3*u+16*sin(Math.PI*u)
    const edge=385+(mix(high,low,lid)-98)*3.5+24
    c.lineTo(px,edge)
   }
   c.lineTo(1220,824);c.closePath();c.clip()
  }
  let base=side?539:610
  c.fillStyle=linear(c,0,base,0,base+(side?155:119),[[0,'#dab4d7'],[.18,'#edddf4'],[.5,'#fffbfd'],[.88,'#fff9f8'],[1,'#fbe2ee']])
  c.fillRect(258,464,900,324)
  c.save()
  c.translate(A,B);c.rotate(side?.065:-.185)
  c.drawImage(irisArt[side],-1.4*radius,-1.4*height,2.8*radius,2.8*height)
  if(finish.eyereflection){
   c.save();c.beginPath();c.ellipse(0,0,radius,height,0,0,TAU);c.clip()
   const edge=c.createRadialGradient(0,0,0,0,0,radius)
   edge.addColorStop(0,'#50105e45');edge.addColorStop(.35,'#76246704')
   edge.addColorStop(.77,'#9d357900');edge.addColorStop(1,'#4b1b7a6a')
   c.fillStyle=edge;c.fillRect(-radius,-height,radius*2,height*2)
   c.fillStyle=linear(c,0,-height*.64,0,height*.52,[[0,'#3317519c'],[.6,'#56328b39'],[1,'#8f52b000']])
   c.fillRect(-radius,-height,2*radius,2*height)
   light(c,-radius*.49,height*.39,radius*.53,'#75e4ff',.47)
   light(c,radius*.29,height*.64,radius*.38,'#ffcc99',.52)
   diamond(c,-radius*.055,-height*.052,radius*.20,height*.22,'#6e2e91b8')
   c.strokeStyle='#ffedffab';c.lineWidth=4.5
   c.beginPath();c.ellipse(0,0,radius*.86,height*.89,0,.76,2.29);c.stroke()
   c.restore()
  }
  c.restore()
  // The reflection sits on the cornea and travels less than the pupil.
  const hx=A-(side?78:42)-dx*(finish.eyereflection?.33:.08),hy=B+(side?14:10)-dy*(finish.eyereflection?.30:.08)
  light(c,hx,hy,side?30:24,'#fff6ff',.68)
  ellipse(c,hx,hy,(side?17:14)+2*s.glow,8+2*s.glow,'#fffaff',-.2)
  if(opt.eyeglow){
   c.save();c.globalAlpha*=s.glow*.85
   if(finish.eyereflection){
    light(c,hx+radius*.87,hy+height*.13,radius*.28,'#fff5e7',.55)
    diamond(c,hx+radius*.87,hy+height*.13,10,15,'#fffcfd')
   }
   diamond(c,A+radius*.48,B+height*.29,5.8,8.8,'#fffaff')
   light(c,A+radius*.37,B+height*.4,24,'#fffedb',.82);c.restore()
  }
  c.fillStyle=linear(c,0,base,0,base+48,[[0,'#893a75a3'],[.6,'#93268d22'],[1,'#96257300']])
  c.fillRect(250,470,850,280)
  c.restore()
 }
 // Upper and lower eyelids have separate curves. The iris never changes scale on closure.
 function lids(f){
  const F=ease(0,.26,f)
  function shade(x,y,w,h,op){
   c.save();c.translate(x,y);c.scale(w,h)
   light(c,0,0,1,'#dc88ad',op);c.restore()
  }
  for(let right=0;right<=1;right++){
   c.save()
   const bounds=new Path2D(right?
    'M728 627 Q784 564 827 529 Q913 467 980 479 L1045 431 Q1077 555 1009 715 Q883 721 793 675Z':
    'M266 645 Q310 601 363 586 Q445 590 530 614 Q548 624 553 679 Q513 753 414 757 Q364 752 325 679Z')
   const skin=linear(c,0,right?480:590,0,right?718:752,[[0,right?'#fbe8e8':'#facddf'],[.31,'#fadce3'],[.75,'#fceeea'],[1,'#fdf1ef']])
   const rest=right?[751,610,850,526,983,493,1163,565]:[278,650,368,603,444,580,543,653]
   const lower=right?[756,633,832,699,1027,749,1128,609]:[319,674,386,759,475,749,535,687]
   const controls=rest.map((v,i)=>mix(v,lower[i],f))
   function pointAt(u){
    let v=1-u
    return [0,1].map(i=>v**3*controls[i]+3*v*v*u*controls[i+2]+3*v*u*u*controls[i+4]+u**3*controls[i+6])
   }
   function thickness(u){
    const start=right?28:33
    const peak=right?.7:.28
    return (4+(start-4)*(1-.5*f)*Math.exp(-(((u-peak)/.42)**2)))*ease(0,.13,u)*ease(1,.83,u)
   }
   const lash=new Path2D()
   for(let j=0;j<=2;j+=2)for(let i=0;i<=48;i++){
    const u=j?1-i/48:i/48,[x,y]=pointAt(u)
    lash.lineTo(x,y+(j-1)*thickness(u))
   }
   lash.closePath()
   c.save()
   c.clip(bounds);c.globalAlpha=F
   c.fillStyle=skin
   c.beginPath();c.moveTo(245,412);c.lineTo(250,470)
   for(let i=0;i<=64;i++){
    let u=i/64,[x,y]=pointAt(u)
    c.lineTo(x,y+thickness(u)*.63+ease(.7,.94,f)*63)
   }
   c.lineTo(1234,367);c.closePath();c.fill()
   if(f>.75){
    c.globalAlpha=ease(.75,.98,f)
    c.fillRect(235,424,984,345)
   }
   const [mx,my]=pointAt(.47)
   shade(mx,my-26,right?188:128,74,.14)
   c.restore()
   c.globalAlpha=F
   if(right){
    // Temple shadow behind the foreground lock.
    path(c,'M1054 516 L1113 486 Q1143 527 1186 561 Q1137 637 1110 709 L1013 689 Q1066 597 1054 516Z',skin)
    c.save();c.globalAlpha*=ease(.18,.8,f)
    path(c,'M796 628 Q957 770 1110 665 L1026 709 L881 708 Q819 697 796 628Z','#fdf0ed')
    c.restore()
   }else{
    c.save();c.globalAlpha*=ease(.09,.43,f)
    path(c,'M299 633 Q367 563 436 599 Q373 621 358 665 L400 734 Q368 724 299 633Z',skin)
    c.restore()
   }
   const ink=linear(c,right?745:276,610,right?1156:545,610,[[0,'#89345fbd'],[.32,'#8d3867'],[.63,'#9e3e70'],[1,'#8b315fb2']])
   c.fillStyle=ink;c.fill(lash)
   for(const u of right?[.68,.79,.86]:[.15,.23]){
    const [x,y]=pointAt(u),sign=right?1:-1
    c.beginPath();c.moveTo(x-13,y);c.quadraticCurveTo(x+sign*13,y-7,x+sign*22,y-35+f*17)
    c.quadraticCurveTo(x+sign*14,y-11,x+15,y+4);c.fill()
   }
   if(right){
    const fringe=linear(c,1030,554,1112,562,[[0,'#d889b9'],[.24,'#e4a0c7'],[.78,'#eda9ce'],[1,'#cd77a8']])
    c.globalAlpha=F*.96
    path(c,'M1052 428 Q1092 616 974 762 Q1092 695 1121 473 Q1103 465 1070 445Z',fringe)
    c.strokeStyle='#b6538bbf';c.lineWidth=8;c.beginPath()
    c.moveTo(1054,434);c.quadraticCurveTo(1090,612,974,761);c.moveTo(977,759);c.quadraticCurveTo(1092,695,1120,475);c.stroke()
    c.strokeStyle='#cb6b9c99';c.beginPath();c.moveTo(1120,487);c.quadraticCurveTo(1140,531,1173,559);c.stroke()
   }else{
    const wisp=linear(c,260,653,344,652,[[0,'#f09ccb77'],[.41,'#eda6cd'],[1,'#da88b2']])
    c.globalAlpha=F
    path(c,'M254 673 Q253 637 300 597 Q305 642 338 679 L320 684 Q286 668 254 673Z',wisp)
    path(c,'M322 662 Q365 579 421 573 Q388 610 352 642 Q329 655 322 662Z','#efa2c5')
    c.lineWidth=8;c.strokeStyle='#ae487ebd';c.beginPath();c.moveTo(275,592)
    c.quadraticCurveTo(320,642,362,742);c.moveTo(322,649);c.quadraticCurveTo(374,623,416,574);c.stroke()
    c.strokeStyle='#dd87ae92';c.beginPath();c.moveTo(413,575);c.quadraticCurveTo(458,616,541,603);c.stroke()
   }
   c.restore()
  }
 }
 function eyebrows(weight){
  // Only the segment between the bangs is exposed. A feathered wash replaces the old ink.
  if(weight<.008)return
  const off=-21*s.wide-9*s.tone+7*s.peace+11*s.shy-6*s.smile
  const lift=-12*s.shy+4*s.smile
  c.save();c.globalAlpha=weight
  c.clip(new Path2D('M855 303 Q926 295 959 319 L1014 384 L950 401 L845 375Z'))
  const skin=linear(c,848,324,982,355,[[0,'#f7d4e6'],[.27,'#fbe8e8'],[.8,'#fbece8'],[1,'#f8d4e4']])
  c.fillStyle=skin;c.fillRect(834,318,176,51)
  const col=linear(c,830,344,1000,345,[[0,'#d28ebb5f'],[.4,'#d38ab6'],[1,'#db88b822']])
  c.fillStyle=col;c.beginPath();c.moveTo(830,346+off+lift)
  c.quadraticCurveTo(908,318+off,1000,357+off);c.quadraticCurveTo(922,340+off,830,362+off+lift)
  c.fill();c.restore()
 }
 function mouth(){
  const {smile,shy,wide,peace,shape:q}=s
  const gain=opt.mouthgain*.01,voice=s.activity*gain
  const expression=sat(max(smile,shy,wide,peace))
  const rest=s.lipRest
  const opacity=sat(max(voice*1.6+rest*.88,expression*1.35))
  if(opacity<.005)return
  const link=opt.visemes&&voice>0
  const open=voice>0?sat(q[0]*gain):0
  const sealed=link?q[3]:0
  const round=sat((link?q[2]:0)+.63*wide*(1-s.activity))
  const spread=link?q[1]:.78*s.activity
  const teeth=link?q[4]:.31*s.activity
  let up=14*smile+6*shy+6*peace
  let W=109-19*s.activity+24*spread+10*smile-5*shy-44*round-4*sealed
  const H=max(0,(17+10*smile-13*shy-14*peace+22*wide)*(1-s.activity-rest)+open*97+3.7*voice-5*sealed)
  const cx=690-round*8-2*shy,cy=1008+peace*6
  c.save();c.globalAlpha=opacity
  // Interpolate cheek colour only in a feathered patch under the original lip line.
  c.drawImage(skin,498,918,386,221)
  c.translate(cx,cy);c.rotate(-.038)
  let corner=-up+round*(H*.29+5)+1.7,arc=5.8+7*smile+6*peace
  const top=-.19*H+arc,bottom=top+H
  const xL=-W,xR=W,yL=corner+1,yR=corner-2
  const lip=new Path2D()
  lip.moveTo(xL,yL)
  lip.bezierCurveTo(xL*(.7+.29*round),mix(corner-1,top,round),xL*.52,top+1,-W*.1,top)
  lip.bezierCurveTo(W*.39,top-1,W*(.73+.25*round),mix(corner+2,top,round),xR,yR)
  lip.bezierCurveTo(W*(.79+.22*round),mix(corner+6,bottom-5,round),W*.48,bottom,-W*.075,bottom)
  lip.bezierCurveTo(-W*.67,bottom,-W*(.78+.22*round),mix(corner+5,bottom-5,round),xL,yL)
  if(H>2){
   c.save();c.clip(lip)
   let depth=ease(5,40,H)
   c.fillStyle=linear(c,0,top,0,bottom,[[0,'#a44e73'],[.28,'#bc5a7f'],[.72,'#ea8296'],[1,'#ffc1bb']])
   c.fillRect(-151,-65,302,216)
   c.globalAlpha=opacity*(.88-.73*depth)
   c.fillStyle='#fff6f1';c.fillRect(-151,-65,302,216)
   c.globalAlpha=opacity*ease(12,40,H)
   ellipse(c,-W*.12,bottom+.045*H,W*.7,H*.4,'#ffa5ad',-.04)
   const D=min(H*.53,5+teeth*13+smile*4)
   c.globalAlpha=opacity*(.74+.2*teeth)*(1-.83*round)
   c.fillStyle='#fffaf8';c.beginPath();c.moveTo(-W*.79,top-20);c.lineTo(-W*.77,top+D*.43)
   c.quadraticCurveTo(-W*.13,top+D*1.36,W*.71,top+D*.59);c.lineTo(W*.84,top-20);c.fill()
   c.restore()
  }
  // Ink is darkest at the two corners. The lower lip and dimple keep a soft, broken contour.
  let ink=linear(c,-W,0,W,0,[[0,'#c57a90c7'],[.09,'#b75c78e0'],[.25,'#da8ca555'],[.36,'#dfa2a812'],[.7,'#c7849497'],[.93,'#b96981db'],[1,'#c17d9380']])
  c.lineCap='round';c.lineJoin='round'
  c.globalAlpha=opacity*(1-round*.92);c.strokeStyle=ink;c.lineWidth=6.3
  c.beginPath();c.moveTo(xL,yL);c.bezierCurveTo(xL*.7,corner-1,xL*.52,top+1,-W*.1,top);c.bezierCurveTo(W*.39,top-1,W*.73,corner+2,xR,yR);c.stroke()
  c.globalAlpha=opacity;c.strokeStyle='#c561793f';c.lineWidth=3.8
  if(H>3)c.stroke(lip)
  c.globalAlpha=opacity*(1-round*.88);c.fillStyle='#be667f98'
  for(const side of [-1,1]){
   c.save();c.translate(side*W,side===-1?yL:yR);c.scale(-side,1)
   c.beginPath();c.moveTo(-7,-2);c.lineTo(22,-4);c.lineTo(16,3);c.lineTo(32,16);c.quadraticCurveTo(5,7,-7,-2);c.fill()
   c.restore()
  }
  c.strokeStyle='#dd8d9b50';c.lineWidth=3.7;c.beginPath();c.moveTo(-32,bottom+17);c.quadraticCurveTo(-11,bottom+21,11,bottom+16);c.stroke()
  c.restore()
 }
 function skinPatch(art){
  const patch=document.createElement('canvas');patch.width=193;patch.height=111
  const b=patch.getContext('2d')
  // Source skin is sampled above and below the lip at the same horizontal coordinate.
  const u=864+498/3.5
  b.drawImage(art,u,752+964/3.5,386/3.5,3,0,0,193,111)
  let lower=document.createElement('canvas');lower.width=193;lower.height=111
  let l=lower.getContext('2d');l.drawImage(art,u,752+1077/3.5,386/3.5,5,0,0,193,111)
  l.globalCompositeOperation='destination-in';l.fillStyle=linear(l,0,23,0,86,[[0,'#0000'],[1,'#000']]);l.fillRect(0,0,193,111)
  b.drawImage(lower,0,0)
  b.globalCompositeOperation='destination-in'
  b.translate(96,53);b.scale(1.8,1)
  const grad=b.createRadialGradient(0,0,0,0,0,52)
  grad.addColorStop(0,'#000');grad.addColorStop(.73,'#000');grad.addColorStop(1,'#0000')
  b.fillStyle=grad;b.fillRect(-64,-66,128,132)
  return patch
 }
 let skin
 function prepare(pics){
  skin=skinPatch(pics.figure)
  irisArt=[iris(0,pics.figure),iris(1,pics.figure)]
  src=pics.sky
  gl.activeTexture(gl.TEXTURE2);img=texture(canvas);gl.activeTexture(gl.TEXTURE0)
  prior='';dirty=true
 }
 function paint(lid){
  if(dirty){rail();dirty=false}
  const fx=max(s.wide,s.tone*.5,s.smile,s.shy,s.peace)
  const eyes=finish.eyereflection||opt.lookat||opt.idleeyes||opt.eyeglow||fx>.001||hypot(s.eyeL,s.eyeR)>.004
  const need=eyes||s.activity>.001||s.lipRest>.001||(opt.layerlids&&lid>.001)
  if(!need)return false
  const state=[+eyes,lid,s.eyeL,s.eyeR,s.glow,s.smile,s.shy,s.wide,s.peace,s.activity,s.lipRest,s.tone,...s.shape].map(x=>Math.round(x*256)).join(',')
  if(prior===state)return true
  prior=state
  c.clearRect(0,0,canvas.width,canvas.height)
  c.save();c.scale(3/7,3/7)
  if(eyes&&(opt.layerlids||lid<.81)){
   c.save();c.globalAlpha=opt.layerlids?1:ease(.81,.43,lid)
   eyeball(0,lid);eyeball(1,lid);c.restore()
  }
  if(opt.layerlids&&lid>.001)lids(lid)
  if(opt.browmotion)eyebrows(min(.97,fx*1.15))
  mouth();c.restore()
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,img)
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,canvas)
  gl.activeTexture(gl.TEXTURE0)
  return true
 }
 // Only the right edge of the sky texture is involved. The figure, lens flare and moving train remain separate.
 function rail(){
  if(!src)return
  const layer=document.createElement('canvas');layer.width=164;layer.height=1014
  const r=layer.getContext('2d',{willReadFrequently:true})
  r.drawImage(src,3676,780,164,1014,0,0,164,1014)
  if(!opt.showrail){
   const pixels=r.getImageData(0,0,164,1014),raw=pixels.data.slice(),data=pixels.data
   const samp=(x,y,k)=>raw[4*(164*max(0,min(1013,Math.round(y)))+max(0,min(163,Math.round(x)-276)))+k]
   const marks=[[366,86,36,48],[366,216,40,46],[365,346,45,47],[365,511,71,76],[365,694,49,66],[365,836,46,44],[365,955,48,47]]
   // Preserve the diagonal sash edges through the area formerly under the bright, central crest.
   for(let [cx,cy,rx,ry] of marks){
    for(let y=cy-ry;y<=cy+ry;y++)for(let x=cx-rx;x<min(440,cx+rx+1);x++){
     const u=(x-cx)/rx,v=(y-cy)/ry,w=ease(1,.76,cy===511?Math.pow(u**6+v**6,1/6):hypot(u,v))
     if(!w)continue
     const i=4*(164*y+x-276)
     for(let k=0;k<3;k++){
      let side=mix(samp(cx-rx,y,k),samp(cx+rx,y,k),.5+.5*u)
      let top=mix(samp(x,cy-ry,k),samp(x,cy+ry,k),.5+.5*v)
      let val=mix(side,top,.42+.28*(v*v-u*u))
      if(cy===86)val=side
      if(cy===346)val=min(val,[3,2,28][k])
      if(cy===511){
       const a=x-365,lim=524-.274*a+.00045*a*a
       const edge=488-.94*a+.0008*a*a
       const along=sat((x-303)/110)
       const ribbon=mix([27,12,74][k],[5,4,39][k],along)
       const fabric=mix([52,33,111][k],[38,25,94][k],along)
       const upper=mix([51,34,90][k],[38,23,79][k],ease(465,503,y))
       const above=mix(ribbon,upper,ease(edge-5,edge+6,y))
       val=mix(above,fabric,ease(lim-13,lim+7,y))
       val+=Math.exp(-(((y-lim)/4.8)**2))*[25,24,23][k]
      }
      if(cy===694){
       const edge=723+(x-365)*.87
       const side=sat((x-316)/91)
       val=mix(mix([50,30,110][k],[38,25,91][k],side),[30,14,85][k],ease(edge-9,edge+10,y))
       val+=Math.exp(-(((y-edge)/3.6)**2))*[10,8,11][k]
      }
      data[i+k]=mix(raw[i+k],val,w)
     }
    }
   }
   r.putImageData(pixels,0,0)
   for(let [x,y,d] of [[64,102,2.5],[125,140,1.7],[110,202,4],[32,272,3],[92,317,2],[73,369,1.7],[126,828,2.7],[96,948,2.3],[66,969,1.6]])light(r,x,y,d,'#ccb8ff',.48)
  }
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,mats.sky);gl.texSubImage2D(gl.TEXTURE_2D,0,3676,780,gl.RGBA,gl.UNSIGNED_BYTE,layer)
 }
 return {prepare,opt,apply,s,advance,paint,readTrack,eyelid}
}
