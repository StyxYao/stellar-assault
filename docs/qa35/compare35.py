"""Run from project root after both qa/look35.mjs captures."""
from pathlib import Path
from base64 import b64encode
from subprocess import check_output
out=Path('docs/qa35')
def url(p):
    data=check_output(['ffmpeg','-v','error','-i',str(p),'-c:v','mjpeg','-q:v','2','-pix_fmt','yuvj444p','-f','image2pipe','-'])
    return 'data:image/jpeg;base64,'+b64encode(data).decode()
stages=[
 ('rail-0-0-180','01　主炮与僚机'),
 ('laser-1-0-180','02　直线光束'),
 ('plasma-2-0-180','03　敌弹边缘'),
 ('run-0-0-13','04　轨道左下方'),
 ('run-2-6-96','05　地幔右下方'),
 ('run-3-1-14','06　光翼仰视'),
 ('crystal-4-0-7.5','07　晶核入场'),
 ('crystal-4-0-10.5','08　时间晶体'),
 ('fusion-4-0-6.4','09　融合脉冲'),
 ('fusion-4-0-10.5','10　分形畸体'),
]
page="""<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>星海强袭 · 第六次敲门</title>
<style>
*{box-sizing:border-box}body{max-width:1240px;background:#030814;color:#eff7ff;margin:auto;padding:3vw;font:16px/1.55 system-ui}
small{color:#82e8ff;letter-spacing:.16em}h1{font-size:clamp(24px,4vw,43px);margin:.3em 0}
figure{touch-action:pan-y;cursor:ew-resize;position:relative;margin:0;border-radius:6px;overflow:hidden;background:#061626}img{pointer-events:none;width:100%;display:block}img+img{position:absolute;inset:0;clip-path:inset(0 0 0 var(--cut))}
i{position:absolute;inset:0 auto 0 var(--cut);width:1px;background:white;pointer-events:none}
label{display:flex;justify-content:space-between;color:#acc9ec;gap:1em;margin:12px 0}input{accent-color:#70eeff;flex:1;min-width:3em}
button{color:#b3cbe5;background:#112035;border:1px solid #22344c;padding:.68em;margin:.25em .25em 0 0;border-radius:5px;cursor:pointer}
button[aria-pressed=true]{background:#85edf8;color:#051427}p{color:#a5b9d1;font-size:.9rem}

h2{font-size:1.25rem;margin:1.6em 0 .4em;letter-spacing:.04em}
audio{width:100%;max-width:640px;display:block;margin:.8em 0}
select{font:inherit;color:#e7f6ff;border:1px solid #365774;border-radius:5px;background:#0c1b30;padding:.4em}
section{margin:1em 0 2em}section>div{display:flex;gap:.5em;flex-wrap:wrap}
table{width:100%;border-spacing:0;font-variant-numeric:tabular-nums;font-size:clamp(.76rem,1.55vw,1rem)}
td,th{border-bottom:1px solid #1e324c;padding:.7em .24em;text-align:right}
th{color:#9dc4df;font-weight:500}
td:first-child,th:first-child{text-align:left;width:40%}
td:first-child{background:linear-gradient(90deg,#18465b var(--length),transparent var(--length));font-weight:600;letter-spacing:.02em}
tr:nth-child(3) td:first-child{color:#ffdbab;background:linear-gradient(90deg,#563b2e var(--length),transparent var(--length))}
td:nth-child(2){color:#98f6ff}
em{color:#ffbc89;font-style:normal}
@media(max-width:520px){td:first-child{width:32%;font-size:.72rem}select{font-size:.86rem}}
</style><small>STELLAR ASSAULT　 /　 035</small><h1>第六次敲门</h1>
<figure id="view" style="--cut:40%"><img alt="上一版"><img alt="新版"><i></i></figure>
<label>Alpha 34<input type="range" value="40" min="0" max="100" aria-label="左右拖动比较版本">Alpha 35</label>
<nav></nav><p>选择镜头，左右拖动分界线查看细节。画面取自相同战斗时刻的实时渲染，隐藏界面和预渲染插片。粒子、星尘等随机细节可能随版本变化。</p><h2>战斗音效</h2><div id="listen"></div>
<audio controls preload="none" src="Audio35.mp3"></audio><p role="status"></p>
<section>
<h2>满级火力试飞</h2>
<p>选择弹种和首领，比较九架机体从接敌到击破的用时。横条越短，击破越快。橙色行是 Abyss Blade。</p>
<div><select aria-label="武器"><option>磁轨</option><option>散射</option><option>光束</option><option>追踪</option></select>
<select aria-label="关卡"><option>五关均值</option><option>01　轨道</option><option>02　晶体</option><option>03　巨兽</option><option>04　光翼</option><option>05　时钟</option></select>
<select aria-label="操作"><option value="base">自动射击</option><option value="stock">加主动技能</option><option value="active">再加蓄力和闪避</option></select></div>
<table><thead><tr><th>机体</th><th>击破 / 秒</th><th>二阶段 / 秒</th><th>大招次数</th></tr></thead><tbody></tbody></table>
<p id="note" aria-live="polite"></p>
<p>标准难度，八级火力。每秒 60 步，跟随首领中心，关闭过场。第五关计至时钟破裂。前两组免伤，第三组在扣血后立即回满，盾与无敌时间照常结算。三组都保留擦弹和自动 OD。大招次数统计二阶段开始施放的次数。数据用于比较输出，无法预测通关率。</p>
</section>
<script>
const pairs=[
"""
import json
for tag,title in stages:
    page+=json.dumps([title, *[url(Path('build',f'{version}-{tag}.png')) for version in ['old35','new35']]],ensure_ascii=False)+',\n'
