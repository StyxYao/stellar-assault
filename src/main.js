import { expose32 } from './optical32.js'
import { field45, events45, evidence42, chapter25 } from './album25.js'
import { updateAlerts29, strike29 } from './warning29.js'
import { syncContact25 } from './contact25.js'
import {
  keysFor,
  codeFor,
  rebind,
  keyName,
  promptKeys,
  remember,
  replay,
  resetRecorder,
  hasLog,
} from './pilot.js'
import { lockButtons, toggleLock, pilotLocks } from './switch.js'
import { setupHUD, clearHits, feedback } from './hud.js'
import {
  thumbMarkup,
  wheelFeedback,
  clearThumbs,
  chargeDown,
  chargeUp,
  thumbDown,
  thumbMove,
  thumbUp,
  thumbClick,
  thumbMoving,
  landscape,
} from './thumbs.js'
import { menuFeedback, menuVolume, prepareMenu } from './menu-audio.js'
import { drillStage } from './miniboss.js'
import { card } from './rescue22.js'
import { ending } from './story.js'
import { playTape } from './signal28.js'
import { archivePage, logCue, fileEvidence } from './blackbox.js'
import { samples, engine, master, hush, musicGain, connectScore } from './score.js'
import { beginTiming, timingReport } from './timing28.js'
import { assemble } from './encounters.js'
import { synth } from './audio.js'
import { views } from './chase.js'
import { Flight, course, bombNames, bombShort, skins, chapters, sectors, boostNames } from './sim.js'
import { render, impulse, clearTransient, diagnostics, formation33, project, coreProject31, rotateJet } from './world.js'
import { hud, say, hurt } from './hud.js'
import { connect, hosting, guest, transmit, mergeWing } from './link.js'
import { cancelAegisCharge } from './arsenal.js'
import { syncReef, closeReef } from './reef21.js'
import { cinema } from './world.js'
import { encodeProgress,decodeProgress,describeProgress,fileLimit } from './progress.js'
import { printEvidence } from './evidence.js'
import { runtime, reels, beats } from './cinema.js'
import { overture, prepareCue } from './overture.js'
import { roll } from './credits.js'
const publishable =
  /^https?:$/.test(location.protocol) &&
  !guest &&
  !hosting &&
  !/\/[a-f0-9]{32}\/solo$/.test(location.pathname)
async function shareGame() {
  const url = location.origin + location.pathname
  if (navigator.share)
    try {
      await navigator.share({ title: '星海强袭 · Stellar Assault', text: '挑战时空尽头的分形畸体。', url })
      return
    } catch (e) {
      if (e.name === 'AbortError') return
    }
  try {
    await navigator.clipboard.writeText(url)
    const b = ui.querySelector('[data-do=share]')
    if (b) b.textContent = '已复制'
  } catch {
    window.prompt('复制游戏链接', url)
  }
}
function chargeButtons() {
  if (game.orbit) return ''
  return game.team.map((p, i) => {
    if ((guest && !i) || (hosting && i) || (p.type !== 1 && !game.opts.range)) return ''
    const slot = guest ? 0 : i
    const key = slot ? '/' : keyName(store.binds, 'KeyC')
    return '<button id="charge19-' + i + '" class="charge19" data-charge19="' + slot +
      '" aria-label="P' + (i + 1) + ' 蓄力炮，点按自动蓄满，聚能后再按提前释放" title="' +
      key + ' / LT · 点按蓄力，聚能后再按或长按松开发射"></button>'
  }).join('')
}
function pads() {
  if (!navigator.maxTouchPoints) return ''
  const both = game.team.length === 2 && !hosting && !guest
  if (!both && !store.dragOnly)
    return thumbMarkup(
      game.orbit,
      !game.orbit && (game.team[guest ? 1 : 0].type === 1 || game.opts.range),
      game.orbit ? '脉冲' : bombShort[game.team[guest ? 1 : 0].type],
    )
  const build = (i) => {
    const who = i ? ' data-p2="1"' : ''
    const side = both ? (i ? ' dual padRight' : ' dual padLeft') : ''
    const held = (n, label) => '<button' + who + ' data-trim="' + n + '">' + label + '</button>'
    const tap = (action, text) => btn(i ? 'p2' + action : action, text)
    return (
      '<div class="trimTouch' +
      side +
      '">' +
      held(1, game.orbit ? '加速' : '前移') +
      held(-1, game.orbit ? '刹停' : '后撤') +
      (!game.orbit && (game.team[guest ? 1 : i].type === 1 || game.opts.range) ? held(2, '蓄力') : '') +
      '</div><div class="touch' +
      side +
      '">' +
      tap('focus', '折时') +
      tap('dash', '突进') +
      tap('roll', '翻滚') +
      tap('bomb', bombShort[game.team[guest ? 1 : i].type]) +
      '</div>'
    )
  }
  return build(0) + (both ? build(1) : '')
}
import { version } from '../package.json'
import { showOrbit } from './orbit18.js'
let orbitMovie = null
let film = null,
  lastEnding = null,
  guestEnd = false
function credits(info) {
  if (film || !info) return
  music?.pause()
  film = roll(info, store, () => {
    film = null
    if (state !== 'won') mix()
  })
}
function finishInfo(g) {
  return {
    ...(g.opts.mode ? { name: '六重截击', text: '六个目标静默。机组解除战备。' } : ending(g)),
    score: g.score,
    kills: g.kills,
    chain: g.maxChain || 0,
  }
}
const ui = document.querySelector('#ui'),
  saveKey = 'stellar.flight.v2.1'
function read() {
  try {
    return JSON.parse(localStorage.getItem(saveKey) || '{}')
  } catch {
    return {}
  }
}
const store = {
  best: 0,
  record: {},
  open: 0,
  code: 0,
  second: 3,
  quality: matchMedia('(pointer:coarse)').matches ? 1 : 2,
  difficulty: 1,
  music: 1,
  sound: 2,
  faces: true,
  contrast: false,
  large: false,
  binds: {},
  rumble: true,
  medals: {},
  view: 0,
  autoView: true,
  cinema: true,
  shake: true,
  calm: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  ...read(),
}
// Apply the quieter mix once. Keep explicit mute and all later user choices.
if(!store.music36) {
  if(store.music!==0) store.music=1
  store.music36=true
  save()
}
setupHUD(store)
let archiveStage = 0
let pendingFile=null, undoFile=null, fileStatus=''
function replaceProgress(next) {
  // Commit to browser storage before mutating any of the live data.
  localStorage.setItem(saveKey,JSON.stringify({...store,...next}))
  Object.assign(store,next)
  stage=Math.min(stage,store.open)
}
function progressAction(id) {
  if (id==='files' || id==='cancelLoad') {
    pendingFile=null
    fileStatus=''
    return show('files')
  }
  if(id==='exportFile') {
    try {
      const a=document.createElement('a')
      a.href=URL.createObjectURL(new Blob([encodeProgress(store)],{type:'application/json'}))
      a.download='Stellar-Assault-'+new Date().toISOString().slice(0,10)+'.json'
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),30000)
      fileStatus='已生成本地存档，请保管下载的 JSON 文件。'
    }catch{fileStatus='导出失败，原进度保留。'}
  }else if (id==='importFile'){
    const input=document.createElement('input')
    input.type='file'
    input.accept='.json,application/json'
    input.onchange=async()=>{
      const file=input.files[0]
      if(!file)return
      try{
        if(file.size>fileLimit)throw Error('size')
        const parsed=decodeProgress(await file.text())
        if(state!=='files'||game)return
        pendingFile=parsed
        fileStatus=''
      }catch{
        if(state!=='files'||game)return
        pendingFile=null
        fileStatus='文件无效或版本不兼容。本机进度没有改变。'
      }
      show('files')
    }
    return input.click()
  }else if(id==='applyFile' && pendingFile || id==='undoFile' && undoFile) {
    try {
      const before=decodeProgress(encodeProgress(store))
      replaceProgress(id==='applyFile'?pendingFile:undoFile)
      undoFile=id==='applyFile'?before:null
      pendingFile=null
      fileStatus=undoFile?'导入成功。离开本页前可以撤销。':'已恢复导入前的进度。'
    }catch{fileStatus='保存失败，请检查浏览器存储空间。本机进度没有改变。'}
  }
  return show('files')
}
let listening = '',
  hint = '',
  trimTouch = [0, 0],
  chargeTouch = [false, false],
  mouseTrim = 0,
  wheelUntil = 0,
  remoteAt = 0
function save() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(store))
  } catch {}
}
let state = 'menu',
  mode = 0,
  stage = 0,
  game = null,
  t = 0,
  acc = 0,
  prev = 0,
  ctx,
  music,
  track = '',
  team = hosting ? 2 : 1,
  pilot = 0,
  permitted = false
let taps = {},
  keys = {},
  touch = {},
  drag = {},
  remote = {},
  padPrev = []
const $ = (s) => document.querySelector(s),
  btn = (id, text, k = '') => '<button data-do="' + id + '" class="' + k + '">' + text + '</button>',
  option = (id, name, v) => btn(id, '<span>' + name + '</span><b>' + v + '　›</b>', 'option'),
  pair = (a, b = '') => '<div class="actions">' + a + b + '</div>'
const getCode = () => (pilot ? store.second : store.code)
const modeLabels = ['五章战役', '首领连战'],
  diff = ['巡航', '标准', '王牌']
function opts() {
  return {
    mode,
    stage: mode ? 0 : stage,
    codes: team === 2 ? [store.code, store.second] : [store.code],
    cinema: store.cinema,
    calm: store.calm,
    difficulty: store.difficulty,
  }
}
function recordKey() {
  return [mode, team, store.difficulty].join('-')
}
function tone(f, d = 0.07, vol = 0.1, end = f * 0.46, type = 'sine') {
  if (!ctx || !store.sound) return
  const a = ctx.createOscillator(),
    v = ctx.createGain(),
    at = ctx.currentTime
  a.type = type
  a.frequency.setValueAtTime(f, at)
  a.frequency.exponentialRampToValueAtTime(end, at + d)
  v.gain.setValueAtTime(vol * store.sound * 0.35, at)
  v.gain.exponentialRampToValueAtTime(0.0001, at + d)
  a.connect(v)
  v.connect(master(ctx))
  a.start()
  a.stop(at + d)
}
function unlock() {
  if (permitted && ctx?.state === 'running') return
  if (!ctx)
    try {
      ctx = new AudioContext()
    } catch {}
  ctx?.resume()
  prepareMenu(ctx)
  samples(ctx)
  permitted = true
  if (cut) soundtrack()
  mix()
}

