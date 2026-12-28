"""Run from project root after both qa/look34.mjs captures."""
from pathlib import Path
from base64 import b64encode
out=Path('docs/qa34')
def url(p):
    return 'data:image/png;base64,'+b64encode(p.read_bytes()).decode()
stages=[('crystal-4-0-7.5','时空晶核 · 7.5 秒'),('bay-0-0-4','VECTOR · 翼根'),('bay-0-3-4','AEGIS · 座舱'),('bay-0-6-4','PHANTOM · 外翼'),('run-0-0-16','轨道站 · 舷侧'),('run-2-6-69','地幔 · 熔岩塔'),('boss-1-3-6','第二关 · 机甲'),('boss-3-3-6','第四关 · 光翼')]
page="""<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>星海强袭 · 晶核初光</title>
<style>
*{box-sizing:border-box}body{max-width:1240px;background:#030814;color:#eff7ff;margin:auto;padding:3vw;font:16px/1.55 system-ui}
small{color:#82e8ff;letter-spacing:.16em}h1{font-size:clamp(24px,4vw,43px);margin:.3em 0}
figure{position:relative;margin:0;border-radius:6px;overflow:hidden;background:#061626}img{width:100%;display:block}img+img{position:absolute;inset:0;clip-path:inset(0 0 0 var(--cut))}
i{position:absolute;inset:0 auto 0 var(--cut);width:1px;background:white;pointer-events:none}
label{display:flex;justify-content:space-between;color:#acc9ec;gap:1em;margin:12px 0}input{accent-color:#70eeff;flex:1;min-width:3em}
button{color:#b3cbe5;background:#112034;border:1px solid #22344c;padding:.68em;margin:.25em .25em 0 0;border-radius:5px;cursor:pointer}
button[aria-pressed=true]{background:#85edf8;color:#051427}p{color:#a5b9d1;font-size:.9rem}
</style><small>STELLAR ASSAULT　 /　 034</small><h1>晶核初光</h1>
<figure id="view" style="--cut:40%"><img alt="上一版"><img alt="新版"><i></i></figure>
<label>Alpha 33<input type="range" value="40" min="0" max="100" aria-label="左右拖动比较版本">Alpha 34</label>
<nav></nav><p>选择镜头，左右拖动分界线查看细节。画面取自固定机位的实时渲染，隐藏界面和预渲染插片。粒子、星尘等随机细节可能随版本变化。</p>
<script>
const pairs=[
"""
import json
for tag,title in stages:
    page+=json.dumps([title, *[url(Path('build',f'{version}-{tag}.png')) for version in ['old','new']]],ensure_ascii=False)+',\n'
page+="""]
const figure=document.querySelector('figure'),slider=document.querySelector('input'),images=document.querySelectorAll('img')
slider.oninput=()=>figure.style.setProperty('--cut',slider.value+'%')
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
</script></html>"""
(out/'compare34.html').write_text(page)