page+="""]
const figure=document.querySelector('figure'),slider=document.querySelector('input'),images=document.querySelectorAll('img')
slider.oninput=()=>figure.style.setProperty('--cut',slider.value+'%')
function slide(e){
 const r=figure.getBoundingClientRect()
 slider.value=100*(e.clientX-r.left)/r.width
 slider.oninput()
}
figure.onpointerdown=e=>{figure.setPointerCapture(e.pointerId);slide(e)}
figure.onpointermove=e=>{if(figure.hasPointerCapture(e.pointerId)) slide(e)}
pairs.forEach(([title,a,b],index)=>{
 const btn=document.createElement('button')
 document.querySelector('nav').append(btn)
 btn.textContent=title
 btn.onclick=()=>{
  document.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',String(el===btn)))
  images[0].src=a;images[1].src=b
 }
 if(!index)btn.click()
})
const cues=[['齿轮',0],['追踪齐射',2.87],['预警',4.6],['闪避反击',5.51],['混合战斗',8.16]]
const audio=document.querySelector('audio')
audio.onplaying=()=>audio.nextElementSibling.textContent=''
for(const [name,t] of cues){
 const el=document.createElement('button')
 el.textContent=name
 el.onclick=()=>{audio.currentTime=t;audio.play().catch(e=>{
  if(e.name!=='AbortError')audio.nextElementSibling.textContent='请将 Audio35.mp3 与本页放在一起，再点击播放。'
 })}
 document.querySelector('#listen').append(el)
}
const hulls=['VOID LANCE','STARFALL WING','ABYSS BLADE','ORBITAL GUARDIAN','VOID ECHO','TEMPORAL WANDERER','QUANTUM HUNTER','PHANTOM RAVEN','PHANTOM BUTTERFLY']
const data=__DUELS__
const [weapon,stage,style]=document.querySelectorAll('select')
function draw(){
 const rows=data.filter(d=>d[0]===weapon.selectedIndex&&(!stage.selectedIndex||d[1]===stage.selectedIndex)&&d[2]===style.value)
 const body=document.querySelector('tbody')
 body.textContent=''
 const avg=hulls.map((h,i)=>{
  const group=rows.filter(r=>r[3]===i)
  return [4,5,6].map(k=>group.reduce((sum,r)=>sum+r[k],0)/group.length)
 })
 const max=Math.max(...avg.map(a=>a[0]))
 avg.forEach(([t,s,count],i)=>{
  const tr=body.insertRow()
  tr.style.setProperty('--length',(100*t/max)+'%')
  for(const v of [hulls[i],t.toFixed(2),s.toFixed(2),count.toFixed(stage.selectedIndex?0:1)]) tr.insertCell().textContent=v
 })
 const n=rows.filter(r=>!r[6]).length
 document.querySelector('#note').textContent='本组共 '+rows.length+' 场，'+n+' 场在首领首次施放二阶段大招前击破。'
}
for(const s of [weapon,stage,style])s.onchange=draw
draw()
</script></html>"""
import csv
rows=list(csv.DictReader((out/'duels.csv').open()))
assert len(rows)==540
page=page.replace('__DUELS__',json.dumps([[int(r['weapon']), int(r['stage']),r['style'], int(r['code']),float(r['t']),float(r['second']),int(r['casts'])] for r in rows]))
(out/'compare35.html').write_text(page)
