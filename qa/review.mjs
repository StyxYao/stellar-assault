import { launch } from './base.mjs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
const { b, p } = await launch()
const picture = (name) =>
  '<img src="data:image/jpeg;base64,' +
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-i',
    'qa/' + name + '.jpg',
    '-vf',
    'scale=' + (name === 'foundry' || name === 'shot-4-4-423' ? 1216 : 850) + ':-2',
    '-q:v',
    '3',
    '-c:v',
    'mjpeg',
    '-f',
    'image2pipe',
    'pipe:1',
  ]).toString('base64') +
  '">'
const strip = (a, b) => '<div class="strip">' + picture(a) + picture(b) + '</div>'
const block = (name, note) => '<article><b>' + name + '</b><p>' + note + '</p></article>'
const make = (index, tag, title, sub, content) =>
  '<section><header>STELLAR ASSAULT <span>  /  星海强袭</span><em>14　·　' +
  tag +
  '</em></header><h1>' +
  title +
  '</h1><p class="sub">' +
  sub +
  '</p>' +
  content +
  '<footer>SLIPSTREAM　　 /　　 ALPHA 14　　 ·　　 STYX <em>0' +
  index +
  '　 /　 03</em></footer></section>'
const html =
  `<!doctype html><meta charset=utf-8><style>
@page{size:810px 1100px;margin:0}*{box-sizing:border-box}
body{padding:0;margin:0;font:16px/1.64 "PingFang SC",sans-serif;color:#eaf1fc;print-color-adjust:exact;-webkit-print-color-adjust:exact}
section{position:relative;background:radial-gradient(ellipse at 90% 0%,#172b44,transparent 55%),#07101b;break-after:page;width:810px;height:1100px;padding:40px 48px}
section:last-child{break-after:auto}
header,footer{font:bold 13px/24px "Helvetica Neue",sans-serif;letter-spacing:1.7px;color:#7aebf2;border-bottom:1px solid #40647a;padding-bottom:13px}
footer{position:absolute;bottom:24px;left:48px;right:48px;color:#94aabd;font-size:11px;border:0;border-top:1px solid #29465d;padding:11px 0 0}
span{color:white}em{color:#ffce91;float:right;font-style:normal}h1{font-size:38px;margin:26px 0 5px;line-height:1.3;letter-spacing:1px}
p{margin:0;color:#bcd0e4}.sub{font-size:17px;line-height:1.6;margin-bottom:21px;color:#d7e3f6}
img{display:block;width:100%}.strip{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:15px 0 8px}
article{border-top:1px solid #274157;padding:13px 0;display:grid;grid-template-columns:155px 1fr;gap:16px;line-height:1.58}
b{color:#89effa}h3{font-size:14px;color:#ffc783;margin:19px 0 10px;letter-spacing:.9px}
article{padding:8px 0;font-size:15px;line-height:1.54}.strip{margin-top:10px}.note{background:#102334;border-left:3px solid #74e7f0;padding:13px 17px;font-size:15px;color:#e4edff;margin-top:14px}
.hangar{display:grid;grid-template-columns:repeat(3,1fr);gap:9px 11px}.hangar div{overflow:hidden;text-align:center;font:700 11px/21px "Helvetica Neue",sans-serif;color:#add9f8;letter-spacing:1px;background:#0c2037}.hangar img{height:138px;object-fit:cover;object-position:100% 12%;width:100%;object-fit:contain;object-position:50% 50%}.hangar strong{display:block;position:relative;background:#0c2037}
section{padding-top:28px}section h1{margin-top:14px}section .sub{margin-bottom:12px}section .strip{margin:5px 0}section article{padding:7px 0}
.phones{margin-top:16px;display:grid;grid-template-columns:184px 1fr;gap:20px}
.phones div>img{height:220px;object-fit:cover;object-position:50% 100%}
.phones article{grid-template-columns:106px 1fr}
</style>` +
  make(
    1,
    'TWO THUMBS',
    '左拇指飞行，右拇指选动作',
    '单机和局域网默认双摇杆。右侧四个键可以直接按，也可以从圆心滑向目标再松手。下方截图来自浏览器触屏模拟。',
    picture('control-844') +
      block(
        '左侧　方向',
        '摇杆推得越远，速度越快。持续按住左侧，右手可以依次使用炸弹 / 相位、翻滚、突进和折时。',
      ) +
      '<div class="phones">' +
      picture('control-390') +
      '<div>' +
      picture('control-1024') +
      block(
        '右侧　动作',
        '向上突进，向右炸弹 / 相位，向下翻滚，向左折时。滑回中心取消。前移、后撤和蓄力可以长按。',
      ) +
      block(
        '横屏与竖屏',
        '在机库点「横屏」。如果浏览器拒绝锁定方向，请解除系统方向锁定并横放设备。需要原来的拖动布局时，在「操控与辅助」切换。',
      ) +
      '</div></div>',
  ) +
  make(
    2,
    'SLIPSTREAM',
    '掠过机翼，飞入风暴',
    '十段过场使用你提供的 WAV 母带。新增十个切镜，共 68 个镜头。Flight.mp4 全长 2 分 03 秒。以下时间从视频开头算起。',
    strip('shot0-3', 'shot0-7') +
      block('00′00″　离港', '第四秒切到战机侧面，再从机翼掠向喷口。空间站在最后一拍现身。') +
      strip('shot2-3', 'shot3-5') +
      block('00′24″　门外', '穿过晶柱时切到机腹。36 秒进入逆流，镜头先冲进光环，再回头看僚机追出裂隙。') +
      strip('shot4-3', 'shot4-6') +
      block(
        '00′48″　地火',
        '第一段掠地飞行的位移速度峰值为上一版的 1.8 倍。连爆前配乐略微退后，让机体穿越火线的声音更清楚。',
      ),
  ) +
  make(
    3,
    'SOUNDTRACK',
    '把最后一次敲击留给零七',
    '镜头速度独立于音乐、字幕和事件计时。机库的「飞行学院 → 航迹影院」可以选播或连续观看所有章节。',
    strip('shot1-1', 'shot9-2') +
      block('00′12″　明日来电', '与终章《第六声》呼应。两段在敲门时将音乐压低 21 dB，六声过后恢复。') +
      strip('shot6-5', 'shot7-4') +
      block('01′12″　缄默号', '护航队列上方出现金色光翼。断桥段落保留护送成功和失败的两条路线。') +
      strip('shot8-5', 'shot8-6') +
      block('01′36″　倒数', '战机从不同时间线抵达，切到编队背后，随后穿过奇点。1 分 48 秒进入最后一段。'),
  )
try {
  await p.setContent(html)
  await p.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map((i) => i.decode()))
  })
  const space = await p.evaluate(() =>
    [...document.querySelectorAll('section')].map((s) =>
      Math.round(
        s.lastElementChild.getBoundingClientRect().top -
          s.lastElementChild.previousElementSibling.getBoundingClientRect().bottom,
      ),
    ),
  )
  console.log('Footer clearance', space)
  assert.ok(space.every((x) => x > 6))
  await p.screenshot({ path: 'qa/review.png', fullPage: true })
  await p.pdf({
    path: 'release/Stellar-Assault-Alpha14-Review.pdf',
    preferCSSPageSize: true,
    printBackground: true,
  })
} finally {
  await b.close()
}
