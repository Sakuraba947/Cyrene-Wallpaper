// SPDX-License-Identifier: AGPL-3.0-only
'use strict'
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const assert=require('node:assert/strict')
const {code,assignment}=require('../scripts/build.cjs')
const source=n=>fs.readFileSync(path.join(__dirname,'..','src',n),'utf8')
const cfg=JSON.parse(source('project.json'))
const props=cfg.general.properties
assert.equal(cfg.file,'index.html')
assert.equal(cfg.type,'web')
assert.equal(props.birthday.value,'')
assert.equal(props.specialday.value,'')
assert(source('countdown.js').includes("const reminderURL=''"))
assert.throws(()=>assignment('const layers={};doSomething();','layers'))
const imports=Array.from(source('index.html').matchAll(/<script src="([^"]+)"/g),m=>m[1])
assert.deepEqual(imports.sort(),[...code.filter(f=>f.endsWith('.js')),'atlas.js','diction.js'].sort())
for(const f of code.filter(f=>f.endsWith('.js')))new vm.Script(source(f),{filename:f})

const rig=vm.runInNewContext(source('model.js')+'\n;({bind,deform,pose,finish,finishApply,placeClock,clockAt,journalAt})',
  {cfg:{motion:1},view:{x:0,y:-216,w:1920,h:1200}})
for(const [key,val] of Object.entries(rig.finish)) {
  assert.equal(props[key].value,val,key)
  if(typeof val==='boolean') {
    const old=JSON.stringify(rig.finish)
    rig.finishApply({[key]:{value:!val}})
    assert.equal(rig.finish[key],!val)
    rig.finishApply({[key]:{value:val}})
    assert.equal(old,JSON.stringify(rig.finish))
  }
}
rig.placeClock()
assert.equal(rig.journalAt().x,rig.clockAt.x)
assert.equal(rig.journalAt().y,rig.clockAt.y)
function point(v,t) {
  const out=[]
  rig.deform(v,rig.pose(t),out,0)
  assert(out.every(Number.isFinite))
  return out
}
const pairs=[
  ['figure',798,257,871,244,1e-9],
  ['hem',1100,750,1165,675,0.001],
  ['flounce',1050,597,1130,614,0.001],
  ['tress',1280,410,1612,452,0.005]
]
for(const [part,x,y,u,v,tolerance] of pairs) {
  const a=rig.bind(x,y,part),b=rig.bind(u,v,part)
  const len=Math.hypot(u-x,v-y)
  assert.deepEqual(point(a,0),point(a,12.8))
  for(let frame=0;frame<384;frame++) {
    const [ax,ay]=point(a,frame/30),[bx,by]=point(b,frame/30)
    const drift=Math.abs(Math.hypot(bx-ax,by-ay)/len-1)
    assert(drift<tolerance,part+' frame '+frame+' drift '+drift)
  }
}
console.log('Source, defaults, clock placement and 384 poses passed.')
