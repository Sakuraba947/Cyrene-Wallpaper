'use strict';
const TAU=2*Math.PI,{sin,cos,min,max,hypot}=Math;
const sat=x=>max(0,min(x,1)),ease=(a,b,x)=>{let q=sat((x-a)/(b-a));return q*q*(3-2*q)};
const finishSettings={
 finishpanel:'立绘 · 风与光',
 windhair:[true,'发梢与高处飘带 · 分层随风'],
 windcloth:[true,'裙摆与薄纱 · 延迟回落'],
 windscale:[85,'末端随风幅度',0,100],
 satinlight:[true,'发丝与绸缎 · 珠光'],
 crystalcast:[true,'掌心晶石 · 映光'],
 eyereflection:[true,'双眼 · 星光倒影与瞳孔层次'],
 artpanel:'星海 · 画面细节',
 starglass:[true,'寻星 · 晶芒与微光'],
 petalsdepth:[true,'花瓣 · 远近层次与避让'],
 astraldial:[true,'时钟与倒计时 · 淡银星轨与悬停刻度'],
 astralfocus:[true,'专注与迷你计时 · 琉璃薄光'],
 astraljournal:[true,'回忆星盘 · 花叶星轨'],
 fullheight:[true,'全景构图 · 宽屏保留发梢与裙摆'],
 skyclock:[true,'时钟位置 · 移至晶石上方的星空'],
 harmonypanel:'画面精修 · 立绘与留白',
 cleanplate:[true,'背景 · 清除发丝与裙边残影'],
 softbreath:[true,'待机 · 轻缓呼吸与重心变化'],
 headpoise:[true,'头部 · 轻微转动与回落'],
 wristpoise:[true,'手腕与前臂 · 延迟跟随'],
 breeze:[true,'发尾与薄纱 · 错开风向与回落'],
 softgaze:[true,'眼神 · 柔和注视与回望'],
 nightbalance:[true,'星空与题字 · 降低装饰亮度'],
 softstars:[true,'寻星 · 靠近时提亮'],
 quietwork:[true,'专注期间 · 淡化花瓣与星光'],
 cleartype:[true,'文字周围 · 柔和避让光效'],
 airedial:[true,'时钟 · 简洁日期与悬停入口'],
 lightmenu:[true,'专注 · 分组菜单与轻量计时条'],
 tiedjournal:[true,'回忆 · 与时钟共用圆心和星轨']
}
const finish=Object.fromEntries(Object.entries(finishSettings).filter(([,v])=>Array.isArray(v)).map(([k,v])=>[k,v[0]]))
function finishApply(p){
 for(const k in finish)if(p[k]){
  const v=p[k].value
  finish[k]=k==='windscale'?max(0,min(100,Number.isFinite(+v)?+v:85)):!!v
 }
}
// A fixed centre in stage space. The crystal sways, the text does not.
// Reserve room for the expanded focus menu as well as the 105-unit drag ring.
const clockAt={x:506,y:136}
const journalAt=()=>finish.tiedjournal?clockAt:{x:506,y:136}
function placeClock(){
 if(!finish.skyclock){clockAt.x=506;clockAt.y=136;return}
 const z=view.fit?.scale??1
 const x=478+min(66,(1-z)*482)
 const y=view.y+max(159,min(228,view.h*.19))
 clockAt.x=max(view.x+157,min(x,view.x+view.w-157))
 clockAt.y=max(view.y+157,min(y,view.y+view.h-157))
}
// The reference edges are fixed in material space. Never move the body
// and hem with independent XY displacement fields or pin them to the viewport.
const pivots={
 figure:[924,536],body:[924,536],hem:[1016,627],flounce:[1046,586],
 silk:[891,582],tress:[1046,295],chiffon:[857,851]
};
function bind(x,y,part){
 const hub=pivots[part]||pivots.figure;
 const u=x-hub[0],v=y-hub[1],r=hypot(u,v);
 // Precompute arc phase. Points at the same radius move together.
 const phase=part==='chiffon'?r*.004:part==='silk'?r*.0045:part==='tress'?r*.003:
   part==='hem'?r*.0032:part==='flounce'?r*.005:0;
 const o={x,y,part,u,v,hub,a:cos(phase),b:sin(phase),r}
 // The upper locks are part of the portrait. Blend only across the gaps
 // between their silhouettes. Leave the sockets, crown, face and hands rigid.
 if(part==='figure'&&x>1020&&y<240){
  const base=ease(240,-80,y)*ease(1020,1300,x)
  const first=ease(1560,1200,x+.28*y),last=ease(1370,1730,x+.22*y)
  o.locks=[base*first,base*(1-first)*(1-last),base*last]
 }
 if(part==='figure'&&x>665&&x<757&&y>177&&y<406)
  o.curl=ease(757,685,x)*ease(665,694,x)*ease(177,298,y)*ease(406,280,y)
 if(part==='tress')o.suspend=ease(32,230,r)
 if(part==='silk'||part==='chiffon')o.suspend=ease(28,170,r)
 return o
}
function pose(t,react=0){
 const a=(t%12.8)*TAU/12.8,b=2*a-.34,m=cfg.motion;
 // A fixed base offset preserves the extended train below the viewport.
 const slow=finish.softbreath
 const lean=m*((slow?-.0062:-.0095)*sin(b-.44)+(slow?.0028:.0037)*sin(3*a+1.7)-.003*react);
 const tx=m*((slow?4.2:5.9)*sin(b)+1.65*sin(a+.17)-1.5*react);
 const ty=m*(17.8+(slow?-6.1*cos(b)+1.1*sin(3*a+.6)+.85*cos(a-.71):-8.9*cos(b)+1.75*sin(3*a+.95))+1.05*react);
 // The underskirt and the piped ruffle have separate suspension points.
 // Each wave is angular. Position along the radius is not animated.
 const motion=(angle,amp,phase)=>[m*angle,m*amp*sin(phase),m*amp*cos(phase)];
 const rig={a,b,tx,ty,c:cos(lean),s:sin(lean),
  hem:motion(.022*sin(b-1.04)+.006*sin(3*a+.85),.009,3*a-.55),
  flounce:motion(.013*sin(b-.45)+.005*sin(4*a-1),.009,3*a+.45),
  chiffon:motion(.014*sin(b-1.58)+.004*sin(3*a-.37),.014,3*a-.13),
  silk:motion(.016*sin(b-1.47)+.006*sin(3*a-.8),.016,3*a+.76),
  tress:motion(.008*sin(b-1.08)+.003*sin(3*a+1.5),.011,3*a+.80)
 }
 // No scale axes. Each socket, lid, lip and jaw shares one rotation.
 const joint=(x,y,angle,dx,dy)=>[x,y,cos(angle)-1,sin(angle),m*dx,m*dy]
 if(finish.headpoise)rig.nod=joint(851,348,m*(.009*sin(b-.97)+.004*sin(a+.95)),
  .85*sin(a-.6),-1.65*cos(b-.9)+.7*sin(3*a-.25))
 if(finish.wristpoise)rig.reach=joint(713,435,m*(.012*sin(b-1.72)+.0035*sin(3*a-.72)),
  1.1*sin(b-1.16),1.45*cos(b-.63))
 // Air passes through the longer
 // locks in sequence. Each joint rotates without varying the rest length.
 const wind=m*finish.windscale*.01
 if(finish.windhair){
  const pivot=(x,y,angle)=>[x,y,cos(wind*angle)-1,sin(wind*angle)]
  rig.locks=[
   pivot(1140,78,.018*sin(b-1.62)+.007*sin(3*a+.2)+.002*sin(5*a-.7)),
   pivot(1322,131,.015*sin(b-2.15)+.008*sin(3*a-.68)),
   pivot(1655,138,.018*sin(b-2.64)+.007*sin(3*a-1.58)+.002*sin(5*a-2.1))]
  rig.curl=wind*(.0048*sin(b+.12)+.0017*sin(3*a+1.3))
  rig.tress=motion(.009*sin(b-1.18)+.0033*sin(3*a+.97),.0072,3*a+.58)
  rig.hairMix=finish.windscale*.01
  if(finish.breeze){
   rig.tress=motion(.010*sin(b-2.43)+.0028*sin(a-.66),.0081,3*a+.04)
   rig.locks[1]=pivot(1322,131,.018*sin(b-2.38)+.005*sin(3*a-1.15))
   rig.locks[2]=pivot(1610,176,.021*sin(b-2.92)+.006*sin(3*a-2.07)+.002*sin(a-.31))
  }
 }
 if(finish.windcloth){
  rig.clothMix=finish.windscale*.01
  // Vary the angular momentum of each fold, not its width. Keep the short
  // scallop closer to the waist and let the translucent train settle last.
  rig.hem=motion(.024*sin(b-1.23)+.006*sin(3*a+.41)+.003*sin(a-.82),.005,3*a-.81)
  rig.flounce=motion(.016*sin(b-.62)+.004*sin(4*a-.55),.005,3*a+.69)
  rig.silk=motion(.018*sin(b-1.73)+.006*sin(3*a-1.1),.009,3*a+.11)
  rig.chiffon=motion(.017*sin(b-2.09)+.008*sin(3*a-1.34),.009,3*a-.43)
  if(finish.breeze){
   rig.hem=motion(.019*sin(b-2.78)+.007*sin(3*a-.4)+.004*sin(a-.2),.004,3*a-1.25)
   rig.flounce=motion(.016*sin(b-.76)+.004*sin(3*a-1.06),.004,3*a+.51)
   rig.silk=motion(.018*sin(b-2.01)+.006*sin(3*a-1.32)+.0025*sin(a),.0085,3*a-.27)
   rig.chiffon=motion(.012*sin(b-2.22)+.004*sin(3*a-1.61),.006,3*a-1.06)
  }
 }
 // Project the complete 16:10 actor with one similarity transform. Its
 // scale and centre come only from the viewport, never from the current
 // pose, a gust of wind or the pointer. Keep the sky in its own camera.
 const fit=typeof view!=='undefined'&&view.fit
 rig.scale=fit?.scale??1
 if(fit){
  rig.tx=tx*fit.scale+fit.dx
  rig.ty=ty*fit.scale+fit.dy
  rig.c*=fit.scale;rig.s*=fit.scale
 }
 return rig
}
function localPose(x,y,P,out){
 const head=P.nod&&x>607&&x<1215&&y<465
 const wrist=P.reach&&x<795&&y>170&&y<515
 let a=x,b=y
 if(head){
  const p=P.nod,w=ease(607,737,x)*ease(1215,957,x)*ease(465,342,y)
  const dx=x-p[0],dy=y-p[1]
  a+=w*(p[2]*dx-p[3]*dy+p[4]);b+=w*(p[3]*dx+p[2]*dy+p[5])
 }
 if(wrist){
  const p=P.reach,w=ease(730,608,x)*ease(515,445,y)*ease(170,252,y)
  const dx=x-p[0],dy=y-p[1]
  a+=w*(p[2]*dx-p[3]*dy+p[4]);b+=w*(p[3]*dx+p[2]*dy+p[5])
 }
 out[0]=a;out[1]=b
}
const localPair=[0,0]
function deform(v,P,out,k){
 let x=v.x,y=v.y;
 const joint=P[v.part];
 if(joint){
  const kMix=v.part==='tress'?P.hairMix:P.clothMix
  const swing=(joint[0]+joint[1]*v.a-joint[2]*v.b)
  const angle=kMix!==undefined?swing*kMix*(v.suspend??1):swing,c=cos(angle),s=sin(angle)
  x=v.hub[0]+v.u*c-v.v*s;
  y=v.hub[1]+v.u*s+v.v*c;
 }else if(v.locks&&P.locks){
  for(let i=0;i<3;i++){
   const w=v.locks[i];if(!w)continue
   const p=P.locks[i],dx=v.x-p[0],dy=v.y-p[1]
   x+=w*(dx*p[2]-dy*p[3]);y+=w*(dy*p[2]+dx*p[3])
  }
 }else if(v.curl&&P.curl){
  const angle=v.curl*P.curl,dx=x-735,dy=y-195
  x=735+dx*cos(angle)-dy*sin(angle);y=195+dx*sin(angle)+dy*cos(angle)
 }
 if((P.nod||P.reach)&&(v.part==='figure'||v.part==='body')&&x<1215&&y<515){
  localPose(x,y,P,localPair);x=localPair[0];y=localPair[1]
 }
 const x0=x-924,y0=y-536;
 out[k]=924+P.tx+P.c*x0-P.s*y0;
 out[k+1]=536+P.ty+P.s*x0+P.c*y0
}

