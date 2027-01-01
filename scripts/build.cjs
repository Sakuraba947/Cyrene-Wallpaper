// SPDX-License-Identifier: AGPL-3.0-only
// Read only the media contract. Never import JavaScript as executable code.
'use strict'
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const root = path.resolve(__dirname, '..')
const code = ['astral.js','bloom.js','companion.js','countdown.js','face.js',
  'focus.js','index.html','light.js','main.js','model.js','project.json','touch.js']
const dimensions = {
  cosmos:[3840,2400], portrait:[3232,2400], train:[1072,720], gown:[800,688],
  flounce:[624,416], tress:[1600,736], chiffon:[1280,430], shard:[248,252], blink:[1216,360]
}
const b64 = /^[A-Za-z0-9+/]+={0,2}$/
function assignment(text, variable) {
  const prefix = 'const ' + variable + '='
  const s = text.trim().replace(/^'use strict';\s*/, '')
  assert(s.startsWith(prefix) && s.endsWith(';'), 'Unexpected data file for ' + variable)
  return JSON.parse(s.slice(prefix.length,-1))
}
function pixels(b) {
  assert(b.length>=30 && b.toString('ascii',0,4)==='RIFF' && b.toString('ascii',8,12)==='WEBP','Expected a WebP file')
  const type = b.toString('ascii',12,16)
  if (type==='VP8X') return [b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1]
  if (type==='VP8 ') return [b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383]
  assert(type==='VP8L' && b[20]===47,'Unsupported WebP')
  const v = b.readUInt32LE(21)
  return [(v&16383)+1,((v>>>14)&16383)+1]
}
function build(folder,check) {
  const src = path.resolve(folder)
  const file = n => path.join(src,n)
  const has = n => fs.existsSync(file(n))
  const read = (n,limit=32*1024*1024) => {
    const st = fs.lstatSync(file(n))
    assert(st.isFile() && st.size>0 && st.size<=limit,'Invalid local file '+n)
    return fs.readFileSync(file(n))
  }
  const out = new Map(code.map(n=>[n,fs.readFileSync(path.join(root,'src',n),'utf8')]))
  const manifest = JSON.parse(out.get('project.json'))
  const props = manifest.general.properties
  assert(out.get('countdown.js').includes("const reminderURL=''"),'Pair only an isolated local build')
  assert(props.birthday.value==='' && props.specialday.value==='', 'Expected blank personal fields')
  const prefix = 'data:image/webp;base64,'
  const packed = has('atlas.js') ? assignment(read('atlas.js',64*1024*1024).toString(),'layers') : null
  const layers = {}
  for (const [key,size] of Object.entries(dimensions)) {
    let bytes
    if (packed) {
      const raw = packed[key]
      assert(typeof raw==='string' && raw.startsWith(prefix) && b64.test(raw.slice(prefix.length)),'Bad layer '+key)
      bytes = Buffer.from(raw.slice(prefix.length),'base64')
    } else bytes=read(key+'.webp')
    assert.deepEqual(pixels(bytes),size,'Wrong layer dimensions for '+key)
    layers[key]=prefix+bytes.toString('base64')
  }
  out.set('atlas.js','const layers='+JSON.stringify(layers)+';\n')
  const preview = read('preview.jpg')
  assert(preview[0]===255 && preview[1]===216,'Expected preview.jpg')
  out.set('preview.jpg',preview)
  function addAudio(n) {
    const data=read(n)
    assert(data.toString('ascii',0,4)==='OggS','Expected an Ogg stream in '+n)
    out.set(n,data)
  }
  const lines=Array.from({length:40},(_,i)=>'line'+(i+1)+'.ogg')
  const voices=lines.every(has) && has('diction.js')
  let tracks=Array(41).fill(null)
  if (voices) {
    tracks=assignment(read('diction.js',2*1024*1024).toString(),'syllableCurves')
    assert(Array.isArray(tracks) && tracks.length===41 && tracks[0]===null,'Expected 40 lip tracks')
    for (const s of tracks.slice(1)) {
      assert(typeof s==='string' && b64.test(s) && s.length%8===0,'Invalid lip track')
    }
    lines.forEach(addAudio)
  }
  out.set('diction.js',"'use strict';\nconst syllableCurves="+JSON.stringify(tracks)+';\n')
  const music=has('TruE.ogg'), vocal=has('TruE-vocal.ogg')
  if (music) addAudio('TruE.ogg')
  else out.set('index.html',out.get('index.html').replace(' src="TruE.ogg"',''))
  if (vocal) addAudio('TruE-vocal.ogg')
  else out.set('countdown.js',out.get('countdown.js').replace(";vocal.src='TruE-vocal.ogg'",''))
  for (const [name,ok] of Object.entries({music,voice:voices,timervoice:vocal,backgroundvoice:vocal})) {
    if (!ok) props[name].value=false
  }
  if (!voices || !music || !vocal) {
    manifest.description='交互式分层壁纸。未提供的背景音乐、提醒音或整套语音默认关闭。'
    out.set('main.js',out.get('main.js').replace('music:true','music:'+music).replace('voice:true','voice:'+voices))
    out.set('countdown.js',out.get('countdown.js').replace('timervoice:true','timervoice:'+vocal))
  }
  out.set('project.json',JSON.stringify(manifest,null,2)+'\n')
  console.log('Layers: 9 | Music: %s | Alarm: %s | Voices: %d', music,vocal,voices?40:0)
  if (check) return
  const dest = path.join(root,'dist')
  assert(!fs.existsSync(dest),'dist already exists. Move your previous build before creating another one.')
  fs.mkdirSync(dest)
  for (const [n,data] of out) fs.writeFileSync(path.join(dest,n),data,{flag:'wx'})
  console.log('Created dist/project.json. Keep the generated directory private.')
}
if (require.main===module) {
  const args=process.argv.slice(2)
  if (args.length<1 || args.length>2 || (args.length===2 && args[1]!=='--check')) {
    console.error('Usage: node scripts/build.cjs <local-media-directory> [--check]')
    process.exitCode=1
  } else {
    try {build(args[0],args[1]==='--check')}
    catch(e) {console.error(e.code && e.path ? e.code+': '+path.basename(e.path) : e.message);process.exitCode=1}
  }
}
module.exports={code,dimensions,assignment,pixels}