// The original chart remains playable when no second movement was supplied.
const firstCue = ['m', 'a', 'b', 'stage4', 'stage5']
function travelScore(g) {
  const extra = 'encore' + (g.stage + 1)
  if (
    !g.opts?.mode &&
    !g.opts?.practice &&
    !g.orbit &&
    g.timer >= [178, 179, 203, 183, 183][g.stage] &&
    ASSETS['bgm-' + extra]
  )
    return extra
  if (g.stage===0 && ASSETS['bgm-dawn44'] && !g.opts?.mode && !g.opts?.practice && !g.orbit) return 'dawn44'
  return firstCue[g.stage]
}
let album25 = null
function playAlbum25(index, witness = !!album25?.witness, field = !!album25?.field) {
  if (album25?.witness || field) hush(ctx)
  syncContact25(null, 'gallery', store, null)
  if (index >= (field ? events45.length : witness ? 5 : 15) || index < 0) {
    album25 = null
    clearTransient()
    return show(field ? 'dispatch' : 'gallery')
  }
  const audio=(k,o)=>synth(ctx,k,o,store.sound)
  album25 = field ? field45(index,store.code,audio) : witness ? evidence42(index, store.code, audio) : chapter25(index, store.code)
  state = 'album'
  document.body.className = 'game'
  ui.innerHTML = '<div class="controls">' +
    btn('albumExit','返回') + btn('albumHold','暂停') + btn('albumNext',index === 14 ? '结束' : '下一段  ›') + '</div>'
  if (witness) {
    ui.innerHTML = '<div class="controls witness42">' +
      btn('albumExit','返回') + btn('albumPrev',index ? '上一段' : '重看') +
      btn('albumHold','暂停') + btn('albumNext',index===4?'结束':'下一段') + '</div>'
  }
  if (field) {
    const name=events45[index].name
    ui.innerHTML='<div class="controls witness42 field45">'+btn('albumExit','返回')+
      (index?btn('albumPrev','上一段'):'')+btn('again45','重看')+btn('albumHold','暂停')+
      btn('albumNext',index===events45.length-1?'结束':'下一段')+'</div>'+
      '<div class="strip45"><span>'+name+'</span><progress aria-label="回放进度" value="0" max="'+album25.duration+'"></progress></div>'
    album25.progress=ui.querySelector('progress')
    ui.querySelector('.field45').classList.toggle('skyline45',!album25.witness)
    if(album25.witness) ui.querySelector('.strip45').classList.add('rail45')
  }
  mix()
  if (!field && !witness && index % 3 === 1) synth(ctx,'boss',album25.g.boss,store.sound)
}
function holdAlbum25(value) {
  if ((album25.witness || album25.field) && value) hush(ctx)
  album25.paused = value
  ui.querySelector('[data-do=albumHold]').textContent = value ? '继续' : '暂停'
  syncContact25(album25.g, value ? 'pause' : 'play', store, ctx)
  mix()
}
function albumFrame25(dt) {
  const a = album25
  if (a.paused || document.hidden) return
  a.elapsed += dt
  if (a.elapsed >= a.duration) return playAlbum25(a.index + 1)
  if(a.progress)a.progress.value=a.elapsed
  const g = a.seek(a.elapsed)
  syncContact25(g, 'play', store, ctx)
  render({ state:'play', game:g, code:store.code, t:a.field ? a.clock+a.elapsed : g.timer+a.elapsed, dt, settings:store, stage:a.stage })
  hud(g,'play',dt,g.timer+a.elapsed)
}
let retryMusic45=false, playId45=0
function blocked45(on) {
  retryMusic45=on
  document.body.classList.toggle('audio-wait',on && !game && !!store.music)
}
function mix() {
  if (orbitMovie || cut || album25?.paused) {
    music?.pause()
    return
  }
  if (film || (state === 'won' && !game?.orbit)) {
    music?.pause()
    return
  }
  const name =
    album25?.field ? firstCue[album25.stage] : album25?.witness ? 'boss5' : album25 ? ['c','boss2','boss3','boss4','boss5'][album25.stage] : !game ? 'menu-m' : state === 'won'
      ? 'menu-singularity'
      : game.boss || game.beyond || game.phase === 'rift' || game.phase === 'exit' || game.phase === 'clear'
        ? ['c', 'boss2', 'boss3', 'boss4', 'boss5'][game.stage]
        : travelScore(game)
  // The menu uses a plain HTML audio element. It can play without a
  // WebAudio context if this browser already allows audible playback.
  if (!permitted && (!store.music || document.hidden)) {
    ++playId45
    music?.pause()
    blocked45(false)
    return
  }
  if (!permitted && (name!=='menu-m'||retryMusic45)) return
  if (track !== name) {
    // The menu and first stage share a composition. Start the stage on beat one.
    if (music && (track === 'menu-m' || name === 'menu-m')) music.pause()
    else if (music) {
      const old = music,
        volume = old.volume
      let n = 0
      const fade = setInterval(() => {
        old.volume = Math.max(0, volume * (1 - ++n / 16))
        if (n >= 16 || !store.music || document.hidden) {
          old.pause()
          clearInterval(fade)
        }
      }, 32)
    }
    track = name
    music = new Audio(ASSETS['bgm-' + name])
    music.loop = true
    connectScore(ctx, music, name)
  }
  music.volume = name === 'menu-m' ? menuVolume(store.music) :
    musicGain(name, store.music) * (state === 'pause' ? 0.1 : 1)
  if (!store.music || document.hidden) {
    ++playId45
    music.pause()
    blocked45(false)
  } else if (music.paused) {
    const id=++playId45
    music.play().then(()=>{if(id===playId45)blocked45(false)}).catch(e=>{
      if(id===playId45 && name==='menu-m') blocked45(e.name==='NotAllowedError')
    })
  } else blocked45(false)
}
const exercises = [
  ['坐标晶格','诱导三连射，斜移穿过网格'],
  ['拓扑炮塔','横竖扇射，留意贯穿光矛'],
  ['莫比乌斯猎手','沿环形弹幕的缺口切入'],
  ['轴心雷阵','绕开延时爆区，保留翻滚'],
  ['晶格 × 炮塔','先压制光矛，再穿过晶格'],
  ['猎手 × 轴心','切出雷区，再迎向缺口'],
  ['递归 × 镜射','沿螺旋内圈绕行，避开镜射']
]
const drillKey = (i) => [i,store.difficulty,store.code].join('-')
const modes = ['VECTOR', 'AEGIS', 'PHANTOM'],
  traits = ['僚机协同 · 区域轰炸', '再生护盾 · 蓄力炮', '相位潜行 · 镜像分身']
const desc = [
  '均衡火力　5 格机体',
  '强化弹幕　4 格机体',
  '高风险强攻　3 格机体',
  '稳固护盾　均衡蓄能',
  '高伤重炮　护盾较薄',
  '快速充能　持续压制',
  '双重分身　稳定输出',
  '单影潜袭　伤害强化',
  '四重镜像　密集火力',
]
let cut = null,
  stopScore = null,
  cutCounter = 0
function soundtrack() {
  stopScore?.()
  stopScore = null
  if (cut && !cut.paused && !document.hidden && ctx)
    stopScore = overture(ctx, cut.i, cut.t, { ...store, rescued: cut.success, arkFilm: !!ASSETS.safe26 && !store.calm && innerWidth >= innerHeight })
}
function rollCut(i, next, all = false, received = null, rescued = true) {
  const preview = next === 'gallery'
  cut = received || {
    i,
    t: 0,
    seq: ++cutCounter,
    next,
    all,
    paused: false,
    codes: preview ? [store.code, store.second] : game.team.map((p) => p.code),
    success: preview ? rescued : !!(i % 2 ? game.task?.done : game.lift),
    finale: i === 9 && !preview ? ending(game).text : null,
  }
  show('movie')
  soundtrack()
}
function doneCut(exit = false) {
  if (!cut || guest) return
  const { i, next, all } = cut
  if (all && !exit && i < 9) return rollCut(i + 1, next, true)
  cut = null
  soundtrack()
  show(next)
  if (next === 'won') credits(lastEnding)
}
function screen(next) {
  if (store.cinema && game && !game.opts.practice && !game.opts.mode && !game.orbit) {
    rollCut(game.stage * 2 + Number(next !== 'play'), next)
  } else {
    show(next)
    if (next === 'won' && !game.orbit) credits(lastEnding)
  }
}
function holdCut(value) {
  if (!cut || guest || value === cut.paused) return
  cut.paused = value
  const b = ui.querySelector('[data-do=hold]')
  if (b) b.textContent = value ? '继续播放' : '暂停'
  soundtrack()
}
function playCut(stamp, dt) {
  if (!cut.paused && !document.hidden) cut.t = Math.min(runtime(cut.i), cut.t + dt)
  if (!guest && cut.t >= runtime(cut.i)) {
    doneCut()
    return
  }
  syncReef(cut, store)
  cinema(cut, store)
  if (hosting) transmit(stamp, { state: 'movie', cut })
  if (!guest) {
    const pad = Array.from(navigator.getGamepads?.() || []).find(Boolean)
    if (pad) {
      const buttons = pad.buttons.map((b) => b.pressed)
      if (buttons[9] && !padPrev[0]?.[9]) holdCut(!cut.paused)
      if (buttons[0] && !padPrev[0]?.[0]) doneCut()
      padPrev[0] = buttons
    }
  }
}