function mesh(id,x,y,w,h,step=12){
 const nx=Math.ceil(w/step),ny=Math.ceil(h/step),verts=[],faces=[],uv=[];
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
  const u=i/nx,v=j/ny,k=j*(nx+1)+i;
  uv.push(u,v);verts.push(bind(x+u*w,y+v*h,id));
  if(i<nx&&j<ny)faces.push(k,k+1,k+1+nx,k+1,k+nx+2,k+nx+1)
 }
 const pos=new Float32Array(verts.length*2);
 return {id,x,y,w,h,nx,ny,verts,uv:new Float32Array(uv),faces:new Uint16Array(faces),pos,
  update(P){
   this.zoom=P.scale
   for(let k=0;k<verts.length;k++)deform(verts[k],P,pos,k*2);
  },
  // Recover rest-space UV from the displayed triangle for alpha-accurate picking.
  pick(px,py){
   if(this.zoom===1&&(px<x-70||py<y-70||px>x+w+70||py>y+h+70))return false;
   const a=pos;
   for(let z=0;z<faces.length;z+=3){
    let i=2*faces[z],j=2*faces[z+1],k=2*faces[z+2];
    let ax=a[i],ay=a[i+1],dx=px-ax,dy=py-ay;
    if(Math.abs(dx)>40||Math.abs(dy)>40)continue;
    let bx=a[j]-ax,by=a[j+1]-ay,cx=a[k]-ax,cy=a[k+1]-ay,D=bx*cy-by*cx;
    if(Math.abs(D)<1e-5)continue;
    let sx=(dx*cy-dy*cx)/D,sy=(dy*bx-dx*by)/D;
    if(sx>=0&&sy>=0&&sx+sy<=1){
     let u=(1-sx-sy)*uv[i]+sx*uv[j]+sy*uv[k],
         v=(1-sx-sy)*uv[i+1]+sx*uv[j+1]+sy*uv[k+1];
     return this.mask[(Math.floor(v*h)*w+Math.floor(u*w))] > 102;
    }
   }
   return false;
  }};
}
function blink(t){
 t=(t*30)%384;
 let l=0;
 for(let [c,d,u,r] of [[31,3.1,5.8,1.6],[129,3,5.4,.85],[318,3.5,6.7,1.2]])
 l=max(l,ease(c-d,c,t)*ease(c+r+u,c+r,t))
 return l;
}
