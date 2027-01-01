'use strict';
const stage=document.querySelector('main'),canvas=document.querySelector('#a'),song=document.querySelector('#song'),speech=document.querySelector('#speech');
const cfg={motion:1,rate:1,music:true,volume:.26,voice:true,voicelevel:.78,petals:true,always:false,framing:'portrait'};
let view={x:0,y:0,w:1920,h:816}
const selfTest=false;
let stopped=false,visibleClock=false,openAmount=0,clickFx=null;
let animTime=0,then=0,ready=false,duck=1,srcPaused=false;
const gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:selfTest,depth:false,stencil:false,powerPreference:'low-power'});
const gemPoints=[[696,398],[930,600],[875,44],[592,344],[1155,343],[817,305]].map(a=>bind(...a,'body'))
const touch=createTouch()
const face=buildFace()
const timer=createCountdown()
const companion=createCompanion()
let program,U={},mats={},parts=[],diamond,sky,gem=[0,0],crystalBone=bind(478,268,'body')
function load(name){
 return new Promise((ok,fail)=>{let im=new Image();im.onload=()=>ok(im);im.onerror=()=>fail(Error(name));im.src=layers[name]})
}
function compile(src,type){
 const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s)
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s
}
function setup(){
 const v=compile(`attribute vec2 vertex,uv;varying vec2 coord;uniform vec4 crop;
 void main(){coord=uv;vec2 p=(vertex-crop.xy)/crop.zw;gl_Position=vec4(2.*p.x-1.,1.-2.*p.y,0.,1.);}`,gl.VERTEX_SHADER)
 const f=compile(`precision highp float;varying vec2 coord;
 uniform sampler2D art,eyes,features;uniform float lid,lum,facial;uniform vec2 fabric;
 uniform vec3 tint,shine;
 uniform vec4 textile;
 uniform vec2 jewel;
 uniform vec4 clearEdge;
 vec4 frame(float n,vec2 p){return texture2D(eyes,(vec2(mod(n,4.),floor(n/4.))+p)/vec2(4.,3.));}
 void main(){
 vec4 col=texture2D(art,coord);
 // The source sky has a faint copy of the far lock and sash under the
 // original silhouette. Cover only that strip with a fixed star field.
 // Use a translation, so neither the stars nor the lens glint stretch.
 if(clearEdge.x>0. && coord.x>.76){
  float low=smoothstep(.51,.65,coord.y);
  float mask=smoothstep(.81-.05*low,.884-.062*low,coord.x)*smoothstep(.096,.18,coord.y);
  float flare=smoothstep(.864,.949,coord.x)*smoothstep(.618,.773,coord.y);
  float rail=clearEdge.y*smoothstep(.918,.96,coord.x)*smoothstep(.263,.327,coord.y);
  vec4 field=texture2D(art,coord-vec2(.191,.0));
  col=mix(col,field,mask*clearEdge.x*(1.-max(flare,rail)));
 }
 // The bottom backing was painted with a stationary dress outline.
 // Blend to nearby empty sky with a fixed translation, never displacement.
 if(clearEdge.z>0. && coord.y>.79 && coord.x<.53){
  float left=smoothstep(.154,.223,coord.x)*(1.-smoothstep(.434,.53,coord.x));
  float low=smoothstep(.79,.895,coord.y);
  vec4 stars=texture2D(art,coord+vec2(.273,-.009));
  stars.rgb+=vec3(.012,.012,.035);
  col=mix(col,stars,low*left);
 }
 if(clearEdge.w>0. && coord.x<.37){
  float title=(1.-smoothstep(.23,.37,coord.x))*smoothstep(.22,.32,coord.y)*(1.-smoothstep(.7,.86,coord.y));
  float bright=smoothstep(.14,.87,dot(col.rgb,vec3(.25,.56,.19)));
  col.rgb*=1.-clearEdge.w*title*(.035+.135*bright);
 }
 if(lid>0.0){
 vec2 p=(coord*vec2(1616.,1200.)-vec2(460.,431.))/vec2(152.,60.);
 if(min(p.x,p.y)>.008&&max(p.x,p.y)<.992){
 float n=floor(lid);vec4 z=mix(frame(n,p),frame(min(n+1.,11.),p),fract(lid));
 float fade=smoothstep(.012,.1,min(min(p.x,p.y),min(1.-p.x,1.-p.y)));
 col=mix(col,z,fade);
 }}
 if(facial>.5){
  vec2 p=(coord*vec2(1616.,1200.)-vec2(432.,376.))/vec2(200.,170.);
  if(min(p.x,p.y)>0.&&max(p.x,p.y)<1.){
   vec2 d=vec2(1.22/600.,1.22/510.);
   vec4 z=texture2D(features,p)*.32;
   z+=.17*(texture2D(features,p+d)+texture2D(features,p-d)+texture2D(features,p+vec2(d.x,-d.y))+texture2D(features,p+vec2(-d.x,d.y)));
   col=z+(1.-z.a)*col;
  }
 }
 float gain=lum;
 if(fabric.x>0.){
  float q=dot(coord,vec2(.73,.89));
  float phase=fabric.y-q*4.2;
  float light=sin(phase)+.35*sin(phase*2.+1.2);
  gain+=fabric.x*light*smoothstep(.37,.9,q);
 }
 if(shine.z>0.){
  vec2 uv=coord*vec2(800.,368.)+vec2(1024.,168.);
  vec2 offset=(uv-shine.xy)*vec2(.007,.025);
  col.rgb+=col.a*shine.z*vec3(.23,.16,.19)*max(0.,1.-dot(offset,offset));
 }
 // Evaluate light in material space. The sampled artwork, including its
 // alpha silhouette, stays on the same UVs for every lighting pass.
 if(textile.z>0. && col.a>.005){
  vec2 p=coord*vec2(1616.,1200.)+vec2(304.,-216.);
  if(textile.z<1.5 && textile.w>0.){
   vec2 q=(p-jewel)/vec2(172.,145.);
   float reflection=pow(max(0.,1.-dot(q,q)),2.)*textile.w;
   col.rgb+=reflection*(col.a-col.rgb*.78)*vec3(.29,.21,.46);
  }
  if(textile.x>0.){
   float a=textile.y;
   float area=1.;
   vec2 texel;
   float d;
   if(textile.z<1.5){
    area=max(smoothstep(1030.,1230.,p.x)*(1.-smoothstep(365.,645.,p.y)),
       max(1.-smoothstep(106.,191.,p.y),smoothstep(553.,803.,p.y)));
    texel=vec2(.00086,.0011);
    d=(p.x-.31*p.y)*.0088;
   }else if(textile.z<2.5){
    texel=vec2(.0016,.0035);
    d=coord.x*6.55-.44*coord.y+1.25;
    area=smoothstep(.04,.25,coord.x);
   }else{
    texel=vec2(.0021,.0032);
    d=coord.x*4.9+coord.y*1.52+2.7;
    area=smoothstep(.05,.43,coord.y);
   }
   if(area>.001){
    float edge=max(0.,col.a-texture2D(art,coord-texel).a);
    float luma=dot(col.rgb,vec3(.25,.57,.18));
    float glimmer=.5+.5*cos(d-a*2.+.35*sin(a));
    float band=glimmer*glimmer;band*=band;band*=band;
    vec3 light=mix(vec3(.60,.84,1.),vec3(1.,.57,.83),.5+.5*sin(d-a));
    float satin=area*textile.x;
    col.rgb+=satin*(light*(edge*(.14+.26*glimmer)*smoothstep(.04,.52,luma)+band*.108*luma)
       +(.014+.023*glimmer)*(col.rgb-.36*col.a));
   }
  }
 }
 gl_FragColor=vec4(col.rgb*gain*tint,col.a);
 }`,gl.FRAGMENT_SHADER)
 program=gl.createProgram();gl.attachShader(program,v);gl.attachShader(program,f);gl.bindAttribLocation(program,0,'vertex');gl.bindAttribLocation(program,1,'uv');gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1)
 for(let n of ['art','eyes','lid','lum','crop','fabric','tint','shine','features','facial','textile','jewel','clearEdge'])U[n]=gl.getUniformLocation(program,n)
 gl.uniform1i(U.features,2)
 gl.uniform1i(U.art,0);gl.uniform1i(U.eyes,1)
 gl.enable(gl.BLEND);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 gl.clearColor(0,0,0,1)
}
function texture(img){
 const t=gl.createTexture()
 gl.bindTexture(gl.TEXTURE_2D,t)
 for(let key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE)
 for(let key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);return t
}
function buf(data,elem=false){
 let b=gl.createBuffer(),mode=elem?gl.ELEMENT_ARRAY_BUFFER:gl.ARRAY_BUFFER;gl.bindBuffer(mode,b);gl.bufferData(mode,data,gl.STATIC_DRAW);return b
}
function mount(p,img){
 p.coords=buf(p.uv);p.idx=buf(p.faces,true);p.vertices=buf(p.pos);
 let c=document.createElement('canvas');c.width=p.w;c.height=p.h;
 let h=c.getContext('2d');h.drawImage(img,0,0,p.w,p.h);let pixels=h.getImageData(0,0,p.w,p.h).data;
 p.mask=new Uint8Array(p.w*p.h);for(let j=0;j<p.mask.length;j++)p.mask[j]=pixels[4*j+3];
 return p
}
function drawPart(p,eye=0,glow=1,add=false,phase=0){
 const m=touch.mem
 gl.uniform1f(U.facial,p.id==='figure'&&hasFace?1:0)
 gl.uniform4f(U.clearEdge,p!==sky?0:finish.cleanplate?1:view.fit?ease(1,.952,view.fit.scale):0,
  face.opt.showrail?1:0,p===sky&&finish.cleanplate?1:0,p===sky&&finish.nightbalance?1:0)
 if(p===sky&&touch.opts.cycle){
  const h=m.hour,day=ease(5,9,h)*ease(20,16,h),night=1-ease(4.5,7.5,h)*ease(22,18,h)
  const warm=1-day-night
  gl.uniform3f(U.tint,1+.034*day+.053*warm-.067*night,1+.028*day-.031*night,1+.02*day-.024*warm)
 }else gl.uniform3f(U.tint,1,1,1)
 if(p.id==='tress'&&m.hair){
  const v=m.time-m.hair.at
  gl.uniform3f(U.shine,m.hair.x+v*90,m.hair.y-v*18,ease(0,.15,v)*ease(.94,.18,v))
 }else gl.uniform3f(U.shine,0,0,0)
 const mat=p===sky||p===diamond?0:p.id==='figure'?1:p.id==='tress'?2:3
 const a=m.P.a
 gl.uniform4f(U.textile,finish.satinlight?1:0,a,mat,finish.crystalcast?.77+.18*sin(5*a-.5)+.05*cos(3*a):0)
 gl.blendFunc(gl.ONE,add?gl.ONE:gl.ONE_MINUS_SRC_ALPHA)
 gl.uniform1f(U.lid,eye);gl.uniform1f(U.lum,glow)
 gl.uniform2f(U.fabric,cfg.motion*(p.id==='hem'?.021:p.id==='flounce'?.017:0),phase)
 gl.bindTexture(gl.TEXTURE_2D,mats[p.id]);gl.bindBuffer(gl.ARRAY_BUFFER,p.vertices);gl.bufferSubData(gl.ARRAY_BUFFER,0,p.pos);
 gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,p.coords);gl.vertexAttribPointer(1,2,gl.FLOAT,false,0,0)
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,p.idx);gl.drawElements(gl.TRIANGLES,p.faces.length,gl.UNSIGNED_SHORT,0)
}
let hasFace=false
function render(t,op,clk){
 // Gesture effects read this pose. They never alter the rig or the camera.
 const P=pose(t,0)
 touch.mem.P=P
 gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT)
 gl.uniform4f(U.crop,view.x,view.y,view.w,view.h)
 let eye=face.eyelid(t)*11
 hasFace=face.paint(eye/11)
 const dx=cfg.motion*(-4+4.66*sin(P.a*3+.57)),dy=cfg.motion*(-5+10*sin(P.a*3-1.12))
 gl.uniform2f(U.jewel,478+(P.c*dx+P.s*dy)/P.scale,268+(P.c*dy-P.s*dx)/P.scale)
 drawPart(sky)
 for(let p of parts){p.update(P);drawPart(p,p.id==='figure'&&!face.opt.layerlids?eye:0,1,false,2*P.a+(p.id==='flounce'?1.45:.71))}
 deform(crystalBone,P,gem,0);
 let phi=P.a;
 gem[0]+=dx*P.scale;gem[1]+=dy*P.scale;
 let angle=-cfg.motion*(.082*sin(phi*3-.3)+.054*sin(phi*2+1)),m=P.scale;
 for(let i=0;i<4;i++){
  let x=diamond.verts[i].x-478,y=diamond.verts[i].y-268;
  diamond.pos[i*2]=gem[0]+m*(cos(angle)*x-sin(angle)*y);diamond.pos[i*2+1]=gem[1]+m*(sin(angle)*x+cos(angle)*y);
 }
 drawPart(diamond,0,1+.1*sin(5*phi-.5),true)
 lights(t,P,gem,op,clk)
 drawTouch(t,op)
}
function resize(){
 const W=Math.max(1,innerWidth),H=Math.max(1,innerHeight),frame=cfg.framing==='cinema'
 const r=frame?min(W/1920,H/816):max(W/1920,H/1200)
 const w=frame?1920:W/r,h=frame?816:H/r
 const margin=max(0,1920-w)
 // The original PV occupies rows 216..1032 of a 1200-high extended stage.
 // Only excess sky is removed on wider displays. At 16:10 both axes fit exactly.
 const left=margin<35?margin*.5:min(margin,max(0,1102-w),400)
 view={x:left,y:frame?0:(1200-h)*.5625-216,w,h}
 if(!frame&&finish.fullheight&&h<1199.999){
  // Map y=-216..984 to the visible height, including the painted bottom
  // of the train. Do not shorten the costume or rescale the background.
  const scale=h/1200
  view.fit={scale,dx:36*(1-scale),dy:view.y+752*scale-536}
 }
 stage.style.width=frame?1920*r+'px':'100%';stage.style.height=frame?816*r+'px':'100%'
 const rr=min(2,r*(window.devicePixelRatio||1));
 canvas.width=fx.width=max(1,Math.round(w*rr));canvas.height=fx.height=max(1,Math.round(h*rr));
 g.setTransform(fx.width/w,0,0,fx.height/h,-view.x*fx.width/w,-view.y*fx.height/h)
 placeClock()
 touch.layout()
}
// Store just the local play order. Restricted web views can use the in-memory queue.
const voiceCount=40,voiceKey='cyrene.starsea.voices.v1';
function voiceOrder(previous){
 const order=Array.from({length:voiceCount},(_,i)=>i+1);
 for(let i=order.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [order[i],order[j]]=[order[j],order[i]]
 }
 if(!previous){
  // A short greeting when the expanded set is first used.
  const j=order.indexOf(4);
  [order[0],order[j]]=[order[j],order[0]]
 }else{
  // Leave a gap between the end of one round and the next.
  const recent=new Set(previous.slice(-6));
  for(let i=0;i<6;i++)if(recent.has(order[i])){
   const j=order.findIndex((id,k)=>k>=6&&!recent.has(id));
   [order[i],order[j]]=[order[j],order[i]]
  }
 }
 return {order,next:0,recent:previous?previous.slice(-6):[]}
}
function loadVoices(){
 try{
  const data=JSON.parse(localStorage.getItem(voiceKey));
  if(data&&Number.isInteger(data.next)&&data.next>=0&&data.next<voiceCount&&
     Array.isArray(data.order)&&data.order.length===voiceCount&&new Set(data.order).size===voiceCount&&
     data.order.every(n=>Number.isInteger(n)&&n>=1&&n<=voiceCount))return data
 }catch{}
 return voiceOrder(null)
}
let voices=loadVoices(),voicePending=false;
function playVoice(preferred=[],onstart=()=>{},fixed=0){
 if(timer.focus.quiet())return
 if(voicePending||!speech.paused||!cfg.voice||cfg.voicelevel<=0||stopped||document.hidden)return
 const next=voices.next
 let index=next
 for(const choice of preferred){
  let i=voices.order.indexOf(choice,next)
  if(i!==-1&&!(next<6&&voices.recent?.includes(choice))){index=i;break}
 }
 const id=fixed||voices.order[index];
 voicePending=true;
 face.s.line=id
 speech.src='line'+id+'.ogg';speech.volume=cfg.voicelevel;
 speech.play().then(()=>{
  if(fixed){onstart();return}
  ;[voices.order[next],voices.order[index]]=[voices.order[index],voices.order[next]]
  if(++voices.next===voiceCount)voices=voiceOrder(voices.order);
  try{localStorage.setItem(voiceKey,JSON.stringify(voices))}catch{}
  onstart()
 }).catch(()=>{}).finally(()=>{voicePending=false})
 return true
}
function audioState(){
 timer.localAudio()
 if(stopped||document.hidden){song.pause();if(!speech.paused){speech.pause();srcPaused=true}return}
 if(cfg.music&&cfg.volume>0&&!timer.replacesMusic()){song.volume=cfg.volume*duck*timer.musicGain();if(song.paused)song.play().catch(()=>{})}else song.pause()
 if(!cfg.voice||cfg.voicelevel<=0){speech.pause();srcPaused=false}
 if(srcPaused){speech.play().catch(()=>{});srcPaused=false}
 speech.volume=cfg.voicelevel
}
function interact(x,y){
 return touch.tap(x,y)
}
touch.listen()
function frame(ms){
 let dt=then?min((ms-then)/1000,.25):0;then=ms;
 if(!stopped&&!document.hidden&&ready){
  timer.step()
  touch.step(dt)
  animTime=(animTime+dt*cfg.rate*companion.pace())%12.8;
  face.advance(dt,animTime,face.s.line,speech.currentTime,cfg.voice&&cfg.voicelevel>0&&!speech.paused&&!speech.ended&&speech.readyState>=2)
  if(clickFx){clickFx.age+=dt;if(clickFx.age>1.7)clickFx=null}
  const target=visibleClock||cfg.always||timer.alarm()?1:0
  openAmount=sat(openAmount+(target?1:-1)*dt*2.55);
  let mult=speech.paused?1:.18
  duck+=(mult-duck)*(1-Math.exp(-dt*(mult===1?2.8:16)))
  song.volume=cfg.volume*duck*timer.musicGain()
  render(animTime,ease(0,1,openAmount),clickFx)
 }
 requestAnimationFrame(frame)
}
window.wallpaperPropertyListener={
 applyUserProperties(p){
  finishApply(p)
  if(p.astraldial||p.airedial)dialKey=''
  for(let key of ['motion','volume','voicelevel','rate'])if(p[key])cfg[key]=+p[key].value*.01
  for(let key of ['music','voice','petals','always','framing'])if(p[key])cfg[key]=p[key].value
  touch.apply(p)
  face.apply(p)
  companion.apply(p)
  timer.apply(p)
  if(p.framing||p.fullheight||p.skyclock)resize();
  if(p.always)visibleClock=false;
  if(ready)audioState()
 },
 setPaused(v){stopped=v;then=0;if(v)touch.release();else {touch.syncDay();timer.restore()}timer.sync();audioState()}
}
window.addEventListener('resize',resize)
document.addEventListener('visibilitychange',()=>{timer.sync();audioState()})
window.addEventListener('pagehide',()=>timer.sync(true))
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false})
canvas.addEventListener('webglcontextrestored',()=>location.reload())
async function init(){
 resize();setup()
 const pics={}
 await Promise.all(['sky','figure','silk','hem','flounce','tress','shard','blink','chiffon'].map(async name=>{
   pics[name]=await load(({sky:'cosmos',figure:'portrait',silk:'train',hem:'gown'})[name]||name)
 }))
 for(let n of Object.keys(pics))mats[n]=texture(pics[n])
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,mats.blink);gl.activeTexture(gl.TEXTURE0)
 face.prepare(pics)
 parts=[mount(mesh('chiffon',320,789,640,215,9),pics.chiffon),
        mount(mesh('silk',384,544,536,360,9),pics.silk),
        mount(mesh('figure',304,-216,1616,1200,22),pics.figure),
        mount(mesh('hem',944,568,400,344,7),pics.hem),
        mount(mesh('flounce',960,480,312,208,6),pics.flounce),
        mount(mesh('tress',1024,168,800,368,10),pics.tress)]
 sky=mount(mesh('sky',0,-216,1920,1200,1920),pics.sky);sky.pos.set([0,-216,1920,-216,0,984,1920,984])
 diamond=mount(mesh('shard',416,208,124,126,128),pics.shard)
 render(0,0,null);ready=true;timer.sync();timer.restore()
 audioState();requestAnimationFrame(frame)
}
init().catch(e=>{console.error(e.stack);document.title='星海回响 · '+e.message})
