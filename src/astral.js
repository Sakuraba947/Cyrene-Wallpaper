'use strict'
// Shared drawing vocabulary for the crystal, timepiece and memory dial.
// All decoration is below text and lives on the existing overlay canvas.
const astral=(()=>{
 const silk='#ffe7d7',lilac='#e8d9ff',snow='#fff9ff',rose='#ffc0e3'
 function linear(c,x1,y1,x2,y2,colors){
  const q=c.createLinearGradient(x1,y1,x2,y2)
  colors.forEach((v,i)=>q.addColorStop(i/(colors.length-1),v))
  return q
 }
 function stone(c,x,y,r,alpha,base=rose){
  c.save();c.translate(x,y);c.globalAlpha=alpha
  c.fillStyle=linear(c,-r*.55,0,r*.55,0,[base,snow,'#d395d5',base])
  c.beginPath();c.moveTo(0,-r);c.lineTo(r*.55,0);c.lineTo(0,r);c.lineTo(-r*.55,0);c.closePath();c.fill()
  c.fillStyle='#fff8ffc7';c.beginPath();c.moveTo(0,-r);c.lineTo(r*.55,0);c.lineTo(0,r*.19);c.fill()
  c.restore()
 }
 // A pair of open helices as on the lettering and the white headpiece.
 function laurel(c,r,a,side,from,k,metal){
  c.save();c.rotate(from);c.scale(side,1)
  c.strokeStyle=metal;c.lineWidth=.82
  c.globalAlpha=.85*a;c.beginPath();c.arc(0,0,r,-Math.PI/2+.038,-Math.PI/2+.55*k);c.stroke()
  for(let i=0;i<7;i++){
   const u=i/6,v=(.08+.424*u)*k
   const w=(13.5-5.4*u)*k,s=i%2?1:-1
   c.save();c.rotate(v);c.translate(0,-r);c.scale(1,s);c.rotate(-.32-.19*(1-u))
   c.globalAlpha=a*(.92-.4*u)
   c.fillStyle=linear(c,0,-4,w,1,[snow,i%3?silk:'#dfbcec','#b7a7f877'])
   c.beginPath();c.moveTo(0,0);c.bezierCurveTo(.4*w,-.5*w,.75*w,-.12*w,w,-.27*w)
   c.quadraticCurveTo(w*.7,w*.13,0,0);c.fill()
   c.strokeStyle='#fff8f9d9';c.lineWidth=.54;c.beginPath()
   c.moveTo(0,0);c.quadraticCurveTo(w*.4,-w*.105,w,-.27*w);c.stroke()
   c.restore()
  }
  c.restore()
 }
 const cache=new Map()
 function plate(r,s,style){
  s=Math.round(min(2.5,max(1.35,s))*20)/20
  const key=style+'-'+r+'-'+s
  if(cache.has(key))return cache.get(key)
  const pic=document.createElement('canvas'),half=Math.ceil(s*(r+28));pic.width=pic.height=half*2
  const c=pic.getContext('2d');c.translate(half,half);c.scale(s,s)
  const disk=c.createRadialGradient(0,0,0,0,0,r+22)
  disk.addColorStop(0,'#160e34ec');disk.addColorStop(.57,'#1c123ce4')
  disk.addColorStop((r-6)/(r+22),'#29174bcf');disk.addColorStop(r/(r+22),'#493377a8')
  disk.addColorStop((r+1)/(r+22),'#7953bb34');disk.addColorStop(1,'#8660e500')
  c.fillStyle=disk;c.fillRect(-r-23,-r-23,2*r+46,2*r+46)
  c.save();c.beginPath();c.arc(0,0,r-.6,0,TAU);c.clip()
  c.fillStyle=linear(c,-r,-r,r,r,['#b782ff79','#da8bd527','#6b5bb400','#9ac9fd29','#649ff87a']);c.fillRect(-r,-r,2*r,2*r)
  for(let i=0;i<96;i++){
   const a=i*2.39996,rho=r*(.42+.57*((i*89%103)/103)**.55)
   c.fillStyle=i%3?snow:'#ffbce0';c.globalAlpha=(.12+.45*(i*11%17)/17)*ease(.48,.83,rho/r)
   c.beginPath();c.arc(rho*cos(a),rho*sin(a),i%11?.56:1.04,0,TAU);c.fill()
  }
  c.restore()
  const border=linear(c,-r,-r,r,r,['#9fceff','#ffe4d9','#edb4df','#c0e8ff','#fff4e0'])
  c.lineCap='round'
  for(let i=0;i<4;i++){
   const a=i*TAU/4
   c.lineWidth=1.05;c.strokeStyle=border;c.globalAlpha=.87;c.beginPath()
   c.arc(0,0,r,a+.084,a+Math.PI*.5-.084);c.stroke()
   c.globalAlpha=.39;c.lineWidth=.8
   c.beginPath();c.arc(0,0,r-5,a+.06,a+Math.PI*.5-.06);c.stroke()
   c.globalAlpha=.66;c.beginPath();c.arc(0,0,r+4,a+.225,a+.59);c.stroke()
   for(let j=0;j<3;j++){
    const w=a+.63+.052*j
    c.beginPath();c.fillStyle=silk;c.arc((r+4)*cos(w),(r+4)*sin(w),1.18-.26*j,0,TAU);c.fill()
   }
   c.save();c.rotate(a);stone(c,0,-r,i%2?6.5:7.8,.94,i%2?'#a2cdff':rose)
   c.lineWidth=.78;c.strokeStyle=silk;c.globalAlpha=.88;c.beginPath()
   c.moveTo(-11,-r);c.quadraticCurveTo(-4,-r-1,0,-r-11);c.quadraticCurveTo(4,-r-1,11,-r)
   c.quadraticCurveTo(5,-r+1,0,-r+10);c.quadraticCurveTo(-5,-r+1,-11,-r);c.stroke()
   c.restore()
  }
  for(let side of [-1,1]){
   laurel(c,r+1,1,side,0,1,border)
   laurel(c,r+1,.85,side,Math.PI,.78,border)
  }
  if(style==='dial'){
   c.strokeStyle=border
   for(let j=0;j<60;j++){
    c.save();c.rotate(j*TAU/60);c.lineWidth=j%5?.75:1.4;c.globalAlpha=j%5?.51:.89
    c.beginPath();c.moveTo(0,-r+9);c.lineTo(0,-r+(j%5?12.5:16));c.stroke();c.restore()
   }
  }
  if(cache.size>8)cache.clear()
  const out={pic,h:half/s};cache.set(key,out);return out
 }
 function medallion(r,a,style,t=0){
  const {pic,h}=plate(r,g.getTransform().a,style)
  g.save();g.globalAlpha=a;g.drawImage(pic,-h,-h,2*h,2*h)
  g.globalCompositeOperation='lighter'
  for(let j=0;j<4;j++){
   const b=(.5+.5*cos(2.2*t+1.5*j))**4
   star(0,-r,17+4*b,(.46+.4*b)*a)
   glow(0,-r,26,.24*a*(.48+.5*b),'#ef9df7')
   g.rotate(Math.PI/2)
  }
  g.restore()
 }
 // Unframed clock. The two strokes fade into the surrounding night sky.
 // Keep the active ring at the exact radius used by countdown.trail.
 function orbit(r,a,near,mode){
  const menu=mode==='focus'||mode==='journal',reading=mode==='time'
  g.save();g.lineCap='round'
  const mist=g.createRadialGradient(0,0,2,0,0,r*1.24)
  mist.addColorStop(0,'#100e2e');mist.addColorStop(.49,'#131132ef')
  mist.addColorStop(.7,'#1a1340cf');mist.addColorStop(.91,'#22184539');mist.addColorStop(1,'#2f236000')
  g.globalAlpha=a*(menu?.99:reading?(finish.airedial?.31+.33*near:.48+.21*near):.85)
  g.fillStyle=mist;g.fillRect(-r*1.25,-r*1.25,r*2.5,r*2.5)
  for(let sign of [-1,1]){
   g.save();if(sign<0)g.rotate(Math.PI)
   const tint=sign<0?'#bbdaff':'#ffc7e7'
   const arcLight=linear(g,0,-r,0,r,[tint+'00',tint+'8c','#fff9f6e9',tint+'94',tint+'00'])
   g.strokeStyle=arcLight;g.globalAlpha=a*(menu?.59:reading&&finish.airedial?.39+.45*near:.58+.26*near)
   const cut=reading&&finish.airedial?1-near:0
   g.lineWidth=.98;g.beginPath();g.arc(0,0,r,-1.54+cut*(sign<0?.56:.27),1.52-cut*(sign<0?.21:.71));g.stroke()
   // One hairline tapers off beyond the orbit like the fine strands in the sky.
   g.strokeStyle=linear(g,r*.78,-r*.76,r,.23*r,[tint+'00',tint+'83',tint+'00'])
   g.lineWidth=.88;g.beginPath();g.moveTo(.59*r,-.86*r)
   g.bezierCurveTo(.93*r,-.66*r,1.065*r,-.17*r,.985*r,.22*r);g.stroke()
   g.rotate(-.47+cut*(sign<0?.19:-.21))
   star(r,0,10.8,(.82-.28*cut)*a)
   g.restore()
  }
  if(!menu&&near>.004){
   g.globalAlpha=a*.62*near;g.lineWidth=.94;g.strokeStyle='#fce4ff'
   g.beginPath();g.arc(0,0,r,0,TAU);g.stroke()
   for(let i=0;i<60;i++){
    const large=i%5===0
    g.globalAlpha=a*near*(large?.88:.53)
    g.lineWidth=large?1.35:.8
    g.beginPath();g.moveTo(0,-r+4);g.lineTo(0,-r+(large?10:6.6));g.stroke()
    g.rotate(TAU/60)
   }
  }
  g.restore()
 }
 function bridge(at,r,a){
  if(a<.003||!finish.astraldial)return
  g.save();g.translate(at.x,at.y);orbit(r,a,0,'time');g.restore()
 }
 function sprig(a,full=false){
  const tone=linear(g,-65,0,65,0,['#c2cbff','#fff5eb','#fbb4dc'])
  g.save()
  if(full){
   for(const side of [-1,1])laurel(g,125,a,side,0,1,tone)
  }else{
   g.rotate(-.32)
   laurel(g,122,a*.84,-1,0,.62,tone)
   stone(g,0,-122,5,a*.9)
  }
  g.restore()
 }
 function band(c,x,y,w,h,alpha,kind='soft',hot=false){
  const main=kind==='main',cool=kind==='cool',thin=kind==='thin'
  c.save();c.translate(x,y);const d=w/2,v=h/2
  const color=main?['#ffb5df00','#d86baf71','#b667b292','#9f73d274','#db91ff00']:
   cool?['#6cb0ff00','#78bdfb40','#89ddff35','#7ab5ff00']:['#b895ff00','#bf9be736','#e998d837','#dd9afb00']
  c.fillStyle=linear(c,-d,0,d,0,color);c.globalAlpha=alpha
  c.beginPath();c.moveTo(-d,0);c.quadraticCurveTo(-d+v*.86,-v,-d+v,-v)
  c.lineTo(d-v,-v);c.lineTo(d,0);c.lineTo(d-v,v);c.lineTo(-d+v,v);c.closePath();c.fill()
  if(hot){c.fillStyle='#fff0f422';c.fill()}
  const tint=cool?'#aae6ff':main?'#ffdaec':'#eabcea'
  c.lineWidth=main?1.08:.8
  c.strokeStyle=linear(c,-d,0,d,0,[tint+'00',hot?snow:tint,hot?snow:silk,tint,tint+'00'])
  c.globalAlpha=alpha*(hot?1:main?.86:thin?.52:.63)
  for(const j of [-1,1]){
   c.beginPath();c.moveTo(-d,j*(v-5));c.quadraticCurveTo(-d*.76,j*v,-d*.47,j*v)
   c.lineTo(d*.47,j*v);c.quadraticCurveTo(d*.76,j*v,d,j*(v-5));c.stroke()
  }
  if(main||hot)for(const j of [-1,1])stone(c,j*(d-7),0,main?5.6:3.3,alpha,tint)
  c.restore()
 }
 function mini(a,hot){
  g.save()
  const wash=linear(g,-100,0,100,0,['#24134200','#221139de','#1a1035ee','#241342de','#24134200'])
  g.fillStyle=wash;g.globalAlpha=a;g.fillRect(-100,-20,200,40)
  band(g,0,0,181,40,a,'thin',hot);stone(g,-71,0,7.6,a,'#a1eaff')
  star(-71,0,17,.73*a);g.restore()
 }
 function shard(x,y,r,tint,h,breath,flare,phase){
  g.save();g.translate(x,y);g.rotate(.065*sin(phase))
  const gain=finish.softstars?.59+.41*h:1
  const a=(.52+.21*breath+.16*flare+.22*h)*gain
  glow(0,0,r*(2.6+.74*h),(.16+.14*breath+.14*flare+.16*h)*gain,tint)
  g.globalCompositeOperation='source-over'
  stone(g,0,0,.92*r,a,tint)
  g.globalAlpha=sat(a);g.lineWidth=.77;g.strokeStyle=snow
  g.beginPath();g.moveTo(0,-r*1.16);g.quadraticCurveTo(.13*r,-.33*r,.66*r,0)
  g.quadraticCurveTo(.12*r,.33*r,0,1.16*r);g.quadraticCurveTo(-.12*r,.33*r,-.66*r,0)
  g.quadraticCurveTo(-.12*r,-.33*r,0,-1.16*r);g.closePath();g.stroke()
  g.globalCompositeOperation='lighter'
  star(0,0,r*(1.13+.7*flare+.48*h),a)
  if(h>.01){
   for(const j of [-1,1]){
    const a=phase*.73+j*1.57
    arc(0,0,r*1.32,.85,tint,h*.61,a-.7,a+.7)
    star(1.32*r*cos(a),1.32*r*sin(a),6,h)
   }
  }
  g.restore()
 }
 return {shard,medallion,band,mini,stone,orbit,sprig,bridge}
})()
