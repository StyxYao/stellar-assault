// All times are relative to the first contact on the hull.
// The shots in reels 01 and 09 leave the stretch from 4 to 8 seconds uncut.
export const knocks = [0, 0.33, 0.66, 1.5, 1.83, 2.46]
export const beats = knocks.map((t) => Math.round((4.32 + t) * 100) / 100)
const fragments = [
  ['α', '泊位', '舱外拾振器', '绿舱里没人。我把手套贴上去，里面也有一只手，隔着舱壁碰了碰我。', '#ffab88'],
  [
    'β',
    '门框',
    '检修通道',
    '那台机甲每次都从同一个地方起焊。我在门上划了道线。下一次，线上多了个箭头。',
    '#d8adff',
  ],
  [
    'γ',
    '矿井',
    '回收舰货舱',
    '巨兽咽下我的发信器。它每跳一下心，耳机里就有一声敲门。我关掉电台，还听得见。',
    '#ffbc60',
  ],
  [
    'δ',
    '灯塔',
    '领航机尾灯',
    '光翼带我绕了一圈。它的尾灯闪了三下、两下、一下。我跟着闪了一遍，它就让开了。',
    '#ffe887',
  ],
  [
    'ε',
    '钟面',
    '座舱内侧',
    '这回我没撞门。我把那串暗号敲在座舱盖上。第五下，门里有人替我敲了最后一下。',
    '#89f1ff',
  ],
]
const reply = [
  '泊位边，零七一路敲过去。第七艘船里，终于有人把暗号敲完了。',
  '塔台刚排好临时泊位。隔着玻璃，一只满是老茧的手敲了六下。',
  '点到维修班最后一行时，船舱深处有人敲了六下。',
  '舱门打开。父亲抬手要敲，零七抢先替他敲了最后一下。',
]
// This is a reconstruction, not microphone input or stored personal data.
function trace(i) {
  const bars = []
  for (let j = 0; j < 216; j++) {
    const s = j / 72 - 0.16
    const d = Math.min(...knocks.map((k) => (s >= k ? s - k : 10)))
    const peak = Math.exp(-14 * d)
    const amp = 0.45 + 0.55 * Math.abs(Math.sin(j * 3.87 + i * 9.34))
    const h = 1 + amp * (2 + 26 * peak)
    bars.push('M' + (j * 2 + 1) + ' ' + (29 - h).toFixed(1) + 'v' + (2 * h).toFixed(1))
  }
  return (
    '<svg aria-hidden="true" viewBox="0 0 432 60"><path stroke="currentColor" stroke-width="1.35" d="' +
    bars.join('') +
    '"/></svg>'
  )
}
function segment(i) {
  const [key, place, source, line, color] = fragments[i]
  return (
    '<div class="tape28" style="--ink:' +
    color +
    '"><b>07 / ' +
    key +
    '　' +
    place +
    '</b><small>' +
    source +
    '</small>' +
    trace(i) +
    '<p>「' +
    line +
    '」</p></div>'
  )
}
export function recorder28(ending) {
  if (!Number.isInteger(ending) || reply[ending] === undefined) return ''
  const buttons = fragments
    .map(
      ([key, place], i) =>
        '<button data-do="tape28' +
        i +
        '" aria-pressed="' +
        (i === 0) +
        '" aria-label="零七 ' +
        key +
        ' ' +
        place +
        '">' +
        key +
        '</button>',
    )
    .join('')
  return (
    '<section class="memory28"><header>五架零七的最后留言</header><div class="tracks28">' +
    buttons +
    '</div><div class="read28" aria-live="polite">' +
    segment(0) +
    '</div><button data-do="knock28">敲门回应　·　三、二、一</button>' +
    '<p class="reply28" role="status" hidden>' +
    reply[ending] +
    '</p></section>'
  )
}
export function playTape(root, id, calm, hit) {
  const deck = root.querySelector('.memory28')
  if (!deck) return
  deck.cancel28?.()
  const answer = id === 'knock28'
  const result = deck.querySelector('.reply28')
  result.hidden = true
  if (!answer) {
    const i = Number(id.at(-1))
    for (const b of deck.querySelectorAll('.tracks28 button'))
      b.setAttribute('aria-pressed', String(b.dataset.do === id))
    deck.querySelector('.read28').innerHTML = segment(i)
  }
  const tape = deck.querySelector('.tape28')
  const timers = []
  const stop = () => {
    for (const key of timers) clearTimeout(key)
    tape.classList.remove('reading28')
    deck.cancel28 = null
  }
  deck.cancel28 = stop
  if (!calm) {
    // Reset the sweep even when replaying the very same track.
    void tape.offsetWidth
    tape.classList.add('reading28')
  }
  for (const t of knocks)
    timers.push(
      setTimeout(
        () => {
          if (!deck.isConnected || document.hidden) return stop()
          hit(answer)
        },
        160 + 1000 * t,
      ),
    )
  timers.push(
    setTimeout(() => {
      stop()
      if (answer) result.hidden = false
    }, 3000),
  )
}