function show(next) {
  if(state==='archive')ui.querySelector('.memory28')?.cancel28?.()
  syncContact25(game, next, store, null)
  closeReef()
  if (next !== 'play' && next !== 'won') hush(ctx)
  if(next!=='files') pendingFile=undoFile=null
  if (next === 'pause' && !guest && game)
    for (const p of game.team) if (p.type === 1 && p.chargeHeld) cancelAegisCharge(p)
  state = next
  document.body.className = game ? 'game' : 'menu'
  if(!game && retryMusic45) blocked45(true)
  clearThumbs()
  ui.innerHTML = ''
  keys = {}
  trimTouch = [0, 0]
  chargeTouch = [false, false]
  mouseTrim = 0
  wheelUntil = 0
  touch = {}
  taps = {}
  drag = {}
  remote = {}
  acc = 0
  if (next === 'movie') {
    document.body.className = 'showing'
    if (ctx && permitted) engine(ctx, null, store.sound)
    ui.classList.remove('letterbox')
    ui.innerHTML = guest
      ? ''
      : '<div class="controls">' +
        (cut.all ? btn('exitMovie', '退出连播') : '') +
        btn('hold', cut.paused ? '继续播放' : '暂停') +
        btn('skip', cut.all ? '下一段  ›' : '跳过  ›') +
        '</div>'
    mix()
    return
  }
  if (guest && next !== 'play') {
    ui.innerHTML =
      '<div class="wait"><strong>STELLAR ASSAULT</strong><p>P2　/　局域网协作</p><p>WASD 移动　·　空格 炸弹　·　Shift 翻滚</p>' +
      btn('soundOn', '启用音频', 'circle') +
      '</div>'
    return
  }
  if (next === 'menu') {
    const n = getCode(),
      f = Math.floor(n / 3),
      variant = skins[f][n % 3]
    ui.innerHTML =
      '<div id="inspect"></div><div class="top"><div class="brand"><i class="mark"></i> 星海强袭</div><div>' +
      (!hosting ? btn('school', '飞行学院', 'school') : '') +
      (publishable ? btn('share', '分享') : '') +
      btn('archive', '黑匣子') +
      btn('guide', '指南') +
      btn('options', '设置') +
      (navigator.maxTouchPoints
        ? btn('landscape', document.fullscreenElement ? '退出全屏' : '横屏', 'wideBtn')
        : document.fullscreenEnabled
          ? btn('full', '⛶', 'circle')
          : '') +
      '</div></div>' +
      '<div class="deck"><h1>STELLAR<br><span>ASSAULT</span></h1><div class="sub">星海强袭　/　无名质量</div><div class="tabs">' +
      modeLabels.map((m, i) => btn('mode' + i, m, mode === i ? 'sel' : '')).join('') +
      btn('team', hosting ? '局域网双人' : team === 2 ? '双人协作' : '单人飞行') +
      '</div>' +
      btn(
        'stage',
        '<span>0' +
          (mode ? 1 : stage + 1) +
          '　' +
          (mode ? '五章 · 隐藏终战' : sectors[stage]) +
          '</span><small>' +
          (mode
            ? 'LV.04　·　空投补给'
            : (store.medals[recordKey() + '-' + stage]?.rank
                ? '评级 ' + store.medals[recordKey() + '-' + stage].rank + '　'
                : '') + (store.open ? '切换航道　›' : '首关出击')) +
          '</small>',
        'route',
      ) +
      btn(
        'difficulty',
        '难度　' +
          diff[store.difficulty] +
          '　›<small>最高分　' +
          String(store.record[recordKey()] || 0).padStart(7, '0') +
          '</small>',
        'route',
      ) +
      btn('start', '<span>开始出击</span><i>›››</i>', 'launch') +
      (!hosting ? btn('orbitInfo', '<span>日冕航线</span>　自由飞行　↗', 'orbitBtn') : '') +
      '</div>' +
      '<div class="ship"><div class="row">' +
      (team === 2 ? btn('pilot', 'P' + (pilot + 1) + '　切换飞行员', 'circle') : '') +
      '<b>' +
      modes[f] +
      '</b></div><p>' +
      traits[f] +
      '</p><div class="arrows">' +
      btn('prev', '‹') +
      btn('skin', variant.label + '　' + ((n % 3) + 1) + '/3', 'variant') +
      btn('next', '›') +
      '</div><p class="muted">' +
      desc[n] +
      '</p></div>' +
      '<div class="bottom"><span>拖动旋转战机　 /　 ← → 切换　　V 变体　　ENTER 出击</span><span>' +
      (store.resume && (!hosting || store.resume.opts.codes.length === 2)
        ? btn('resume', '继续战役　/　0' + (store.resume.stage + 1), 'circle')
        : '') +
      '　STYX　 /　 ' + version.split('alpha.').at(-1).replace('-studio',' STUDIO') + '　·　NAMELESS MASS</span></div>'
  } else if (next === 'play') {
    ui.innerHTML =
      '<div id="aim"></div>' +
      (game.opts.range
        ? '<div class="switchers">' +
          modes
            .map((name, i) =>
              btn('switch' + i, i + 1 + ' ' + name, game.team[0].type === i ? 'active' : ''),
            )
            .join('') +
          btn('ammo', '4 弹种') +
          btn('rank', '5 等级') +
          btn('boostTest', '6 OD') +
          btn('formation', game.rangeTargets ? '7 迎敌' : '7 靶阵', game.rangeTargets ? 'active' : '') +
          '</div>'
        : '') +
      lockButtons(game, store.binds) +
      chargeButtons() +
      btn('view', '视角', 'viewBtn') +
      btn('pause', 'Ⅱ', 'circle') +
      pads()
    ui.querySelector('[data-do=pause]').id = 'pause'
    if (guest) {
      $('#pause').remove()
      ui.querySelector('[data-do=view]').style.right = '3vw'
    }
  } else {
    let h = '',
      tag = 'FLIGHT  /  ' + (game ? '0' + (game.stage + 1) : 'SYSTEM'),
      title = ''
    if (next === 'access') {
      title = '操控与辅助'
      tag = 'ACCESS　/　INPUT'
      h =
        option('keys', '一号机键位', '调整键盘') +
        option('dragOnly', '单人及联机触控', store.dragOnly ? '拖动飞行' : '双摇杆') +
        (navigator.maxTouchPoints
          ? option('landscape', '屏幕方向', document.fullscreenElement ? '退出全屏' : '横屏全屏')
          : '') +
        option('contrast', '高对比提示', store.contrast ? '开启' : '关闭') +
        option('large', '剧情与教学字幕', store.large ? '大号' : '标准') +
        option('rumble', '手柄震动', store.rumble ? '开启' : '关闭') +
        pair(btn('toSettings', '返回设置'))
    } else if (next === 'keys') {
      title = '一号机键位'
      h =
        '<p>' +
        (hint || '点选动作，按字母、数字、空格或左 Shift。重复键自动交换，P 保留暂停。') +
        '</p><div class="binding">' +
        Object.entries(keysFor)
          .map(([k, v]) => option('bind' + k, v, listening === k ? '请按键' : keyName(store.binds, k)))
          .join('') +
        '</div>' +
        pair(btn('access', '返回'), btn('defaults', '恢复默认'))
    } else if (next === 'trace') {
      title = '最后航迹'
      tag = 'FLIGHT RECORDER   /   ' + game.cause
      h =
        '<canvas id="trace" width="720" height="348"></canvas><p>正面投影慢放。蓝色为一号机，金色为二号机，红点为来弹，橙色为敌机或危险区。远处标记较小。</p>' +
        pair(btn('retry', '重试'), btn('returnLost', '返回战报'))
    } else if (next === 'orbitInfo') {
      title = '日冕航线'
      tag = 'CORONA　/　FREE FLIGHT'
      h =
        '<p>自由飞行单人任务。靠近三个圆形信标，在 64 米内停留半秒完成同步，顺序自选。之后飞往蓝色撤离点，或冒险进入金色日冕出口。</p><p>左右转向，上下俯仰，R 加速，F 刹停。拖动屏幕也可以转向。用机头准星瞄准追兵，机炮沿航向直射。空格释放近程脉冲，Shift 侧滚，E 加速突进，Q 折时。</p><p>本模式单独计分。最佳成绩　' +
        (store.orbitBest || 0) +
        ' PT</p>' +
        pair(btn('orbit', '自由出击'), btn('back', '返回机库'))
    } else if (next === 'won' && game.orbit) {
      title = game.orbit.exit + '成功'
      tag = 'CORONA　/　03 OF 03'
      h =
        '<p>三座信标已接入。' +
        (game.orbit.exit === '穿越日冕' ? '你带回了高温区的观测记录。' : '失联的领航员收到了返航坐标。') +
        '</p><p>' +
        game.kills +
        ' 击破　·　' +
        Math.round(game.timer) +
        ' 秒　·　' +
        game.score +
        ' PT</p>' +
        pair(btn('orbit', '再飞一次'), btn('home', '返回机库'))
    } else if (next === 'dispatch') {
      title='现场回放'
      tag='FLIGHT RECORDER   /   LIVE'
      h='<p>用当前战机重返现场。按 R 重看，P 暂停，左右键切换片段。回放不改存档。</p>'+
        events45.map(({name,duration},i)=>option('field45-'+i,name,Math.ceil(duration)+' 秒　›')).join('')+
        pair(btn('gallery','返回影院'))
    } else if (next === 'gallery') {
      title = '航迹影院'
      tag = 'NAMELESS MASS    /    SPOILERS'
      h =
        option('dispatch','现场回放','伴飞 · 炮击 · 回卷　›') +
        option('witnessStart', '目击记录', '五段现场通信　·　48 秒') +
        option('albumStart', '首领档案', '五关连播　·　途中 / 入场 / 变招') +
        option('watchAll', '完整连播', '十段　·　全员获救路线') +
        (ASSETS.rollcall23
          ? btn('sortie23',
              '<img alt="" src="' + ASSETS.cover23 + '"><span><small>ROLL CALL　/　UE 5.9</small>点名</span><b>▶　00:07</b>',
              'orbitCover')
          : '') +
        (ASSETS.reef21
          ? btn('sortie21',
              '<img alt="" src="' + ASSETS.cover21 + '"><span><small>FULGURITE　/　UE 5.9</small>穿越雷晶</span><b>▶　00:06</b>',
              'orbitCover')
          : '') +
        (ASSETS.salvo20
          ? btn('sortie20',
              '<img alt="" src="' + ASSETS.cover20 + '"><span><small>DART　/　UE 5.9</small>分轨齐射</span><b>▶　00:06</b>',
              'orbitCover')
          : '') +
        (ASSETS.flyby18
          ? btn('sortie18',
              '<img alt="" src="' + ASSETS.depart18 + '"><span><small>VECTOR　/　UE 5.9</small>离港</span><b>▶　00:12</b>',
              'orbitCover')
          : '') +
        sectors
          .map((name, i) =>
            pair(
              btn('watch' + i * 2, '0' + (i + 1) + '　' + name + '　／　开场'),
              btn('watch' + (i * 2 + 1), '收尾　／　' + reels[i * 2 + 1][0]),
            ),
          )
          .join('') +
        option('watchLoss', '04　失火', '另一个结局　·　护航失败') +
        pair(btn('school', '返回学院'))
    } else if (next === 'school') {
      title = '飞行学院'
      tag = 'ACADEMY   /   00'
      h =
        '<p>单人模拟器使用当前战机。成绩与战役存档分开，随时可退出。</p>' +
        option('train', '基础试飞', '六项实操　·　无损伤') +
        option('timing28', '蓝光校准', '八轮翻滚　·　时机反馈') +
        option('range', '光痕试飞', '换机换弹　·　等级 / OD / 靶阵') +
        option('drills', '截击演练', '四场单机　·　三场双机') +
        option('practice', '终章演练', '含剧情剧透　·　异空间') +
        option('fused28', '回响突入', '直达融合战　·　含剧透') +
        option('gallery', '航迹影院', '五章过场　·　含剧透') +
        option('film', '片尾曲与制作名单', 'KALEIDOSCOPE　·　含剧透') +
        pair(btn('back', '返回机库'))
    } else if (next==='drills') {
      title='截击演练'
      tag='INTERCEPT   /   '+modes[Math.floor(store.code/3)]
      h='<p>'+diff[store.difficulty]+'难度　·　Lv.5 出击　·　从预警开始计时，折时期间照常计时。<br>按难度和战机变体分别保存最快成绩。</p>'+
        exercises.map(([name,tip],i)=>{
          const best=store.drillPB?.[drillKey(i)]
          return btn('drill'+i,'<span>0'+(i+1)+'　'+name+'<small>'+tip+'</small></span><b>'+(Number.isFinite(best)?best.toFixed(2)+' s':'挑战')+'　›</b>','option exercise')
        }).join('')+pair(btn('school','返回学院'))
    } else if(next==='drilled') {
      const i=game.drill
      title=exercises[i][0]+'　/　通过'
      tag='INTERCEPT   /   0'+(i+1)
      h='<p class="gold">'+game.drillTime.toFixed(2)+' s　·　'+(game.personalBest?'个人新纪录':'最佳 '+store.drillPB[drillKey(i)].toFixed(2)+' s')+'</p><p>机体耐久　'+game.team[0].hp+' / '+game.team[0].max+'　·　击破 '+game.kills+'</p>'+
        pair(btn('drill'+i,'再试一次'),btn('drill'+((i+1)%7),i===6?'回到第一场':'下一场')) + option('drills','返回演练场','更换目标')
    } else if (next === 'trained' && game.lesson?.timing) {
      tag='SIM   /   260 MS'
      title='蓝光校准'
      h=timingReport(game.lesson)+pair(btn('timing28','再练一次'),btn('school','返回学院'))
    } else if (next === 'trained') {
      title = '试飞合格'
      h =
        '<p>六项训练全部通过。你已经可以独立出击。晨曦轨道报告一艘超重的空舱。</p>' +
        pair(btn('campaign', '开始单人战役'), btn('home', '返回机库'))
    } else if (next==='files') {
      title='本地存档'
      tag='07   /   FLIGHT DATA'
      h='<p>本机　'+describeProgress(store)+'</p>'+
        '<p>只转移战役进度、最高分、评级、黑匣子和演练纪录。保留本机画质、音量和操控设置。</p>'+
        (fileStatus?'<p class="gold" role="status">'+fileStatus+'</p>':'')+
        (pendingFile?'<p class="gold">文件　'+describeProgress(pendingFile)+'</p><p>确认后将替换本机进度。离开此页前可撤销。</p>'+
          pair(btn('cancelLoad','取消'),btn('applyFile','确认替换')):
          option('exportFile','导出进度','下载 JSON')+option('importFile','导入进度','预览文件')+
          (undoFile?option('undoFile','撤销导入','恢复原进度'):'')+pair(btn('toSettings','返回设置')))
    } else if (next === 'options') {
      title = '飞行设置'
      h =
        option('music', '音乐', ['关闭', '低', '中', '高'][store.music]) +
        option('sound', '音效', ['关闭', '低', '中', '高'][store.sound]) +
        option('faces', '无线电字幕', store.faces ? '角色头像' : '纯字幕') +
        option('access', '操控与辅助', '改键 · 字幕 · 预警') +
        option('view', '基础视角', views[store.view]) +
        option('autoView', '跟随航段运镜', store.autoView ? (store.calm ? '已开 · 暂停' : '开启') : '关闭') +
        (!game ? option('files','本地存档','导入 · 导出'):'') +
        option('quality', '渲染精度', ['性能', '均衡', '精细'][store.quality]) +
        option('calm', '减弱动态效果', store.calm ? '开启' : '关闭') +
        option('cinema', '过场与首领镜头', store.cinema ? '开启' : '关闭') +
        option('shake', '受击震动', store.shake ? '开启' : '关闭') +
        pair(btn('back', '返回'), document.fullscreenEnabled ? btn('full', '全屏') : '')
    } else if (next === 'archive') {
      title = '黑匣子　/　无名质量'
      tag = '07   •   FLIGHT RECORDER'
      ui.style.setProperty('--portraits','url('+ASSETS.cast+')')
      h = archivePage(store,archiveStage,sectors) + pair(btn('back',game?'返回暂停':'返回机库'))
    } else if (next === 'guide') {
      title = '操作指南'
      h =
        '<p>弹种锁　/　点按左下角武器栏或按 ' + keyName(store.binds,'KeyX') +
        ' 锁定当前弹种，再按一次解锁。同屏二号机点右侧武器栏或按分号，手柄用十字键上。锁定时仍接收强化、维修和充能。换弹保留火力等级，弹药仅在近处轻微吸附，锁弹可防止误换。</p><p>战役和首领连战每关每人两条命。首次击毁原地复归，保留火力等级并无敌 3 秒。首领连战从四级火力开始。每名飞行员独立接收空投，带 P1、P2 标记的补给仅供对应机体。</p>' +
        '<p>VECTOR 僚机独立开火，每发伤害为主炮的 30%。初始磁轨弹在命中时向周围溅射，等级越高范围越大，离爆心越远伤害越低，拾取黄绿色双轨弹匣即可换回。磁轨、散射和光束在开火瞬间提供 3° 辅助瞄准。只有导弹会追踪橙框目标。VECTOR 和 AEGIS 过载时，光束命中后可折射，导弹双排齐射。预计命中前约半秒，机身泛光并响一声。VECTOR 为青色，AEGIS 为金色，PHANTOM 为紫色。等机翼两侧蓝弧合拢再翻滚。完美规避后无敌持续到冷却结束。擦弹、五连击、完美规避和拾取会累积 OD；满槽自动进入 5 秒 OVERDRIVE：期间无敌、伤害 ×1.2、射速提升。穿过金环可短时加速开火。</p><p>完成本章支线可得 4000 分，存活队员各修复一格并补满折时。Q 或手柄 Y 开启折时，短暂减慢敌军和弹幕。双人共用充能，P2 用逗号键。</p><p>V 切换视角。按住 R / F 前移或后撤，松开保持深度。P2 用 PageUp / PageDown，手柄用双肩键。E 突进至 36 米处，短时增强火力。来弹或场景危险命中前 0.26 秒内翻滚可触发完美规避，恢复 OD 并强化 2.1 秒反击。</p><p>各章依次避开漂移残骸、晶柱放电、陨群、旋翼和回放航迹。机体外圈倒计时表示当前航迹有危险。终战击碎五个回响，释放友机。金环倒计时内击碎正在蓄力的回响，可打断这次攻击。</p><p>P1　WASD 或拖动移动　 /　空格释放炸弹 / 净空 / 相位　 /　Shift 翻滚　 /　Esc 暂停</p><p>P2　方向键移动　 /　Enter 炸弹 / 净空 / 相位　 /　右 Shift 翻滚　 /　斜杠蓄力　 /　句点突进。手柄用左摇杆、A、B 和 X。</p><p>鼠标左键拖动，右键翻滚，中键炸弹 / 净空 / 相位，滚轮调纵深。触屏左摇杆移动，右边直接点按或从圆心滑向炸弹 / 净空 / 相位后松手，滑回圆心取消。同屏双人分别拖动左右半区。设置的操控与辅助可切回拖动飞行。</p><p>VECTOR 随升级获取僚机；空格消耗炸弹清空敌弹与敌方光束，初始 3 枚、上限 5。追踪弹每升一级多发一枚，爆炸范围扩大。OD 离子光束命中前方首个目标后向附近敌人折射两次。</p>' +
        '<p>AEGIS　点按 ' + keyName(store.binds, 'KeyC') +
        '、手柄 LT、鼠标前进键或屏幕「蓄力」即可自动蓄满发射。聚能 0.35 秒后可再次点按或松开长按键提前发射。手动炮击冷却 0.45 秒，冷却期间可预存一次蓄力。同屏 P2 用斜杠。OD 期间自动蓄力连发。</p>' +
        '<p>按 ' + keyName(store.binds, 'Space') +
        ' 消耗一枚脉冲，清除半径 6.5 内的敌弹。破盾时立即回满护盾，有盾时直接进入 5 秒 OD，保留已累积的 OD 能量。三种护盾上限依次为 36、22、41，受击扣 8，1.2 秒后每秒回充 8.4，破盾后 7.5 秒恢复一半。</p>' +
        '<p>PHANTOM 消耗相位充能潜行并生成分身，充能初始 3、上限 6。紫色裂隙召唤的主动分身最多持续 8 秒。OD 时本体保持常规弹型，伤害和射速提升。另有 5 个无敌分身从青色裂隙出现，独立开火，最多持续 5 秒。</p><p>强化　提升火力　　 维修　恢复耐久　　 充能核心补充炸弹 / 净空 / 相位与 OD</p>' +
        pair(btn('back', '返回'))
    } else if (next === 'pause') {
      title = '已暂停'
      tag = 'FLIGHT  /  HOLD'
      h =
        '<p>' +
        (game.orbit ? '日冕航线' : sectors[game.stage]) +
        '　 ·　 ' +
        game.score.toLocaleString() +
        ' PT</p>' + card(game) +
        (navigator.maxTouchPoints
          ? option('landscape', '屏幕方向', document.fullscreenElement ? '退出全屏' : '横屏全屏')
          : '') +
        option('options', '飞行设置', '画面与音效') +
        option('archive', '黑匣子', '回看通讯') +
        option('guide', '操作指南', '控制与补给') +
        pair(btn('continue', '继续飞行'), btn('exit', '退出本局'))
    } else if (next === 'exit') {
      title = '退出本局？'
      h =
        '<p>本关进度将丢失，已解锁的航道仍会保留。</p>' +
        pair(btn('back', '返回暂停'), btn('home', '确认退出'))
    } else if (next === 'lost') {
      title = '信号中断'
      tag = 'MISSION LOST'
      h =
        '<p>' +
        (game.orbit ? '日冕航线' : sectors[game.stage]) +
        '　 /　 ' +
        game.kills +
        ' 击破　 /　 ' +
        game.score +
        ' PT</p><p>' +
        (game.orbit
          ? '保持转向，接近追兵时释放脉冲。'
          : game.beyond
            ? game.boss?.crystal
              ? '晶体渗出其他时间线的能量。退回零纵深，青环超频，金环护体。'
              : '击碎金环标记的回响可打断蓄力。释放五架友机，再攻击本核。'
            : '听到叮声、看见白光就准备，蓝色光弧合拢时翻滚。闪避后继续追击，折时可以争取空间。') +
        '</p>' +
        (game.cause ? '<p class="gold">最后受击　/　' + game.cause + '</p>' : '') +
        (hasLog() && !game.orbit ? option('trace', '最后航迹', '查看慢放') : '') +
        pair(
          btn('retry', game.drill>=0 ? '重试演练' : game.beyond ? '重试异空间' : game.rally ? '从最近航段重试' : '从本关重试'),
          game.drill>=0 ? btn('drills','返回演练场') : btn('home', '返回机库'),
        )
    } else {
      const m = game.medals.at(-1)
      title = next === 'won' ? (game.opts.practice ? '演练完成' : game.opts.mode ? '六重截击' : '无名质量') : '航道肃清'
      tag = chapters[game.stage] + '   /   DEBRIEF'
      h =
        '<div class="medal">' +
        m.rank +
        '</div><p>' +
        (game.orbit ? '日冕航线' : sectors[game.stage]) +
        '　 ·　 ' +
        m.kills +
        ' 击破　 ·　 ' +
        Math.round(m.time) +
        ' 秒<br>最高连击 ×' +
        m.chain +
        '　 ·　 完美规避 ' +
        (m.evades || 0) +
        ' 次　 ·　 受损 ' +
        m.loss +
        ' 次<br>本关 ' +
        m.score.toLocaleString() +
        '　 /　 总分 ' +
        game.score.toLocaleString() +
        '</p>' +
        (m.task && !m.task.disabled
          ? '<p class="gold">' +
            m.task.name +
            '　' +
            (m.task.done ? '完成　+4000' : '未完成　' + m.task.value + '/' + m.task.goal) +
            '</p>'
          : '')
      h += card(game,true)
      if (next === 'won')
        h +=
          (game.opts.practice
            ? ''
            : game.opts.mode
              ? '<p>六场首领战已完成。</p>'
              : '<p>时间恢复正常。零七与失踪舰队已穿过星门。</p><p class="gold">' +
                (store.faces
                  ? '<span class="signoff" style="background-image:url(' +
                    ASSETS.cast +
                    ');background-position:' +
                    ['0% 100%', '0% 0%', '100% 100%', '0% 100%'][ending(game).id - 18] +
                    '"></span>'
                  : '') +
                ending(game).name +
                '　／　「' +
                ending(game).text +
                '」</p>') +
          '<p class="gold">航道评级　' +
          game.medals.map((x) => x.rank).join('　/　') +
          '</p>' +
          option('film', '重看片尾', 'KALEIDOSCOPE　/　CAST') +
          pair(btn('home', '返回机库'), btn(game.direct28 ? 'fused28' : game.opts.practice ? 'practice' : 'start', '再来一局'))
      else
        h +=
          '<p>选择一项改装，前往 ' +
          sectors[game.stage + 1] +
          '</p>' +
          [...boostNames, '共振线圈']
            .map((s, i) =>
              option(
                'mod' + i,
                i + 1 + '　' + s,
                [
                  game.team.every((p) => p.level >= 8) ? '伤害增幅 +12%' : '火力 +1，满级改为增伤',
                  '恢复并提升机体上限',
                  'OD 充能加快',
                  '每五连击折时 +7，突进冷却 −0.5 秒',
                ][i],
              ),
            )
            .join('')
    }
    ui.innerHTML =
      '<div class="modal"><div class="panel"><div class="kicker">' +
      tag +
      '</div><h2>' +
      title +
      '</h2>' +
      h +
      '</div></div>'
    if (next === 'archive') printEvidence(ui.querySelector('.casefile canvas'), archiveStage, beats)
  }
  mix()
}
const relayEvents = []
let relayNumber = 0
const sceneCues = ['miniWarn', 'mini', 'miniGroup', 'miniRage', 'miniDown', 'miniClear']
function recordSceneCue(k, o) {
  if (!sceneCues.includes(k) || guest || !game || state === 'menu') return
  if (game.orbit || (game.opts?.practice && !(game.drill>=0)) || game.opts?.range || game.opts?.training || game.lesson)
    return
  const prev = game.sceneCue
  game.sceneCue = {
    kind: k,
    stage: game.stage,
    at: game.timer,
    group: o.group ?? o.miniGroup ?? 0,
    miniTypes: o.miniTypes || (o.miniType ? [o.miniType] : prev?.miniTypes || []),
    seq: (prev?.seq || 0) + 1,
  }
}
function event(k, o) {
  recordSceneCue(k, o)
  if (hosting && !['won', 'lost', 'clear', 'trained'].includes(k)) {
    const payload = {}
    for (const name of [
      'slot',
      'owner',
      'perfect',
      'x',
      'y',
      'z',
      'big',
      'combo',
      'id',
      'round',
      'side', 'arrayGun', 'arrayMask',
      'guarded',
      'radius', 'wing', 'ion', 'missile', 'weapon30', 'damage', 'echo',
      'type',
      'kind',
      'typeId',
      'vx',
      'vz',
      'seed',
      't',
      'hp',
      'critical',
      'bounty',
      'heavy',
      'dir',
      'index',
      'line',
      'text',
      'minor',
      'laserCharge',
      'silentTail',
      'fractal',
      'od',
      'odT',
      'bombs',
      'level',
      'capped',
      'weapon',
      'shield',
      'force', 'repaired',
      'cloak',
      'cloneHp',
      'manual',
      'mini',
      'miniType',
      'miniGroup',
      'miniIndex',
      'name',
      'skill',
      'cleared',
    ])
      if (o[name] !== undefined) payload[name] = o[name]
    relayEvents.push([++relayNumber, k, payload])
    if (relayEvents.length > 24) relayEvents.shift()
  }
  feedback(k, o)
  if (k === 'lost') remember(game, true)
  if (store.rumble && ['break', 'perfect', 'hurt', 'shieldHit', 'dash', 'bomb'].includes(k)) {
    const slot = o.slot ?? 0
    const local = hosting ? slot === 0 : guest ? slot === 1 : true
    const pad = local && Array.from(navigator.getGamepads?.() || []).filter(Boolean)[guest ? 0 : slot]
    pad?.vibrationActuator
      ?.playEffect?.('dual-rumble', {
        duration: k === 'bomb' ? 185 : k === 'break' ? 190 : 84,
        strongMagnitude: k === 'bomb' ? 0.67 : k === 'hurt' ? 0.57 : 0.21,
        weakMagnitude: 0.38,
      })
      ?.catch(() => {})
  }
  impulse(k, o, store)
  if (k === 'railBurst40') return
  if (k === 'beyond') hush(ctx)
  const localRoll = hosting ? o.slot === 0 : guest ? o.slot === 1 : true
  if (localRoll || (k !== 'roll' && k !== 'perfect')) synth(ctx, k, o, store.sound)
  window.qa?.record?.(k, o)
  if (k === 'voice') {
    if (!guest && logCue(store,game,o.line)) save()
    return
  }
  if (k === 'miniClear' && !guest && logCue(store,game,'D'+game.stage+o.group)) save()
  if(k==='drilled') {
    const key=drillKey(game.drill)
    if (!store.drillPB || typeof store.drillPB !== 'object') store.drillPB={}
    const previous=store.drillPB[key]
    game.personalBest=!Number.isFinite(previous) || game.drillTime<previous
    if(game.personalBest) {
      store.drillPB[key]=game.drillTime
      save()
    }
    say('',0)
    return show('drilled')
  }
  if (k === 'trained') {
    say('', 0)
    show('trained')
    return
  }
  if (k === 'rift' || k === 'beyond') {
    mix()
    say('', 0)
  }
  if (k === 'sever' && game?.boss?.guard > 1 && !(game.timer-game.boss.cutAt28 < 1.24))
    say('友机接入　 /　 ' + (game.boss.guard - 1) + ' 层待解放', 1.24)
  if (k === 'shot') {
    return
  }
  if (k === 'explode') {
    if (o.big) say('', 0)
  }
  if (k === 'recall37') {
    say('P'+(o.slot+1)+'  复归　/　最后一条命 · 无敌 3 秒',2)
    synth(ctx,'phase',o,store.sound)
  }
  if (k === 'resonate') say('P'+(o.slot+1)+'  时间线接入 · OD +25  /  ' + o.text, 1.35)
  if (k === 'brief') say(o.text, 2.6)
  if (k === 'reward') {
    say('支线达成　+4000　 /　 机体修复', 2.25)
  }
  if (k === 'intercept') {
    say(o.hp ? '运输舰受损' : '运输舰失联')
  }
  if (k === 'slow') {
    say('折时启动', 1)
  }
  if (k === 'contact') say('', 0)
  if (k === 'boss') {
    mix()
    if (game.entry) say('', 0)
    else say('警告　/　首领靠近', 2.3)
  }
  if (k === 'miniWarn') say('截击信号　/　' + (o.text || ''), 1.8)
  if (k === 'miniGroup') say('',0)
  if (k === 'miniRage') say(o.name + '　/　过载', 1.2)
  if (k === 'miniDown') say(o.name + ' 击破', 0.62)
  if (k === 'arrayOpen') say('先拆两侧阵列　/　截断激光', 2.1)
  if (k === 'arrayCut') say((o.side < 0 ? '左' : '右') + '舷光束已切断', 1.25)
  if (k === 'guard') {
    say(o.arrayMask !== undefined ? '摧毁剩余阵列　/　解除护盾' : '击破两侧护盾核心', 2)
  }
  if (k === 'break') {
    say(o.arrayMask === 0 ? '阵列瘫痪　/　集中火力' : o.fractal ? '五机归队　/　集中火力，最后一击交给你' : '护盾瓦解　/　集中火力', 1.5)
  }
  if (k === 'rage') {
    if (game.shift25) say('', 0)
    else say('核心过载　/　攻击加速')
  }
  if (k === 'shieldHit') {
    hurt(true)
    return
  }
  if (k === 'hurt') {
    hurt()
  }
  if (k === 'warning') {
    say(o.text, 1.62)
  }
  if (k === 'perfect' && localRoll) {
    say('完美规避　/　反击增幅 +45%', 1.45)
  }
  if (k === 'lance') {
    if (!o.orbit && !o.odT) say('蓄力炮', 0.8)
  }
  if (k === 'bomb') {
    if (!o.orbit) say('冲击爆破' + (o.cleared ? '　/　消弹 ×' + o.cleared : ''), 1.05)
  }
  if (k === 'force') {
    if (!o.orbit)
      say(
        (o.repaired ? '护盾重构' : '净空过载　/　保留 OD') + (o.cleared ? '　消弹 ×' + o.cleared : ''),
        1.05,
      )
  }
  if (k === 'phase') {
    if (!o.orbit) say('相位潜行', 1.05)
  }
  if (k === 'overdrive') {
    say('OVERDRIVE　/　火力与射速提升', 1.1)
  }
  if (k === 'shieldBreak') say('护盾破裂')
  if (k === 'shieldRestore') say('护盾恢复')
  if (['lost', 'clear', 'won'].includes(k)) {
    if (game.orbit && k === 'won') {
      store.orbitBest = Math.max(game.score, store.orbitBest || 0)
      save()
    }
    if (game.opts.practice) return show(k)
    if (k === 'won' && !game.opts.mode) event('voice', { line: ending(game).id })
    if (k !== 'lost') {
      if (!guest) fileEvidence(store, game)
      let key = recordKey() + '-' + game.stage,
        m = game.medals.at(-1),
        old = store.medals[key]
      if (!old || old.score < m.score) store.medals[key] = m
    }
    store.record[recordKey()] = Math.max(store.record[recordKey()] || 0, game.score)
    if (!mode && k === 'clear') store.open = Math.max(store.open, game.stage + 1)
    if (!mode && k === 'won') delete store.resume
    save()
    if (k === 'won' && !game.orbit) lastEnding = finishInfo(game)
    if (k === 'lost') show(k)
    else screen(k)
  }
}
function act(id) {
  if (!id || film || orbitMovie) return
  if (album25) {
    if (id==='again45' && album25.field) return playAlbum25(album25.index)
    if (id === 'albumExit') playAlbum25(-1)
    else if (id === 'albumHold') holdAlbum25(!album25.paused)
    else if (id === 'albumPrev') playAlbum25(Math.max(0,album25.index-1))
    else if (id === 'albumNext') playAlbum25(album25.index+1)
    return
  }
  if (cut) {
    if (id === 'hold') holdCut(!cut.paused)
    if (id === 'skip' || id === 'exitMovie') doneCut(id === 'exitMovie')
    return
  }
  if (state==='archive' && /^(tape28[0-4]|knock28)$/.test(id)) {
    unlock()
    playTape(ui,id,store.calm,response=>synth(ctx,'hull28',{response},store.sound))
    return
  }
  if (state !== 'play' && id !== 'campaign' && !guest) {
    unlock()
    menuFeedback(ctx, id, id === 'sound' ? (store.sound + 1) % 4 : store.sound)
  }
  if (!guest && !hosting && id === 'gallery' && !game) return show('gallery')
  if (!game && !hosting && !guest) {
    if (id==='dispatch' && state==='gallery') return show('dispatch')
    if (state==='dispatch' && id==='back') return show('gallery')
    if (state==='dispatch' && /^field45-\d+$/.test(id)) {
      clearTransient()
      clearHits()
      return playAlbum25(Number(id.slice(8)),false,true)
    }
  }
  if ((id === 'albumStart' || id === 'witnessStart') && state === 'gallery' && !game && !hosting && !guest) {
    clearTransient()
    clearHits()
    return playAlbum25(0,id === 'witnessStart')
  }
  const filmUrl = id === 'sortie23' ? ASSETS.rollcall23 : id === 'sortie21' ? ASSETS.reef21 : id === 'sortie20' ? ASSETS.salvo20 : id === 'sortie18' ? ASSETS.flyby18 : null
  if (state === 'gallery' && filmUrl && !orbitMovie) {
    music?.pause()
    orbitMovie = showOrbit(filmUrl, store.music, () => {
      orbitMovie = null
      mix()
    }, id === 'sortie23' ? 'ROLL CALL　/　点名' : id === 'sortie21' ? 'FULGURITE　/　穿越雷晶' : id === 'sortie20')
    return
  }
  if (state === 'gallery' && id === 'watchLoss') {
    unlock()
    return rollCut(7, 'gallery', false, null, false)
  }
  if (state === 'gallery' && /^watch([0-9]|All)$/.test(id)) {
    unlock()
    return rollCut(id === 'watchAll' ? 0 : +id.at(-1), 'gallery', id === 'watchAll')
  }
  if (id === 'share' && publishable) return shareGame()
  if (state === 'play' && (id === 'lock' || id === 'lock2')) {
    if (toggleLock(game, id === 'lock2' ? 1 : 0, say)) menuFeedback(ctx, 'view', store.sound)
    return
  }
  if (id.startsWith('p2') && state === 'play' && game.team.length === 2 && !hosting && !guest) {
    taps[{ p2bomb: 'second', p2roll: 'flip', p2dash: 'dash2', p2focus: 'focus2' }[id]] = true
    return
  }
  if (id === 'film') {
    unlock()
    return credits(
      game?.phase === 'won'
        ? finishInfo(game)
        : lastEnding || {
            name: '无名质量',
            text: '时间恢复正常。零七与失踪舰队已穿过星门。',
            score: 0,
            kills: 0,
            chain: 0,
            demo: true,
          },
    )
  }
  if (guest && !['bomb', 'roll', 'view', 'focus', 'dash'].includes(id)) {
    unlock()
    if (id === 'soundOn') ui.querySelector('button').textContent = '音频已启用'
    return
  }
  unlock()
  if (state === 'play') tone(730, 0.08, 0.1, 1130)
  if (id === 'landscape') return landscape()
  if (id === 'dragOnly') {
    store.dragOnly = !store.dragOnly
    save()
    return show('access')
  }
  if (id === 'access') {
    listening = ''
    hint = ''
    return show('access')
  }
  if (id === 'keys') return show('keys')
  if (id === 'trace') {
    show('trace')
    replay()
    return
  }
  if (id === 'returnLost') return show('lost')
  if (!game && !guest && ((state==='options'&&id==='files') || (state==='files'&&['applyFile','undoFile','importFile','exportFile','cancelLoad'].includes(id)))) return progressAction(id)
  if (id === 'toSettings') return show('options')
  if (id.startsWith('bind')) {
    listening = id.slice(4)
    hint = '等待输入，按 Esc 取消。'
    return show('keys')
  }
  if (id === 'defaults') {
    listening = hint = ''
    store.binds = {}
    save()
    return show('keys')
  }
  if (['large', 'contrast', 'rumble'].includes(id)) {
    store[id] = !store[id]
    save()
    return show('access')
  }
  if (
    ['timing28', 'fused28', 'train', 'practice', 'range', 'start', 'resume', 'retry', 'home', 'orbit'].includes(id) ||
    id.startsWith('mod')
  ) {
    resetRecorder()
    if (game) game.sceneCue = null
    clearTransient()
    clearHits()
  }
  if (id === 'full') {
    if (!document.fullscreenEnabled) {
      say('当前浏览器不支持全屏')
      return
    }
    ;(document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen?.()
    )?.catch(() => {})
    return
  }
  if (id === 'orbitInfo' && !hosting) return show('orbitInfo')
  if (id === 'orbit' && !hosting) {
    say('', 0)
    game = new Flight(
      { ...opts(), codes: [store.code], stage: 0, mode: 0, practice: true, orbit: true },
      event,
    )
    return show('play')
  }
  if (id==='drills' && !hosting) {
    game=null
    return show('drills')
  }
  if (!hosting && (/^drill[0-6]$/.test(id) || (id==='retry' && game?.drill>=0))) {
    const drill=id==='retry'?game.drill:Number(id.at(-1))
    resetRecorder()
    clearTransient()
    clearHits()
    say('',0)
    game=new Flight({...opts(),stage:drillStage(drill),practice:true,mode:1,drill,codes:[store.code]},event)
    game.drillTime=0
    return show('play')
  }
  if (id === 'school' && !hosting) return show('school')
  if (id === 'range' && !hosting) {
    pilotLocks.fill(false)
    game = new Flight(
      { ...opts(), codes: [store.code], mode: 0, stage: 0, practice: true, range: true },
      event,
    )
    say('数字键换机　 /　 ' + keyName(store.binds, 'Space') + ' 释放炸弹 / 净空 / 相位', 2.15)
    return show('play')
  }
  if (game?.opts.range && state === 'play' && id === 'ammo') {
    const p = game.team[0]
    p.weapon = ((p.weapon || 0) + 1) % 4
    game.resetRangeFire()
    say(['磁轨溅射', '扇形散射', '持续光束', '追踪齐射'][p.weapon], 1.2)
    return
  }
  if (game?.opts.range && state === 'play' && ['rank', 'boostTest', 'formation'].includes(id)) {
    const p = game.team[0]
    if (id === 'formation') {
      clearTransient()
      game.toggleRangeTargets()
      const control = ui.querySelector('[data-do=formation]')
      control.textContent = game.rangeTargets ? '7 迎敌' : '7 靶阵'
      control.classList.toggle('active', game.rangeTargets)
      say(game.rangeTargets ? '固定靶阵　/　统计最近一秒命中靶数' : '恢复来袭编队', 1.4)
    } else if (id === 'rank') {
      p.level = p.level % 8 + 1
      game.resetRangeFire()
      say('火力等级　/　' + p.level, .65)
    } else {
      game.resetRangeFire()
      if (p.odT > 0) {
        p.odT = .000001
        say('过载解除', .55)
      }
      else game.gainOd(p, 1000)
    }
    return
  }
  if (game?.opts.range && state === 'play' && /^switch[0-2]$/.test(id)) {
    clearTransient()
    game.swapPilot(+id.at(-1))
    if(navigator.maxTouchPoints) wheelFeedback(ui,game,game.team[0])
    for (const b of ui.querySelectorAll('.switchers button[data-do^=switch]'))
      b.classList.toggle('active', b.dataset.do === id)
    say(modes[game.team[0].type] + '   /   ' + bombNames[game.team[0].type], 1.2)
    return
  }
  if (id === 'campaign') {
    mode = 0
    stage = 0
    team = 1
    pilot = 0
    return act('start')
  }
  if (id === 'train' || id === 'practice' || id === 'timing28' || id === 'fused28') {
    if(hosting || guest)return
    pilotLocks.fill(false)
    const training = id === 'train' || id === 'timing28'
    const lastTiming = state==='trained' && game?.lesson?.timing ? game.lesson.samples : null
    game = new Flight(
      { ...opts(), stage: training ? 0 : 4, mode: 0, codes: [store.code], training, practice: true },
      event,
    )
    say('', 0)
    if (id==='timing28') beginTiming(game, lastTiming)
    if (!training) game.task.disabled = true
    if (id==='fused28') {
      game.direct28 = true
      game.team[0].level=4
      assemble(game,true)
      return show('play')
    }
    if (!training) {
      game.team[0].level = 4
      game.spawnBoss()
      game.boss.z = 34
      game.hit(game.boss, 1e6)
    }
    return show('play')
  }
  if (id === 'archive') {
    archiveStage = game?.stage ?? stage
    return show('archive')
  }
  if (state==='archive' && /^file[0-4]$/.test(id)) {
    archiveStage = Number(id.at(-1))
    return show('archive')
  }
  if (id === 'options' || id === 'guide' || id === 'exit') return show(id)
  if (id === 'back' && state==='drilled') return act('drills')
  if (id === 'back' && state==='drills') return show('school')
  if (id === 'back') return show(game ? 'pause' : 'menu')
  if (id === 'home') {
    say('', 0)
    game = null
    pilot = 0
    return show('menu')
  }
  if (id === 'pause') return show('pause')
  if (id === 'continue') return show('play')
  if (id === 'faces') {
    store.faces = !store.faces
    save()
    return show('options')
  }
  if (id === 'autoView') {
    store.autoView = !store.autoView
    save()
    return show('options')
  }
  if (id === 'calm') {
    store.calm = !store.calm
    if (game) game.opts.calm = store.calm
    save()
    return show('options')
  }
  if (id === 'cinema') {
    store.cinema = !store.cinema
    if (game) {
      game.opts.cinema = store.cinema
      if (!store.cinema && !guest) {
        game.crossAt25 = 0
        game.skipBeat()
      }
    }
    save()
    return show('options')
  }
  if (id === 'focus' || id === 'dash' || id === 'roll' || id === 'bomb') {
    taps[id] = true
    return
  }
  if (id === 'retry' && game.direct28) return act('fused28')
  if (id === 'retry') {
    say('', 0)
    pilotLocks.fill(false)
    clearHits()
    game.retry()
    return show('play')
  }
  if (/^mod[0-3]$/.test(id) && state === 'clear') {
    game.next(Number(id.at(-1)))
    if (!mode) {
      store.resume = { stage: game.stage, opts: game.opts, snap: game.checkpoint }
      save()
    }
    return screen('play')
  }
  if (id === 'start' || id === 'resume') {
    clearHits()
    if (id === 'resume' && store.resume) {
      const r = store.resume
      mode = 0
      team = r.opts.codes.length
      store.difficulty = r.opts.difficulty
      game = new Flight({ ...r.opts, cinema: store.cinema, calm: store.calm }, event)
      Object.assign(game, JSON.parse(JSON.stringify(r.snap)))
      game.begin(r.stage, true, true)
    } else game = new Flight(opts(), event)
    pilotLocks.fill(false)
    say('', 0)
    return screen('play')
  }
  if (id === 'view') {
    store.view = (store.view + 1) % 4
    save()
    if (state === 'options') show('options')
    else say(views[store.view], 1)
    return
  }
  if (['sound', 'music', 'quality', 'shake'].includes(id)) {
    store[id] = id === 'shake' ? !store.shake : (store[id] + 1) % (id === 'quality' ? 3 : 4)
    save()
    return show('options')
  }
  if (id === 'team' && !hosting) {
    team = 3 - team
    pilot = 0
  }
  if (id === 'pilot') pilot = 1 - pilot
  if (id.startsWith('mode')) mode = Number(id.at(-1))
  if (id === 'stage' && !mode) stage = (stage + 1) % (store.open + 1)
  if (id === 'difficulty') store.difficulty = (store.difficulty + 1) % 3
  if (['skin', 'prev', 'next'].includes(id)) {
    let k = pilot ? 'second' : 'code',
      v = store[k]
    store[k] = id === 'skin' ? v - (v % 3) + ((v + 1) % 3) : (v + (id === 'next' ? 3 : 6)) % 9
  }
  save()
  show('menu')
}
ui.onclick = (e) => {
  const button = e.target.closest('button')
  if (button?.dataset.charge19 != null || button?.dataset.trim === '2') {
    // Keyboard and assistive activation have no preceding pointerdown.
    if (!e.detail) taps[Number(button.dataset.charge19 || button.dataset.p2) ? 'charge2' : 'charge'] = true
    return
  }
  if (!thumbClick(e, button)) act(button?.dataset.do)
}
// A touch might count as activation only on release. Retain the listener
// across failed attempts, and never restart an already playing element.
function engageAudio45(e) {
  if(!e.isTrusted || (e.type==='pointerdown' && e.pointerType==='touch')) return
  if(!permitted || ctx?.state==='suspended') unlock()
  else if(retryMusic45) mix()
}
for(const event of ['pointerdown','pointerup','touchend','keydown','click'])
  window.addEventListener(event,engageAudio45,{capture:true,passive:true})
