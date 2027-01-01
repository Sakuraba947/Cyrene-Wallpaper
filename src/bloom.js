'use strict';
// All feedback is composited on the existing effects canvas. The underlying image is never resampled.
function glow(x,y,r,a,color='#ffc0f3'){
 if(a<.002)return
 const d=g.createRadialGradient(x,y,0,x,y,r)
 d.addColorStop(0,color);d.addColorStop(.48,color+'68');d.addColorStop(1,color+'00')
 g.fillStyle=d;g.globalAlpha=sat(a);g.fillRect(x-r,y-r,2*r,2*r)
}
function arc(x,y,r,width,color,alpha,from=0,to=TAU){
 if(alpha<.003||r<0)return
 g.beginPath();g.arc(x,y,r,from,to);g.lineWidth=width;g.strokeStyle=color;g.globalAlpha=sat(alpha);g.stroke()
}
function glint(x,y,r,alpha,phase=0){
 g.save();g.translate(x,y);g.rotate(phase);g.globalAlpha=sat(alpha);g.strokeStyle='#ffe2fa';g.lineWidth=.95
 g.beginPath();g.moveTo(0,-r);g.lineTo(r*.64,0);g.lineTo(0,r);g.lineTo(-r*.64,0);g.closePath();g.stroke()
 star(0,0,r*.8,alpha);g.restore()
}
function flurry(x,y,n,u,w,h,fade=1){
 g.save();g.globalCompositeOperation='source-over'
 for(let i=0;i<n;i++){
   let [a,b,c,d,e]=sparks[i%64],v=(u-a*.25)/.75
   if(v<0||v>1)continue
   g.save();g.globalAlpha=.94*sin(Math.PI*v)*fade;g.translate(x+(b-.5)*w*(.34+v)+sin(v*6+e*TAU)*27,y+h*(v-.24-.34*e)-sin(v*3)*32)
   g.rotate(6*d+v*(4*c-2));g.scale(.66+.74*c,.65*sin(6*v+d*TAU))
   g.drawImage(pink[(i+1)%4],-19,-10,38,20);g.restore()
 }
 g.restore()
}
// A faceted flower. Each petal has a folded edge, a shaded back and a fine vein.
function blossom(x,y,r,spin,bloom,opacity){
 if(opacity<.005||r<1)return
 g.save();g.translate(x,y);g.rotate(spin);g.globalCompositeOperation='lighter'
 glow(0,0,r*1.91,.44*opacity,'#e883ee')
 g.globalCompositeOperation='source-over'
 for(let layer=0;layer<3;layer++){
  let n=layer?5:7
  let R=r*(1-layer*.26),open=ease(.14*layer,.62+.18*layer,bloom)
  for(let j=0;j<n;j++){
   g.save()
   const angle=TAU*j/n+layer*.52
   g.rotate(angle)
   let lag=1-open,k=R/60
   g.translate(2*lag*R*cos(angle+TAU*bloom),-lag*1.65*R)
   g.rotate(lag*.94)
   g.scale(k*(.32+.68*open),k*(.73+.27*open))
   let grad=g.createLinearGradient(-15,-12,16,-54)
   grad.addColorStop(0,['#792b88','#9b358c','#b63e85'][layer]);grad.addColorStop(.4,'#ed87cb')
   grad.addColorStop(.76,layer===0?'#d7a3ff':'#ffc1df');grad.addColorStop(1,'#fff8ff')
   g.fillStyle=grad;g.globalAlpha=opacity*(.91-.09*lag);g.strokeStyle='#fff6ff';g.lineWidth=1.35
   g.beginPath();g.moveTo(0,2);g.bezierCurveTo(-10,-9,-33,-30,-14,-49);g.quadraticCurveTo(-8,-53,2,-61)
   g.bezierCurveTo(4,-53,23,-48,20,-32);g.quadraticCurveTo(18,-17,0,2);g.fill();g.stroke()
   g.globalAlpha=.6*opacity;g.fillStyle='#ffe4f9';g.beginPath();g.moveTo(0,-3);g.quadraticCurveTo(-8,-29,2,-61)
   g.quadraticCurveTo(-1,-39,11,-28);g.closePath();g.fill()
   g.globalAlpha=.78*opacity;g.beginPath();g.moveTo(0,-8);g.quadraticCurveTo(1,-24,-13,-43);g.moveTo(0,-8);g.quadraticCurveTo(5,-14,16,-34);g.lineWidth=.64;g.stroke()
   g.restore()
  }
 }
 g.globalCompositeOperation='lighter'
 for(let i=0;i<7;i++)star(cos(i*TAU/7)*r*.15,sin(i*TAU/7)*r*.15,r*.106,opacity,0)
 star(0,0,r*.58,opacity);glow(0,0,r*.32,opacity,'#ffe2a5')
 g.restore()
}
function drawGift(o,t){
 const [px,py]=touch.anchor(520,384),open=ease(0,1.74,t),leave=ease(2.56,4.76,t),out=ease(5.53,4.36,t)
 const dx=o.tx-px,dy=o.ty-py,dist=hypot(dx,dy),seek=ease(18,94,dist)
 const x=px-14+sin(t*1.6)*7+leave*(dx*seek+46*(1-seek))
 const y=py-16-36*open+sin(t*2.67)*4+leave*((dy+38)*seek-108*(1-seek))-24*sin(leave*Math.PI)
 g.save();g.globalCompositeOperation='lighter'
 for(let i=0;i<31;i++){
  let [a,b,c,d]=sparks[i],u=sat((t-.43*b)/1.48),r=(1-u)**2*149+12+44*c+(1-out)*100
  let ang=a*TAU+u*2.6+.43*t,dx=r*cos(ang),dy=.75*r*sin(ang)
  star(x+dx,y+dy,5+9*d,out*ease(0,.46,t)*(.55+.44*sin(4.7*t+i)))
 }
 glow(px,py,71,.42*open*out,'#ff8ee3')
 g.restore()
 blossom(x,y,48+2*sin(2.61*t),.54*(open-1)+t*.095,open,ease(0,.88,t)*out)
 flurry(x,y,16,(t-3.61)/1.98,215,110,.82)
}
function drawHand(o,t){
 const [px,py]=touch.anchor(602,338),w=ease(0,.86,t),a=ease(0,.37,t)*ease(4.16,3.05,t)
 const guide=ease(10,86,hypot(o.tx-px,o.ty-py))
 let dx=(o.tx-px)*guide+(1-guide)*-106,dy=(o.ty-py)*guide+(1-guide)*-45
 const spot=(u,k)=>[px+dx*u+18*sin(Math.PI*u)*sin(3*t+u*5+k*.65),py+dy*u+(46*sin(3.14*u+1.6*t+k*.51)+8)*sin(Math.PI*u)]
 g.save();g.globalCompositeOperation='lighter'
 for(let k=0;k<3;k++){
  g.globalAlpha=a*(.98-.24*k);g.lineWidth=1.42-.3*k;g.strokeStyle=['#ffb7e4','#e7b7ff','#8fcffb'][k]
  g.beginPath()
  for(let i=0;i<=38;i++){const v=spot(w*i/38,k);if(i)g.lineTo(...v);else g.moveTo(...v)}
  g.stroke()
 }
 for(let k=0;k<21;k++){
   let u=(.67*t+sparks[k][0])%1,[x,y]=spot(u*w,1)
   star(x+9*sin(k),y+8*cos(k),k%4?5:11,a*sin(Math.PI*u))
 }
 let [x,y]=spot(w,1)
 glow(px,py,55,.49*a,'#ffc8ff');glow(x,y,44,.46*a);glint(x,y,16+2*sin(4*t),a,.26*sin(2*t))
 g.restore()
}
function drawRipple(x,y,t){
 g.save();g.globalCompositeOperation='lighter';g.translate(x,y)
 for(let n=0;n<3;n++){
  let u=(t-.38*n)/2.45;if(u<0||u>1)continue
  let r=22+156*(1-(1-u)**2),f=Math.pow(sin(Math.PI*u),.61)*(1-u*.82)
  let a=n*TAU/3+.32*t
  g.save();g.rotate(-.38);g.scale(1,.82)
  arc(0,0,r,5,'#ac75ee',.13*f)
  arc(0,0,r,1.15,'#e9c8ff',.68*f)
  arc(0,0,r+6,.88,'#a8e5ff',f,a,a+1.25)
  arc(0,0,r-3,1,'#ff99da',f,a+2.7,a+5.15)
  for(let i=0;i<7;i++){
   let q=a+i*TAU/7;glint(cos(q)*r,sin(q)*r,5+n*1.4,f*.87,q)
  }
  g.restore()
 }
 for(let i=0;i<36;i++){
  let [q,b,c,d]=sparks[i],v=(t-b*.91)/1.81
  if(v<0||v>=1)continue
  let r=139*(1-v)**1.7+12,a=TAU*q+v*1.5
  star(r*cos(a),r*sin(a),c*14+4,sin(Math.PI*v)*.86,i%3?0:1)
 }
 glow(0,0,106,.32*ease(0,.42,t)*ease(3.2,1.5,t),'#bca9ff')
 g.restore()
}
function blush(intensity){
 if(intensity<=0)return
 for(const [u,v,size] of [[804,272,15],[867,266,21]]){
  g.save();g.translate(...touch.anchor(u,v));g.rotate(-.18);g.scale(1,.58)
  g.globalCompositeOperation='source-over';glow(0,0,size*1.4,.41*intensity,'#ff6398')
  g.lineWidth=1.15;g.globalAlpha=.39*intensity;g.strokeStyle='#ec567f';g.beginPath()
  for(let i=-1;i<=1;i++){g.moveTo(i*5-1,2.8);g.lineTo(i*5+1.7,-3.2)}
  g.stroke();g.restore()
 }
}
function caress(){
 const {active}=touch.mem,age=touch.age
 const [x,y]=touch.anchor(840,135)
 g.save();g.globalCompositeOperation='lighter'
 for(const name of ['headtap','stroke','cheek','combo','longhold']){
  const o=active[name];if(!o)continue
  let t=age(name),u=t/o.life,f=sin(u*Math.PI)**.85
  let strong=name==='longhold'||name==='combo'
  const [cx,cy]=touch.anchor(842,238)
  if(name==='stroke'||name==='headtap')flurry(x,y,name==='headtap'?6:14,u,249,150,.87)
  if(strong)flurry(cx,cy,18,u,410,193,.88)
  if(name==='longhold')glow(cx,cy,214,f*.18,'#ffb0db')
  for(let i=0;i<(strong?26:13);i++){
   const [a,b,c,d]=sparks[i],q=a*TAU+t*.23,wide=strong||name==='cheek'
   let rx=(wide?117:69)+53*b+23*u
   let X=cx+cos(q)*rx,Y=(wide?cy:y)+(.61+.25*c)*sin(q)*rx-52*u
   star(X,Y,5+13*d,f*(.52+.46*sin(t*6+i)))
  }
  if(name==='combo'){
   for(let j=0;j<3;j++){
    let l=(t-j*.29)/1.74;if(l<0||l>1)continue
    g.save();g.translate(cx+114+26*j+14*sin(5*l),cy-30-j*24-l*108)
    g.rotate(.29);g.lineWidth=1.7;g.strokeStyle='#ffadd9';g.globalAlpha=sin(Math.PI*l)
    g.beginPath();g.moveTo(0,10);g.bezierCurveTo(-27,-6,-7,-17,0,-6);g.bezierCurveTo(7,-17,27,-6,0,10);g.stroke();g.restore()
   }
  }
 }
 g.restore()
}
function meteors(t,duration,amount,field=sparks){
 g.save();g.globalCompositeOperation='lighter'
 for(let i=0;i<amount;i++){
  let [a,b,c,d,z,w]=field[i],u=(t-a*(duration-2))/(1.24+.76*c)
  if(u<0||u>1)continue
  const slope=field===sparks?.52:.40+.20*field[0][5]+.052*w
  const x=100+b*1990-(369+320*d)*u,y=view.y-64+294*z+u*(field===sparks?192+181*d:(369+320*d)*Math.tan(slope))
  const fade=sin(Math.PI*u)*(.52+.44*c)*ease(115,260,hypot(x-839,y-255))*(1-.73*(touch.mem.calm||0)),length=(108+c*170)*fade
  g.save();g.translate(x,y);g.rotate(-slope)
  let grd=g.createLinearGradient(0,0,length,0)
  grd.addColorStop(0,'#fff4ff');grd.addColorStop(.28,i%2?'#f798ea99':'#89cdfb99');grd.addColorStop(1,'#9d78ff00')
  g.fillStyle=grd;g.globalAlpha=fade
  g.beginPath();g.moveTo(0,2);g.lineTo(length,0);g.lineTo(0,-1.7);g.fill()
  star(0,0,15+13*c,fade);glow(0,0,27,fade*.43)
  g.restore()
 }
 g.restore()
}
function constellation(){
 const {mem:m,data:d,age}=touch,bits=d.puzzle,all=bits===31,elapsed=age('finish')
 const t=m.time
 g.save();g.globalCompositeOperation='lighter'
 for(let i=0;i<5;i++){
  const [x,y]=m.game[i],s=m.orbits[i],hit=bits>>i&1,h=hit?0:s.hover
  // Independent slow scintillation with an occasional brighter diffraction spike.
  const q=t*s.speed,breath=.5+.31*sin(2.9*q+s.phase)+.19*sin(q*4.18+s.delay)
  const flare=(.5+.5*cos(q*1.73+s.delay+.42*sin(q*1.13+s.phase)))**12
  const r=s.size*(.91+.13*breath+.13*flare+.26*h)*(finish.softstars?.81+.19*h:1)*(1-.33*(m.calm||0)*(1-h))
  const u=(t-m.pops[i])/1.32
  if(!hit&&finish.starglass){
   astral.shard(x,y,r,s.tint,h,breath,flare,q+s.delay)
  }else if(!hit){
   glow(x,y,r*(2.23+.65*h),.16+.17*breath+.18*flare+.22*h,s.tint)
   glint(x,y,r,.62+.21*breath+.14*flare+.23*h,.08*sin(q+s.delay))
   star(x,y,r*(.81+.73*flare+.45*h),.61+.27*breath+.25*h)
   if(h>.01){
    for(let k of [-1,1])star(x+k*(r+4),y+2*k*sin(3*t+s.phase),5,h*.92)
   }
  }else{
   const faded=all?ease(.3,2.5,elapsed):0
   glow(x,y,24,.29*(1-faded),'#ffbc86')
   star(x,y,17-9*faded,(.83+.14*breath)*(1-.58*faded))
   if(faded<1)glint(x,y,7,(1-faded)*.83,Math.PI/4)
  }
  if(u<1){
   const v=1-(1-u)**3
   arc(x,y,9+33*v,1,s.tint,.69*(1-u)**2)
   star(x,y,43*(1-u),1-u)
   for(let j=0;j<7;j++){
    const a=j*2.4+s.phase+.23*v,b=v*(19+22*(.5+.5*sin(j*17+s.delay)))
    star(x+b*cos(a),y+b*sin(a)*.78-10*u*u,4+(j%3)*2,(1-u)*.91)
   }
  }
 }
 g.restore()
 if(all){
  const [cx,cy]=m.game[d.flower]||m.game[0]
  const open=ease(.06,1.23,elapsed),k=open*ease(6.77,3.72,elapsed)
  const spin=t*.15+.09*sin(t*.56)
  for(let i=0;i<5;i++){
   const a=spin+TAU*i/5,r=14+21*k
   star(cx+r*cos(a),cy+r*sin(a),4+5*k,open*(.47+.34*k))
  }
  blossom(cx,cy,13+15*k,spin,open,open*(.63+.36*k))
  if(touch.opts.shower&&elapsed<6.89)meteors(elapsed,6.8,m.rain.length,m.rain)
 }
}
function haloColor(v){
 if(!v.rare)return '#aeeaff'
 if(v.color!=='rainbow')return v.color
 const stops=[[255,173,204],[191,186,255],[159,234,255],[255,219,144]]
 const u=v.age*.7,i=Math.floor(u)%4,w=ease(0,1,u%1)
 return '#'+stops[i].map((c,j)=>Math.round(c+(stops[(i+1)%4][j]-c)*w).toString(16).padStart(2,'0')).join('')
}
function companionLights(){
 const {state:b,opt}=companion,t=touch.mem.time
 g.save();g.globalCompositeOperation='lighter'
 for(const p of b.flight){
  const u=(t-p.t-.13)/p.life
  if(u>=0&&u<1){
   for(let j=15;j>=0;j--){
    const a=1-j/16,v=u-.009*j
    if(v<0)continue
    const [x,y]=companion.flightPoint(p,v),f=a*ease(0,.12,v)*ease(1,.89,v)
    star(x,y,j?3+6*a:19,f*(j?.51:1),j?0:1)
    if(!(j%4))star(x+10*sin(t*6+j),y+9*cos(t*4+j),5,f*.74)
   }
  }
  const arrive=shapeOfSpark(u)
  if(arrive){
   glow(...gem,57,.34*arrive,'#ffc8ee');star(...gem,41,arrive*.91)
   arc(...gem,18+37*ease(.92,1.47,u),1,'#ffe2fc',arrive*.58)
  }
 }
 function shapeOfSpark(u){return ease(.78,1,u)*ease(1.48,1,u)}
 if(companion.visible()){
  const v=b.visitor,{x,y,age:a,rare,opacity:f}=v
  const color=haloColor(v)
  const pulse=.5+.5*sin(3.4*a)
  g.save();g.translate(x,y)
  glow(0,0,34+pulse*7,.48*f,color)
  if(rare){
   for(let k=0;k<3;k++){
    const q=TAU*k/3+.67*a
    arc(0,0,21+2*pulse,1.08,color,f*.84,q,q+1.15)
    star(22*cos(q),22*sin(q),7,f*.96)
   }
   glint(0,0,17+2*pulse,f*.94,a*.28)
   glint(0,0,13+pulse,f*.64,Math.PI/2+a*.28)
  }else{
   const len=min(157,hypot(v.to[0]-v.from[0],v.to[1]-v.from[1])*.67)*ease(0,.91,a)
   g.rotate(Math.atan2(v.from[1]-v.to[1],v.from[0]-v.to[0]))
   const grad=g.createLinearGradient(0,0,len+.01,0)
   grad.addColorStop(0,'#fff6ff');grad.addColorStop(.24,'#90ddffbf');grad.addColorStop(1,'#d891ff00')
   g.globalAlpha=f;g.fillStyle=grad
   g.beginPath();g.moveTo(0,-2.8);g.quadraticCurveTo(len*.63,-.4,len,0);g.lineTo(0,2.8);g.fill()
   for(let i=1;i<=9;i++){
    const u=(i*.231+a*1.17)%1
    star(len*u,6*sin(12*u+i),3+i%4,(1-u)*f*.86)
   }
   glint(0,0,13,f,a*.37)
  }
  star(0,0,20+5*pulse,f);g.restore()
 }
 if(b.burst){
  const p=b.burst,u=(t-p.at)/2.35
  const k=ease(0,.92,u),alpha=ease(1,.28,u)
  const tint=p.rare?'#ffc394':'#b6e2ff'
  arc(p.x,p.y,12+59*k,1.4,tint,.55*alpha)
  for(let j=0;j<17;j++){
   const a=j*2.4+1.2*k,r=k*(36+51*sparks[j][2])
   star(p.x+r*cos(a),p.y+r*sin(a)*.78-42*u,6+(j%4)*2,alpha*(.64+.36*cos(j+u*9)))
  }
  if(p.rare)blossom(p.x,p.y,26,1.4*u,ease(0,.37,u),alpha)
  else{
   const x=p.x,y=p.y-38*k
   g.save();g.translate(x,y);g.scale(.79,.79)
   g.beginPath();g.moveTo(0,14);g.bezierCurveTo(-39,-7,-13,-23,0,-8);g.bezierCurveTo(13,-23,39,-7,0,14)
   g.strokeStyle='#ffcfed';g.globalAlpha=alpha;g.lineWidth=2;g.stroke();g.restore()
  }
 }
 g.restore()
 if(opt.ackwave&&t-b.wave<3.19)drawRipple(...gem,t-b.wave)
}
function lettering(text,x,y,size,color='#ffeffb',font='Microsoft YaHei'){
 g.fillStyle=color;g.font='normal '+size+'px "'+font+'","Microsoft YaHei",sans-serif'
 g.textAlign='center';g.textBaseline='middle';g.fillText(text,x,y)
}
function journal(alpha,t){
 const {mem:m,opts:o,data:d,levelNames,thresholds}=touch
 const rank=touch.level(),end=thresholds[rank+1]||90
 const prog=rank===4?1:(d.score-thresholds[rank])/(end-thresholds[rank])
 const center=journalAt()
 g.save();g.translate(center.x,center.y+(finish.tiedjournal?0:9*(1-alpha)))
 const r=116
 if(finish.tiedjournal){
  astral.orbit(121,alpha,0,'journal')
  if(finish.astraljournal)astral.sprig(alpha,touch.age('advance')<3.2)
 }else if(finish.astraljournal)astral.medallion(119,alpha,'journal',t)
 else glow(0,0,165,.77*alpha,'#3e196d')
 if(!finish.astraljournal&&!finish.tiedjournal){g.globalAlpha=.94*alpha;g.fillStyle='#160e34';g.beginPath();g.arc(0,0,r-1,0,TAU);g.fill()}
 const grad=g.createLinearGradient(-65,-80,73,93);grad.addColorStop(0,'#b9c9ff');grad.addColorStop(.54,'#ffe6f8');grad.addColorStop(1,'#e8a7ff')
 if(!finish.astraljournal&&!finish.tiedjournal)for(let k=0;k<5;k++){
  const q=k*TAU/5+t*TAU/12.8
  arc(0,0,120,.92,grad,.69*alpha,q+.048,q+TAU/5-.048)
  glint(120*cos(q),120*sin(q),6,alpha,q)
 }
 if(!finish.tiedjournal)arc(0,0,108,.86,grad,.46*alpha)
 if(finish.astraljournal){
  const ang=-Math.PI/2+TAU*prog
  if(o.affection)star(110*cos(ang),110*sin(ang),14,alpha)
  if(!finish.tiedjournal)astral.band(g,0,-36,159,39,alpha*.7,'thin')
 }
 if(o.affection)arc(0,0,110,finish.tiedjournal?1:2.2,grad,.83*alpha,-Math.PI/2,-Math.PI/2+TAU*prog)
 g.globalAlpha=alpha;g.shadowBlur=finish.tiedjournal?3:6;g.shadowColor=finish.tiedjournal?'#211133':'#c580de'
 if(m.canReset>m.time){
  lettering('再点中心重置',0,-20,20)
  lettering('清除好感与相伴记录',0,12,15)
  lettering('等候或点外圈取消',0,40,14,'#ddc2ef')
 }else if(m.active.journal?.cleared)lettering('已重新开始',0,0,22)
 else{
  lettering(finish.tiedjournal?'回  忆':'✧  回 忆  ✧',0,-72,14,'#e4ceff')
  lettering(o.affection?levelNames[rank]:'星海回响',0,-36,29,'#fff2fa','SimSun')
  let rows=[]
  if(o.affection)rows.push('好感  '+d.score+'  /  '+end)
  if(o.together)rows.push('相伴  '+d.dates.length+' 天  '+(d.seconds<3600?Math.floor(d.seconds/60)+' 分钟':(d.seconds/3600).toFixed(1)+' 小时'))
  if(o.constellation)rows.push('今日寻星  '+d.puzzle.toString(2).replace(/0/g,'').length+' / 5')
  if(companion.opt.eventcount&&(d.wishCount||d.rareCount))rows.push('许愿 '+(d.wishCount||0)+'  ·  稀有星 '+(d.rareCount||0))
  if(!rows.length)rows.push(m.day.replace(/-/g,' · '))
  const compact=rows.length>3
  rows.forEach((row,i)=>lettering(row,0,(compact?28:32)+(i-(rows.length-1)*.5)*(compact?22:27),compact?15:16,i===0?'#ffdeeb':'#dcd6fa'))
  if(o.clearable)lettering('按住重置',0,85,12,'#dabbe1')
  else star(0,86,10,alpha)
 }
 g.restore()
}
function occasion(o,t,kind){
 const {mem:m}=touch
 const a=ease(0,.83,t)*ease(o.life,o.life-1.22,t)
 if(!a)return
 const w=kind==='festival'?o.words:'好感提升　·　'+touch.levelNames[o.rank]
 const x=940,y=view.y< -120?view.y+97:50
 if(kind==='festival'){
  meteors(t,6.65,24)
  if(o.id!=='weekly')flurry(x,y+20,36,t/o.life,1107,645)
 }
 g.save();g.translate(x,y+8*(1-a));g.scale(1,.37)
 glow(0,0,216,a*.78,'#251041');g.scale(1,1/.37)
 g.globalAlpha=a;g.shadowBlur=11;g.shadowColor='#fb9dff'
 lettering(w,0,0,25,'#fff1fd','SimSun')
 for(const k of [-1,1]){
  glint(k*153,0,10,a);star(k*125,0,7,a)
  arc(0,0,120,.9,'#ebc5ff',a*.51,(k===1?0:Math.PI)-.06,(k===1?0:Math.PI)+.06)
 }
 g.restore()
}
// Feather the effects canvas in head space. This includes particles from
// caress, celebration and trailing flowers, not just the initial click.
const clearFeatures=(()=>{
 const mask=document.createElement('canvas')
 mask.width=188;mask.height=158
 const c=mask.getContext('2d')
 for(const [x,y,rx,ry] of [[800,252,49,39],[868,243,54,41],[835,309,50,31]]){
  c.save();c.translate(x-740,y-193);c.scale(rx,ry)
  const fade=c.createRadialGradient(0,0,0,0,0,1)
  fade.addColorStop(0,'#000');fade.addColorStop(.63,'#000')
  fade.addColorStop(.81,'#0008');fade.addColorStop(1,'#0000')
  c.fillStyle=fade;c.fillRect(-1,-1,2,2);c.restore()
 }
 return ()=>{
  const P=touch.mem.P
  if(!P)return
  g.save();g.globalAlpha=1;g.globalCompositeOperation='destination-out'
  g.translate(...touch.anchor(835,247));g.transform(P.c,P.s,-P.s,P.c,0,0)
  if(P.nod)g.rotate(Math.atan2(P.nod[3],P.nod[2]+1))
  g.drawImage(mask,-95,-54);g.restore()
 }
})()
// Erase only transient effects under text, after ALL showers and flights.
// The scene itself is on a separate canvas and never sampled or moved.
function shadeEffects(at,rx,ry,alpha){
 if(!finish.cleartype||alpha<.002)return
 g.save();g.globalCompositeOperation='destination-out';g.globalAlpha=alpha
 g.translate(at.x,at.y);g.scale(rx,ry)
 const d=g.createRadialGradient(0,0,0,0,0,1)
 d.addColorStop(0,'#000');d.addColorStop(.78,'#000');d.addColorStop(1,'#0000')
 g.fillStyle=d;g.fillRect(-1,-1,2,2);g.restore()
}
function drawTouch(t,clock){
 const {mem:m,age,opts:o}=touch,A=m.active
 g.save()
 if(o.constellation)constellation()
 companionLights()
 if(A.ripple)drawRipple(gem[0],gem[1],age('ripple'))
 if(A.holdhand)drawHand(A.holdhand,age('holdhand'))
 if(A.giveflower)drawGift(A.giveflower,age('giveflower'))
 if(!face.opt.facefocus&&m.shy>0)blush(m.shy)
 if(A.headtap||A.stroke||A.cheek||A.combo||A.longhold)caress()
 if(o.affection&&touch.level()>0){
   let rank=touch.level()
   if(A.ripple&&rank>=3)meteors(age('ripple'),3.2,rank===4?16:7)
   if(A.giveflower&&rank>=2)flurry(...touch.anchor(512,364),14,age('giveflower')/5.6,280,230)
   if(A.headtap||A.stroke||A.holdhand){
    const side=A.holdhand?'holdhand':A.stroke?'stroke':'headtap',u=age(side)/A[side].life
    const [x,y]=side==='holdhand'?touch.anchor(600,338):touch.anchor(840,138)
    for(let i=0;i<rank*3;i++){
     let a=TAU*i/(rank*3)+2*u
     glint(x+cos(a)*104,y+sin(a)*54-u*76,6,Math.pow(sin(Math.PI*u),2)*.84,a)
    }
   }
 }
 if(A.festival)occasion(A.festival,age('festival'),'festival')
 else if(A.advance)occasion(A.advance,age('advance'),'advance')
 if(face.opt.facefocus){
   clearFeatures()
   if(m.shy>0)blush(m.shy)
 }
 const panel=timer.alarm()?0:m.panel
 const dialAlpha=clock*(1-ease(0,.46,panel))
 const bookAlpha=ease(.50,1,panel)
 const activeMini=timer.focus.opt.compacttimer&&timer.display(Date.now())&&!timer.alarm()
 const r=timer.focus.s.panel?174:123
 shadeEffects(clockAt,r,r,dialAlpha)
 if(activeMini&&clock<1)shadeEffects(clockAt,131,42,1-clock)
 if(panel>0)shadeEffects(journalAt(),149,149,bookAlpha)
 timer.focus.compact(clock)
 if(panel>0&&finish.tiedjournal)astral.bridge(clockAt,105+16*ease(0,1,panel),clock*(1-bookAlpha)-dialAlpha)
 const level=activeMini&&!visibleClock&&!cfg.always?ease(.4,1,dialAlpha):dialAlpha
 if(level>.001)dial(level,t)
 if(bookAlpha>.001)journal(bookAlpha,t)
 g.restore()
}
