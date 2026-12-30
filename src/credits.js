import { musicGain } from './level41.js'
// All film cards stay local. Time follows the song, with a silent fallback for blocked media.
export function roll(info, store, done) {
  const names = ['陆遥', '零七', '沈砚', '缄默号舰长']
  const places = ['晨曦轨道', '雷暴星云', '破碎地幔', '天穹圣域', '时间奇点']
  const quotes = ['核过机号了。那几架还在库里，一架没少。','第七秒。爸，开门。','六十八公斤，是我的体重。你能看见我吗？','你爸签到了。还替人换了个夜班。']
  const cards = [
    ['EPILOGUE   /   06', info.name, info.text, 4],
    ...names.map((n, i) => ['CAST   /   0' + (i + 1), n, quotes[i], i, i]),
    ['STELLAR ASSAULT', '见贤思齐 Styx', '原作、创意指导与过场选曲', 0],
    ['SCORE    /    06', 'Kaleidoscope', '片尾曲　·　原作配乐', 1],
    ['GAMEPLAY   /   VISUALS', 'Codex', '程序、实时特效与声音设计', 2],
    ['ILLUSTRATION', 'OpenAI ImageGen', '角色肖像与星空底图', 3],
    [
      'FLIGHT LOG',
      info.score.toLocaleString() + ' PT',
      info.kills + ' 次击破　 /　 ' + info.chain + ' 最高连击',
      4,
    ],
    ...places.map((n, i) => [
      'CHAPTER   /   0' + (i + 1),
      n,
      [
        '一千二百人，连同撤离舰队一起消失。',
        '三、二、一。六秒后，敲声再次响起。',
        '五段坠毁记录，同一个呼号。',
        '最后一份舱号表，在缄默号上。',
        '六秒的折痕展开，舰队穿过了星门。',
      ][i],
      i,
    ]),
    ['ENGINE', 'Three.js', 'WebGL 2　 /　 Web Audio　 /　 WebSocket', 4],
    ['TYPE', 'Orbitron   ×   Rajdhani', 'SIL Open Font License', 0],
    ['SOUND', 'Mike Koenig', 'Mark DiAngelo　 /　 Kibblesbob　 /　 unfa', 2],
    ['PATTERNS', 'Kenta Cho', 'rRootage　 /　 BulletML contributors', 1],
    ['SPECIAL THANKS', '每一位飞行员', '谢谢你来接我们。', 3],
    ['NAMELESS MASS', '星 海 强 袭', 'STELLAR ASSAULT　 /　 STYX', 0],
  ]
  if (info.demo) cards.splice(9, 1)
  const layer = document.createElement('section')
  layer.id = 'credits'
  layer.innerHTML =
    '<div class="vista"></div><header>STELLAR ASSAULT <span> / END CREDITS</span></header><article><div class="face"></div><div class="copy"><small></small><h2></h2><p></p></div></article><footer><b>♫　KALEIDOSCOPE</b><time></time><button class="listen">播放音乐</button><button class="leave">跳过　›</button><div class="elapsed"></div></footer>'
  document.body.append(layer)
  const el = (s) => layer.querySelector(s),
    song = new Audio(ASSETS['bgm-ending-kaleidoscope'])
  song.volume = musicGain('ending-kaleidoscope', store.music)
  el('.face').style.backgroundImage = 'url("' + ASSETS.cast + '")'
  let current = -1,
    id,
    elapsed = 0,
    prev = performance.now(),
    closed = false,
    muted = !store.music,
    blocked = false
  const time = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')
  function paint(t) {
    const len = Number.isFinite(song.duration) && song.duration > 0 ? song.duration : 342.8
    const f = Math.min(cards.length - 0.00001, (t * cards.length) / len),
      i = Math.floor(f),
      u = f - i
    if (i !== current) {
      const [tag, title, body, sky, actor] = cards[i]
      el('.vista').style.backgroundImage = 'url("' + ASSETS[sky] + '")'
      el('.face').hidden = actor === undefined
      el('.face').style.backgroundPosition = (actor % 2 ? 100 : 0) + '% ' + (actor >= 2 ? 100 : 0) + '%'
      el('small').textContent = tag
      el('h2').textContent = title
      el('p').textContent = body
      current = i
    }
    el('article').style.opacity = store.calm ? 1 : Math.min(1, u * 11, (1 - u) * 9)
    if (!store.calm) el('.vista').style.transform = 'scale(' + (1.04 + 0.065 * (i % 2 ? 1 - u : u)) + ')'
    el('time').textContent = time(t) + ' / ' + time(len)
    el('.elapsed').style.width = (100 * t) / len + '%'
  }
  function end() {
    if (closed) return
    closed = true
    cancelAnimationFrame(id)
    song.pause()
    song.removeAttribute('src')
    song.load()
    document.removeEventListener('visibilitychange', visibility)
    window.removeEventListener('keydown', keys, true)
    layer.remove()
    done()
  }
  function play() {
    if (muted || closed || document.hidden) return
    song
      .play()
      .then(() => {
        blocked = false
        el('.listen').hidden = true
      })
      .catch(() => {
        blocked = true
        el('.listen').hidden = false
      })
  }
  function keys(e) {
    e.stopImmediatePropagation()
    if (['Space', 'Escape', 'Enter'].includes(e.code)) {
      e.preventDefault()
      end()
    }
  }
  function visibility() {
    prev = performance.now()
    if (document.hidden) song.pause()
    else play()
  }
  function frame(now) {
    const dt = Math.max(0, (now - prev) / 1000)
    prev = now
    if (!document.hidden) {
      elapsed = !song.paused && !blocked ? song.currentTime : elapsed + dt
      if (elapsed >= (song.duration || 342.8) || song.ended) return end()
      paint(elapsed)
    }
    id = requestAnimationFrame(frame)
  }
  el('.listen').hidden = !muted
  el('.listen').onclick = () => {
    muted = false
    song.volume = musicGain('ending-kaleidoscope', store.music || 1)
    if (song.readyState) song.currentTime = elapsed
    play()
  }
  el('.leave').onclick = end
  window.addEventListener('keydown', keys, true)
  document.addEventListener('visibilitychange', visibility)
  play()
  paint(0)
  id = requestAnimationFrame(frame)
  return { end, song, paint }
}