let lastTouch = [-1, -1]
ui.onpointerdown = (e) => {
  if (thumbDown(e, touch, act)) {
    if (thumbMoving())
      for (const [id, d] of Object.entries(drag)) if (!d.inspect && !d.trim && d.slot === 0) delete drag[id]
    return
  }
  if (e.target.dataset.trim || e.target.dataset.charge19 != null) {
    const slot = Number(e.target.dataset.charge19 || e.target.dataset.p2 || 0),
      val = Number(e.target.dataset.trim || 2)
    if (val === 2) return chargeDown(e, slot, drag, chargeTouch, taps)
    if (trimTouch[slot]) return
    trimTouch[slot] = val
    drag[e.pointerId] = { slot, trim: val }
    e.target.setPointerCapture(e.pointerId)
    return
  }
  if (e.target.id === 'inspect') {
    e.target.setPointerCapture(e.pointerId)
    drag[e.pointerId] = { x: e.clientX, y: e.clientY, inspect: true }
    return
  }
  if (e.target.id === 'aim' && game?.phase === 'rift' && !guest) {
    assemble(game)
    return
  }
  if (e.target.id === 'aim' && (game?.witness41 || game?.entry || game?.cross25 || game?.shift25) && !guest) {
    game.skipBeat()
    say('', 0)
    return
  }
  if (e.target.id !== 'aim') return
  if (e.pointerType === 'mouse' && e.button !== 0) {
    e.preventDefault()
    if (e.button === 4 && game.team[guest ? 1 : 0].type === 1)
      return chargeDown(e, 0, drag, chargeTouch, taps)
    if (e.button === 2) taps.roll = true
    if (e.button === 1) taps.bomb = true
    if (e.button === 3) taps.dash = true
    return
  }
  let slot =
      !guest &&
      !hosting &&
      game.team.length === 2 &&
      e.pointerType === 'touch' &&
      e.clientX > innerWidth / 2
        ? 1
        : 0,
    p = game.team[guest ? 1 : slot]
  if (thumbMoving() || Object.values(drag).some((d) => !d.trim && !d.inspect && d.slot === slot)) return
  e.target.setPointerCapture(e.pointerId)
  drag[e.pointerId] = { slot, x: e.clientX, y: e.clientY, px: p.x, py: p.y }
  if (!ui.querySelector('#stick') && e.pointerType !== 'mouse' && t - lastTouch[slot] < 0.28)
    taps[slot ? 'second' : 'bomb'] = true
  lastTouch[slot] = t
}
ui.onpointermove = (e) => {
  if (thumbMove(e, touch)) return
  let d = drag[e.pointerId]
  if (!d || d.trim) return
  if (d.inspect) {
    rotateJet((e.clientX - d.x) / innerWidth, (e.clientY - d.y) / innerHeight)
    d.x = e.clientX
    d.y = e.clientY
    return
  }
  const ratio = Math.min(innerWidth / 19, innerHeight / 11)
  touch[d.slot] = { tx: d.px + (e.clientX - d.x) / ratio, ty: d.py - (e.clientY - d.y) / ratio }
}
ui.oncontextmenu = (e) => {
  if (e.target.id === 'aim') e.preventDefault()
}
ui.addEventListener(
  'wheel',
  (e) => {
    if (state !== 'play' || !game || e.target.id !== 'aim') return
    e.preventDefault()
    mouseTrim = -Math.sign(e.deltaY)
    wheelUntil = performance.now() + 170
  },
  { passive: false },
)
ui.onpointerup =
  ui.onpointercancel =
  ui.onlostpointercapture =
    (e) => {
      if (thumbUp(e, touch, act) || chargeUp(e, drag, chargeTouch, taps)) return
      let d = drag[e.pointerId]
      if (d) {
        if (d.trim) {
          if (trimTouch[d.slot] === d.trim) trimTouch[d.slot] = 0
        } else if (!d.inspect) delete touch[d.slot]
        delete drag[e.pointerId]
      }
    }
