import {menuVolume} from '../src/menu-audio.js'
import assert from 'node:assert/strict'
import { readFileSync as read } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { launch } from './base.mjs'
import { root, server } from './site.mjs'
const text = read('classic/src/legacy/sfx-extra.js', 'utf8')
const bank = JSON.parse(text.slice(text.indexOf('{'),text.lastIndexOf('}')+1))
const track = read('classic/assets/audio/bgm-m.mp3')
assert.deepEqual(track, read('build/site/bgm-menu-m.mp3'))
const {b,p} = await launch()
const errors = []
p.on('pageerror',e=>errors.push(e.message))
try {
  await p.evaluateOnNewDocument(() => {
    window.started = []
    window.musicLog = []
    window.Audio = class extends Audio {
      constructor(...args) { super(...args); window.musicLog.push(this) }
    }
    const connect = AudioNode.prototype.connect
    const links = new WeakMap()
    AudioNode.prototype.connect = function(...args) {
      links.set(this,args[0])
      return connect.apply(this,args)
    }
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function(...args){
      const g = links.get(this), bus = links.get(g), comp = links.get(bus)
      if (comp?.threshold?.value === -16) {
        window.started.push([+g.gain.value.toFixed(3),+bus.gain.value.toFixed(5),this.playbackRate.value])
      }
      return start.apply(this,args)
    }
  })
  for (const file of ['release/Stellar-Assault-3D.html','build/Chrome.html','build/site/index.html']) {
    const html = read(file,'utf8')
    for(const key of ['ui_move','ui_holo','ui_metal']) assert.ok(html.includes('"extra-'+key+'":"data:audio/mpeg;base64,'+bank[key]+'"'))
    const web = file.includes('site/')
    if(!web) assert.ok(html.includes('"bgm-menu-m":"data:audio/mpeg;base64,'+track.toString('base64')+'"'))
    await p.goto((web?root:pathToFileURL(file).href)+'#qa')
    await p.evaluate(()=>{qa.store.sound=2;qa.store.music=2;qa.store.cinema=false})
    await p.keyboard.press('ArrowRight')
    await p.waitForFunction(()=>window.started.length>=2 && window.musicLog[0]?.currentTime>0.02, {timeout:5000})
    await p.click('[data-do=skin]')
    await p.click('[data-do=options]')
    const result = await p.evaluate(()=>[qa.track,window.musicLog.length,window.musicLog[0].volume,window.musicLog[0].loop,window.started])
    const move=[[0.15,0.61965,1],[0.10,0.61965,1]], yes=[[0.13,0.61965,1],[0.20,0.61965,1]]
    assert.deepEqual(result,['menu-m',1,menuVolume(2),true,[...move,...yes,...move]])
    await p.evaluate(()=>{qa.store.sound=0;qa.store.music=0;qa.act('back')})
    assert.deepEqual(await p.evaluate(()=>[window.musicLog[0].paused,window.started.length]),[true,6])
    await p.evaluate(()=>{qa.store.sound=2;qa.store.music=2;qa.act('prev')})
    await p.click('[data-do=start]')
    assert.deepEqual(await p.evaluate(()=>[qa.track,window.musicLog[0].paused,window.started.slice(6)]),['m',true,[...move,...yes]])
    console.log('PASS',file,'original menu, move, confirm, mute, first stage restart')
  }
  assert.deepEqual(errors,[])
} finally {server.close(); await b.close()}
