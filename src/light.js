'use strict';
const fx=document.querySelector('#fx'),g=fx.getContext('2d');
let rng=8094;
const rand=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296)
const flecks=Array.from({length:154},()=>Array.from({length:8},rand))
const sparks=Array.from({length:64},()=>Array.from({length:6},rand));
const accents=[[215,45,17],[360,430,15],[290,611,28],[108,370,12],[409,423,19],[454,504,11],[527,582,17],[344,484,12],[189,172,22],[308,282,18],[310,499,20],[1298,55,11],[1219,67,9],[712,55,9],[615,51,9],[232,201,13],[484,237,14],[833,30,8]];
function stamp(type){
 let c=document.createElement('canvas');c.height=c.width=160;let h=c.getContext('2d');
 h.translate(80,80);let a=h.createRadialGradient(0,0,0,0,0,80)
 a.addColorStop(0,'#ffefff');a.addColorStop(.09,'#ffeaffdc');a.addColorStop(.31,'#dcabff55');a.addColorStop(1,'#9a69ff00')
 h.fillStyle=a;h.fillRect(-80,-80,160,160);
 if(type){h.fillStyle='#fff7fe';h.beginPath();h.moveTo(0,-58);h.bezierCurveTo(4,-5,4,-4,44,0);h.bezierCurveTo(4,4,4,5,0,58);h.bezierCurveTo(-4,5,-4,4,-44,0);h.bezierCurveTo(-4,-4,-4,-5,0,-58);h.fill()}
 return c
}
const stars=[stamp(false),stamp(true)]
function star(x,y,d,a,type=1){if(a<.006)return;g.globalAlpha=min(a,1);g.drawImage(stars[type],x-d,y-d,2*d,2*d)}
function petal(k){
 const c=document.createElement('canvas');c.width=140;c.height=80
 let h=c.getContext('2d'),p=h.createLinearGradient(35,12,66,63)
 p.addColorStop(0,['#caacff','#fff2fb','#9dcfff','#ffcadd'][k])
 p.addColorStop(.5,['#f5d6ff','#f399d7','#c9b8ff','#fff7d9'][k]);p.addColorStop(1,'#bd79f2')
 h.shadowBlur=10;h.shadowColor='#ffa2ef';h.fillStyle=p;h.beginPath();h.moveTo(14,45);h.bezierCurveTo(44,38,58,8,125,26);h.bezierCurveTo(93,31,74,73,14,45);h.fill()
 h.fillStyle='#fff8ffab';h.quadraticCurveTo(60,58,125,26);h.quadraticCurveTo(63,45,14,45);h.fill()
 return c
}
const pink=[0,1,2,3].map(petal)
const earringLight=bind(897,323,'body')
function lights(t,P,m,T,click){
 g.clearRect(-2,-218,1924,1204);g.save();g.globalCompositeOperation='lighter';
 const f=t/12.8;
 const calm=touch.mem.calm||0
 const quiet=()=>(finish.nightbalance?.61:1)*(1-.72*calm)
 for(let i=0;i<accents.length;i++){
  let [x,y,r]=accents[i],p=(.5+.5*cos(P.a*(i%3+2)+i*4.72))**6;
  p*=quiet(x,y)
  star(x,y,r*4,.2*p,0);star(x,y,r,.88*p)
 }
 for(let i=0;i<flecks.length;i++){
  const [k,l,c,d,z,e,r,b]=flecks[i],u=(k+f*(i%2+1))%1;
  let x=l*1850+(u-.5)*(102+204*d)+16*sin(TAU*u+z*6),y=-180+1138*c+(u-.5)*(-91-e*140)+13*cos(TAU*u+r*6);
  if(x>1816||x<13)continue;
  let fade=ease(104,182,hypot(x-830,y-232))*(1-ease(422,364,x)*ease(50,115,y)*ease(711,627,y));
  star(x,y,(i%8===0?15:5)*(1+b),(.21+.45*z)*fade*quiet(x,y)*sin(Math.PI*u)**2,i%8===0?1:0)
 }
 for(let i=0;i<16;i++){
  let u=(f*3+i*.61803)%1,a=i*2.39996;
  star(m[0]+25*cos(a)+u*(69+46*sin(a)),m[1]+34*sin(a)-u*(83+40*cos(a)),i%3?6:13,.78*(1-.56*calm)*sin(Math.PI*u)**2,i%3?0:1)
 }
 star(m[0],m[1],90,(.24+.18*sin(5*P.a))*(1-.48*calm),0)
 if(timer.alarm())star(m[0],m[1],106,.33+.15*sin(Date.now()*.005),0)
 for(let [i,v] of gemPoints.entries()){
  let a=[0,0];deform(i===5&&face.opt.facefocus?earringLight:v,P,a,0);let r=(.5+.5*sin((3+i%3)*P.a+4.63*i))**6;
  r*=(1-.64*calm)*(finish.nightbalance?.74:1)
  star(...a,24,.93*r);star(...a,60,.33*r,0)
 }
 if(cfg.petals){
 g.globalCompositeOperation='source-over'
 for(let i=0;i<48;i++){
  let [k,l,b,z,c,d,r,v]=flecks[i],u=(k+f*(i%8?1:2))%1;
  let x=1920*(l-.28)+u*(612+450*b),y=-139+1056*z-(u-.5)*(55+d*238)+43*sin(6*u+5*r);
  let a=ease(30,150,x)*ease(1824,1700,x)*ease(-199,-126,y)*ease(968,890,y)*ease(126,251,hypot(x-830,y-232))*ease(0,.18,u)*ease(1,.82,u);
  if(x<525)a*=max(ease(437,525,x),ease(98,31,y),ease(642,728,y))
  if(a<.012)continue;
  let w=12+44*c**1.6;
  let fade=(.4+.53*d)*(1-.85*calm)*(finish.nightbalance?.76:1)
  if(finish.petalsdepth){
   const depth=.32+.68*c
   // Smaller, lower-contrast petals recede behind the gaze and crystal.
   // Keep clear of the lettering, both palms and open dials.
   w*=.65+.48*depth
   fade*=.48+.56*depth
   const px=924+(x-924-P.tx)/P.scale,py=536+(y-536-P.ty)/P.scale
   fade*=.31+.69*ease(68,188,hypot(px-548,py-334))
   fade*=.4+.6*ease(115,270,hypot(px-840,py-230))
   if(finish.cleartype)fade*=1-.8*max(T,touch.mem.panel)*ease(185,98,hypot(x-clockAt.x,y-clockAt.y))
   y+=19*(1-depth)*sin(2*TAU*u+z*6)
   x+=27*(1-depth)*cos(TAU*u+v*6)
  }
  g.save();g.globalAlpha=a*fade;g.translate(x,y);g.rotate(-.3+.7*sin(3*TAU*u+4*r)+.7*cos(10*u+6*v));
  g.scale(1,.26+.83*Math.abs(sin(TAU*(u*(2+Math.floor(4*b))+v))));g.drawImage(pink[i%4],-.5*w,-.3*w,w,.6*w);g.restore()
 }}
 if(click&&click.age<1.45){
  g.globalCompositeOperation='lighter'
  for(let [i,[a,b,d,z]] of sparks.entries()){
   let u=sat(click.age/(.72+z*.72));let r=(24+b*160)*(1-(1-u)**3);
   const X=click.x+r*cos(TAU*a),Y=click.y+r*.86*sin(TAU*a)-u*u*76
   const fade=face.opt.facefocus?ease(51,99,hypot(X-835-P.tx,Y-271-P.ty)):1
   star(X,Y,5+20*d,.78*fade*(1-u)**1.4,i%4?0:1)
  }
 }
 g.restore()
 // Text is drawn once, after the particle mask in drawTouch.
}
const weekdays=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
// Rasterize the local clock once per minute at the output resolution. The
// surrounding ticks can animate without scaling or re-hinting the letters.
const dialPlate=document.createElement('canvas')
let dialKey=''
function updateDialPlate(n,s,count){
 const key=count?s+'/'+count.key:[s,n.getFullYear(),n.getMonth(),n.getDate(),n.getHours(),n.getMinutes()].join('/')
 if(key===dialKey)return
 const r=Math.ceil(151*s),two=x=>String(x).padStart(2,'0')
 dialPlate.width=dialPlate.height=2*r
 const c=dialPlate.getContext('2d')
 c.translate(r,r)
 const gr=c.createRadialGradient(0,0,15*s,0,0,145*s)
 gr.addColorStop(0,'#190f39f0');gr.addColorStop(.55,'#231044e7');gr.addColorStop(1,'#42267700')
 if(!finish.astraldial){c.fillStyle=gr;c.fillRect(-r,-r,2*r,2*r)}
 c.textAlign='center';c.textBaseline='middle';c.shadowColor='#d09eff';c.shadowBlur=(finish.astraldial?5:9)*s
 if(count){timer.labels(c,s,count);dialKey=key;return}
 if(finish.airedial){
  c.shadowBlur=4*s;c.shadowColor='#100b2e'
  c.fillStyle='#f9edfa';c.font='400 '+51*s+'px "Times New Roman",serif'
  c.fillText(two(n.getHours())+':'+two(n.getMinutes()),0,Math.round(-10*s))
  const date=n.getFullYear()+'.'+two(n.getMonth()+1)+'.'+two(n.getDate())
  const day=weekdays[n.getDay()],y=Math.round(28*s)
  const left='400 '+16*s+'px "Times New Roman",serif',right='italic '+16.7*s+'px "Times New Roman",serif'
  c.font=left;const l=c.measureText(date).width
  c.font=right;const w=c.measureText(day).width
  const d=Math.round((l-w)*.5)
  c.fillStyle='#e7d9f1';c.font=left;c.fillText(date,Math.round(-w/2-8*s),y)
  c.fillStyle='#f5c6e0';c.beginPath();c.arc(d,y,1.35*s,0,TAU);c.fill()
  c.fillStyle='#efdae9';c.font=right;c.fillText(day,Math.round(l/2+8*s),y)
  dialKey=key;return
 }
 if(finish.astraldial){
  // Fixed baselines and a cached, single-scale plate also during fades.
  c.shadowColor='#151030';c.shadowBlur=4*s
  const glow=c.createLinearGradient(0,-37*s,0,11*s)
  glow.addColorStop(0,'#fffbfa');glow.addColorStop(.59,'#fff2fc');glow.addColorStop(1,'#e2d7ff')
  c.fillStyle=glow;c.font='400 '+55*s+'px "Times New Roman",serif'
  c.fillText(two(n.getHours())+':'+two(n.getMinutes()),0,Math.round(-13*s))
  c.fillStyle='#f1e4fa';c.font=16*s+'px "Segoe UI",sans-serif'
  c.fillText(n.getFullYear()+' · '+two(n.getMonth()+1)+' · '+two(n.getDate()),0,Math.round(25*s))
  c.fillStyle='#f4d2e9';c.font='italic '+18*s+'px Georgia,"Times New Roman",serif'
  c.fillText(weekdays[n.getDay()],0,Math.round(51*s))
  dialKey=key;return
 }
 c.fillStyle='#fff6ff';c.font='500 '+52*s+'px "Georgia","Times New Roman",serif'
 c.fillText(two(n.getHours())+':'+two(n.getMinutes()),0,Math.round(-15*s))
 c.fillStyle='#f9dbff';c.font=16*s+'px "Microsoft YaHei",sans-serif'
 c.fillText(n.getFullYear()+' · '+two(n.getMonth()+1)+' · '+two(n.getDate()),0,Math.round(26*s))
 c.fillStyle='#ffe8fe';c.font=17*s+'px Georgia,"Times New Roman",serif'
 c.fillText(weekdays[n.getDay()],0,Math.round(51*s))
 dialKey=key
}
function dial(op,t){
 if(timer.focus.s.panel){
  const s=timer.focus.s
  if(s.fromDial){
   const age=touch.mem.time-s.shown
   const prev=1-ease(0,.105,age)
   if(prev>.002)clockFace(op*prev,t)
   if(age<.26)astral.bridge(clockAt,105+36*ease(0,.26,age),op*(1-prev-ease(.118,.26,age)))
  }
  timer.focus.panel(op);return
 }
 const back=touch.mem.time-(timer.focus.s.returnAt??-1)
 if(back<.16&&!timer.alarm())astral.bridge(clockAt,105+36*ease(.16,0,back),op*ease(.16,0,back))
 clockFace(op*(timer.alarm()?1:ease(0,.16,back)),t)
}
function clockFace(op,t){
 const n=new Date(),m=g.getTransform(),s=m.a
 const count=timer.display(n.getTime())
 updateDialPlate(n,s,count)
 g.save();g.globalAlpha=op
 g.setTransform(1,0,0,1,Math.round(m.e+clockAt.x*m.a),Math.round(m.f+clockAt.y*m.d))
 const near=count||timer.dragging?1:touch.mem.dialNear||0
 if(finish.astraldial){
  g.save();g.scale(s,s);astral.orbit(105,op,near,count?'count':'time');g.restore()
 }
 g.drawImage(dialPlate,-dialPlate.width/2,-dialPlate.height/2)
 g.scale(s,s)
 g.save();if(!finish.astraldial)g.scale(.93+op*.07,.93+op*.07)
 if(count)timer.trail(count,op)
 if(!finish.astraldial){
 g.strokeStyle='#f9e5ffab';g.lineWidth=.96;g.shadowColor='#d09eff';g.shadowBlur=7
 for(let r of [101,108]){
  g.beginPath();g.arc(0,0,r,.13,Math.PI-.13);g.moveTo(-r*cos(.13),-r*sin(.13));g.arc(0,0,r,Math.PI+.13,TAU-.13);g.stroke()
 }
 g.save()
 for(let i=0;i<60;i++){
  g.rotate(TAU/60);g.beginPath();g.moveTo(0,-99);g.lineTo(0,i%5===4?-91:-96);g.lineWidth=i%5===4?1.5:.7;g.stroke()
 }
 g.restore()
 }
 let a=(n.getSeconds()+n.getMilliseconds()/1000)*TAU/60-Math.PI/2;
 if(!count&&finish.astraldial){
  const r=105
  g.save();g.rotate(a)
  const track=g.createLinearGradient(0,-52,0,0)
  track.addColorStop(0,'#fbd6ff00');track.addColorStop(1,'#fff0e6d7')
  g.strokeStyle=track;g.lineWidth=1.04;g.beginPath();g.arc(0,0,r,-.51,0);g.stroke()
  star(r,0,13,op*.95);g.restore()
 }else if(!count)star(cos(a)*108,sin(a)*108,16,op)
 if(!finish.astraldial){star(111,0,18,op);star(-111,0,18,op)}
 g.restore()
 g.shadowColor='#d09eff';g.shadowBlur=11
 if(!finish.astraldial){
  if(count||!timer.focus.available())star(0,-66,15,op)
  if(!count||!timer.focus.opt.quickadjust||count.mode==='done'||count.mode==='edit')star(0,72,9,.75*op)
 }
 timer.focus.controls(op,count);g.restore()
}