window.addEventListener('keydown', (e) => {
  if (orbitMovie) return
  if (e.altKey || e.metaKey || e.ctrlKey) return
  if (album25) {
    if (e.code === 'Tab' || (e.target.closest?.('button') && ['Space','Enter'].includes(e.code))) return
    if (!e.repeat) {
      if (e.code === 'KeyR') act('again45')
      if (e.code === 'Escape') act('albumExit')
      if (['Space','KeyP'].includes(e.code)) act('albumHold')
      if (['Enter','ArrowRight'].includes(e.code)) act('albumNext')
      if (e.code === 'ArrowLeft') playAlbum25(Math.max(0,album25.index-1))
    }
    e.preventDefault()
    return
  }
  if (cut) {
    if (!e.repeat) {
      if (e.code === 'KeyP') holdCut(!cut.paused)
      if (['Escape', 'Space', 'Enter'].includes(e.code)) doneCut(e.code === 'Escape')
    }
    e.preventDefault()
    return
  }
  if (state === 'keys' && listening) {
    e.preventDefault()
    if (e.repeat) return
    if (e.code === 'Escape') {
      listening = hint = ''
    } else if (rebind(store.binds, listening, e.code)) {
      save()
      listening = ''
      hint = '键位已保存。'
    } else hint = '此键保留或不支持，请换一个按键。'
    show('keys')
    return
  }
  const k = state === 'play' ? codeFor(store.binds, e.code) : e.code
  if (state === 'play' && (k === 'Enter' || k === 'Space') &&
      e.target?.matches?.('.charge19,[data-trim="2"]')) {
    e.preventDefault()
    if (!e.repeat) e.target.click()
    return
  }
  if ((k === 'Escape' || k === 'KeyP') && ['trace', 'keys', 'access','files'].includes(state)) {
    if (e.repeat) return
    act({ trace: 'returnLost', keys: 'access', access: 'toSettings', files: pendingFile?'cancelLoad':'toSettings' }[state])
    return
  }
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter', 'Escape'].includes(k))
    e.preventDefault()
  if (e.repeat) return
  if (state === 'menu' && k === 'Enter' && document.activeElement?.tagName === 'BUTTON') {
    document.activeElement.click()
    return
  }
  if (k === 'Escape' || k === 'KeyP') {
    act(
      state === 'play'
        ? 'pause'
        : state === 'pause'
          ? 'continue'
          : state === 'menu'
            ? null
            : ['lost', 'won', 'trained'].includes(state)
              ? 'home'
              : state === 'clear'
                ? null
                : 'back',
    )
    return
  }
  if (state === 'menu') {
    act(
      {
        ArrowLeft: 'prev',
        ArrowRight: 'next',
        Enter: 'start',
        Space: 'start',
        KeyV: 'skin',
        KeyM: 'team',
        KeyH: 'guide',
        KeyL: 'archive',
        KeyT: 'school',
      }[k],
    )
    return
  }
  if(state==='archive' && ['ArrowLeft','ArrowRight'].includes(k))
    return act('file'+((archiveStage+(k==='ArrowRight'?1:4))%5))
  if (state === 'play' && game.opts.range && /^Digit[4567]$/.test(k))
    return act(['ammo', 'rank', 'boostTest', 'formation'][Number(k.at(-1)) - 4])
  if (state === 'play' && game.opts.range && /^Digit[123]$/.test(k))
    return act('switch' + (Number(k.at(-1)) - 1))
  if (state === 'school' && k === 'Enter') return act('train')
  if (state === 'clear' && ['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(k))
    return act('mod' + (Number(k.at(-1)) - 1))
  if (state !== 'play') {
    if (k === 'Enter' && state === 'exit') return act('back')
    if (k === 'Enter' && document.activeElement?.tagName === 'BUTTON') document.activeElement.click()
    else if (k === 'Enter') ui.querySelector('.actions button')?.click()
    return
  }
  if (game.phase === 'rift' && !guest && (k === 'Space' || k === 'Enter')) {
    assemble(game)
    return
  }
  if ((game.witness41 || game.entry || game.cross25 || game.shift25) && !guest && (k === 'Enter' || k === 'Space')) {
    game.skipBeat()
    say('', 0)
    return
  }
  if (k === 'KeyX') return act('lock')
  if (k === 'Semicolon') return act('lock2')
  if (k === 'KeyQ') taps.focus = true
  if (k === 'Comma') taps.focus2 = true
  if (k === 'KeyE') taps.dash = true
  if (k === 'Period') taps.dash2 = true
  if (k === 'KeyV') return act('view')
  if (k === 'KeyC') taps.charge = true
  if (k === 'Slash') taps.charge2 = true
  keys[k] = true
  if (k === 'Space' || (k === 'KeyZ' && !Object.values(store.binds).includes('KeyZ'))) taps.bomb = true
  if (k === 'Enter') taps.second = true
  if (k === 'ShiftLeft' || (k === 'ShiftRight' && game.team.length === 1)) taps.roll = true
  if (k === 'ShiftRight') taps.flip = true
})
window.addEventListener('keyup', (e) => (keys[codeFor(store.binds, e.code)] = false))
function resetHands() {
  clearThumbs()
  drag = {}
  touch = {}
  taps = { cancel: chargeTouch[0], cancel2: chargeTouch[1] }
  trimTouch = [0, 0]
  chargeTouch = [false, false]
  lastTouch = [-1, -1]
}
window.matchMedia('(orientation: landscape)').addEventListener('change', resetHands)
function pause() {
  resetHands()
  if (album25) return holdAlbum25(true)
  if (cut) return holdCut(true)
  if (guest) {
    keys = {}
    touch = {}
    drag = {}
    trimTouch = [0, 0]
    chargeTouch = [false, false]
    taps = {}
    wheelUntil = 0
    transmit(performance.now() + 30, { x: 0, y: 0, chargeCancel: true })
    return
  }
  if (state === 'play') show('pause')
}
window.addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    orbitMovie?.pause()
    pause()
  }
  if (cut) soundtrack()
  mix()
})
function input() {
  if (hosting && performance.now() - remoteAt > 450)
    remote = remote.charge || remote.chargeEdge || remote.chargeCancel ? { chargeCancel: true } : {}
  const d = (a, b) => Number(!!keys[a]) - Number(!!keys[b]),
    arrows = { x: d('ArrowRight', 'ArrowLeft'), y: d('ArrowUp', 'ArrowDown') }
  let a = [
    {
      x: d('KeyD', 'KeyA') || (game.team.length === 1 ? arrows.x : 0),
      y: d('KeyW', 'KeyS') || (game.team.length === 1 ? arrows.y : 0),
      trim: trimTouch[0] || d('KeyR', 'KeyF') || (performance.now() < wheelUntil ? mouseTrim : 0),
      focus: taps.focus,
      dash: taps.dash,
      charge: taps.charge || chargeTouch[0] || keys.KeyC,
      chargeEdge: !!taps.charge,
      chargeCancel: !!taps.cancel,
      roll: taps.roll,
      bomb: taps.bomb,
      ...touch[0],
    },
    {
      ...arrows,
      trim: trimTouch[1] || d('PageUp', 'PageDown'),
      focus: taps.focus2,
      dash: taps.dash2,
      charge: taps.charge2 || chargeTouch[1] || keys.Slash,
      chargeEdge: !!taps.charge2,
      chargeCancel: !!taps.cancel2,
      bomb: taps.second,
      roll: taps.flip,
      ...touch[1],
      ...remote,
    },
  ]
  for (let [j, p] of Array.from(navigator.getGamepads?.() || [])
    .filter(Boolean)
    .slice(0, 2)
    .entries()) {
    let x = p.axes[0],
      y = -p.axes[1]
    if (Math.abs(x) > 0.14) a[j].x = x
    if (Math.abs(y) > 0.14) a[j].y = y
    let now = p.buttons.map((b) => b.pressed)
    if (now[4] || now[5]) a[j].trim = Number(!!now[5]) - Number(!!now[4])
    now[6] ||= (p.buttons[6]?.value || 0) >= (padPrev[j]?.[6] ? 0.12 : 0.25)
    if (now[6]) {
      a[j].charge = true
      if (!padPrev[j]?.[6]) a[j].chargeEdge = true
    }
    if (now[3] && !padPrev[j]?.[3]) a[j].focus = true
    if (now[2] && !padPrev[j]?.[2]) a[j].dash = true
    if (now[0] && !padPrev[j]?.[0]) a[j].bomb = true
    if (now[1] && !padPrev[j]?.[1]) a[j].roll = true
    if (now[12] && !padPrev[j]?.[12]) act(j ? 'lock2' : 'lock')
    if (now[9] && !padPrev[j]?.[9]) pause()
    padPrev[j] = now
  }
  taps = {}
  a[0].weaponLock = pilotLocks[0]
  if (!hosting) a[1].weaponLock = pilotLocks[1]
  if (remote.chargeEdge) a[1].charge = true
  delete remote.chargeEdge
  delete remote.chargeCancel
  delete remote.focus
  delete remote.dash
  delete remote.roll
  delete remote.bomb
  return a
}
// Keep the authoritative 60 Hz simulation and network payload untouched.
let priorBoss = null,
  sourceBoss = null
function tick(stamp) {
  if ((film || orbitMovie) && !hosting && !guest) {
    prev = stamp
    requestAnimationFrame(tick)
    return
  }
  if (window.qa?.freeze) {
    prev = stamp
    requestAnimationFrame(tick)
    return
  }
  const dt = Math.min(0.08, Math.max(0, (stamp - prev) / 1000))
  prev = stamp
  if (album25) {
    albumFrame25(dt)
    requestAnimationFrame(tick)
    return
  }
  if (cut) {
    playCut(stamp, dt)
    requestAnimationFrame(tick)
    return
  }
  let moving = state === 'play' || !game
  if (moving) t += dt
  if (guest) {
    if (state === 'play') transmit(stamp, input()[0])
  } else if (state === 'play') {
    acc += dt
    while (acc >= 1 / 60 && state === 'play') {
      acc -= 1 / 60
      const data = input()
      if (state === 'play') {
        const b = game.boss
        sourceBoss = game.entry || game.beyond ? null : b
        if (sourceBoss) priorBoss = { x: b.x, y: b.y, z: b.z, t: b.t }
        if(game.drill>=0 && !game.outro) game.drillTime+=1/60
        game.step(1 / 60, data)
        if (game.phase === 'run') remember(game)
        if (game.phase === 'rift' && game.merging) {
          for (const [i,start] of [0,2.8,5.5].entries())
            if (game.warp >= start && game.warp < start + 1/60 + 1e-6 && logCue(store,game,'M'+i)) save()
        }
      }
    }
  }
  if (cut) {
    playCut(stamp, 0)
    requestAnimationFrame(tick)
    return
  }
  syncContact25(game, state, store, permitted ? ctx : null)
  updateAlerts29(game, state, permitted ? ctx : null, store.sound, guest ? 1 : hosting ? 0 : null, dt)
  render({
    state,
    view45:state==='menu' ? mode?'rush':team===2?'duo':'menu' : state,
    game,
    code: getCode(),
    t,
    dt: moving ? dt : 0,
    previous: !guest && sourceBoss && game?.boss === sourceBoss ? priorBoss : null,
    fraction: Math.min(1, acc * 60),
    settings: store,
    stage: game ? game.stage : mode ? 0 : stage,
  })
  ui.classList.toggle('letterbox', !!(state === 'play' && (game?.phase === 'rift' || game?.witness41 || game?.entry || game?.shift25 || game?.cross25)))
  if (
    state === 'play' &&
    game.phase === 'run' &&
    !game.boss &&
    (track === firstCue[game.stage] || track === 'dawn44') &&
    travelScore(game) !== track
  )
    mix()
  if (music && state === 'play') {
    const level = musicGain(track,store.music)
    music.volume += (level - music.volume) * (1 - Math.exp(-dt * 8))
  }
  if (ctx && permitted) {
    const flying = state === 'play' && !document.hidden ? game : null
    engine(ctx, flying, store.sound, flying ? course(flying,store.calm) : null, guest ? 1 : 0, ctx.currentTime, !store.calm && store.quality > 0)
  }
  hud(game, state, dt, t)
  if (state === 'play' && game.opts.range) {
    const button = ui.querySelector('[data-do=boostTest]')
    if (button) button.classList.toggle('active', game.team[0].odT > 0)
  }
  if(state==='play' && navigator.maxTouchPoints)wheelFeedback(ui,game,game.team[guest?1:0])
  if (hosting) {
    if (state !== 'play') relayEvents.length = 0
    if (
      transmit(stamp, {
        state,
        game: state === 'play' ? game : null,
        ending: state === 'won' ? lastEnding : null,
        cues: relayEvents,
      })
    )
      relayEvents.length = 0
  }
  requestAnimationFrame(tick)
}
connect(
  (d) => {
    if (hosting) {
      remoteAt = performance.now()
      remote = mergeWing(remote, d)
      return
    }
    if (d.state === 'menu' || d.state === 'lost') pilotLocks.fill(false)
    if (d.state === 'movie' && d.cut) {
      if (!cut || cut.seq !== d.cut.seq) {
        game = null
        rollCut(null, null, false, d.cut)
      } else {
        const resync = cut.paused !== d.cut.paused || Math.abs(cut.t - d.cut.t) > 0.43
        cut = d.cut
        if (resync) soundtrack()
      }
      return
    }
    if (cut) {
      cut = null
      soundtrack()
      show('menu')
    }
    if (d.state === 'won' && d.ending && !guestEnd) {
      guestEnd = true
      credits(d.ending)
    }
    if (d.state !== 'won' && guestEnd) {
      guestEnd = false
      film?.end()
    }
    const was = game
    game = d.game
    if (game) for (const p of game.team) p.skin = skins[p.type]?.[p.variant]
    if (!was && game) {
      // The first P2 input after a reload must echo the saved host lock.
      // Once flying, leave intent local until the next session boundary.
      pilotLocks[0] = !!game.team[1]?.weaponLock
      clearTransient()
      clearHits()
    }
    if (!game) {
      if (state !== 'menu') show('menu')
      return
    }
    if (state !== 'play') show('play')
    if ((!was?.boss && game.boss) || was?.beyond !== game.beyond || was?.phase !== game.phase) mix()
    for (const [id, key, payload] of d.cues || []) {
      if (id <= relayNumber) continue
      relayNumber = id
      if (key === 'sever' && !game.boss) continue
      event(key, payload)
    }
  },
  () => {
    remote = {}
    if (guest) {
      cut = null
      soundtrack()
      film?.end()
      guestEnd = false
      relayNumber = 0
      game = null
      show('menu')
    } else pause()
  },
)
show('menu')
$('#warn').style.display = 'none'
requestAnimationFrame(tick)
if (location.hash === '#qa')
  window.qa = {
    act,
    get cut() {
      return cut
    },
    cinema,
    runtime,
    overture,
    prepareCue,
    get track() {
      return track
    },
    get film() {
      return film
    },
    get relayNumber() {
      return relayNumber
    },
    get state() {
      return state
    },
    get game() {
      return game
    },
    diagnostics, formation33,
    syncContact25,
    chapter25,
    get album25() { return album25 },
    project, coreProject31, expose32,
    synth, engine, course, updateAlerts29, strike29,
    samples,
    get code() {
      return getCode()
    },
    render,
    hud,
    store,
  }
