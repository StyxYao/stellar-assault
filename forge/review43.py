"""Package real QA captures with an offline sound and frame index."""
from pathlib import Path
from shutil import copyfile
root=Path('docs/qa43')
root.mkdir(exist_ok=True)
groups=[
 ('地平线炮阵','第一关 · 47 秒，跟飞机向右看。','scene43-land-0-','1.1 2.55 3.28 4.61'),
 ('双星接触','第三关 · 164 秒，等到碎片沿抛射轨迹返回。','scene43-land-2-','2.55 4.61 6.42 7.52'),
 ('第七码头','第四关 · 47 秒，左舷护航舰挡下第一炮。','scene43-land-3-','1.1 2.55 3.28 4.61'),
 ('撞入裂口','第三关 · 靠右突入。第四关 · 抢在门框合拢前撤出。','field43-land-','2-250.4 2-253.4 3-113.4 3-116.4'),
 ('第二次击沉','第四关 · 同一片残骸归位，六秒后再次碎裂。','field43-land-3-','151.6 153.55 155.1 157.6'),
 ('护航灯','第五关 · 观察左侧舰群的回卷节奏。','field43-land-4-','35.22 37.45 39.2 41.22'),
 ('逆向锁闭','第五关 · 门栓回位，出口重新接通。','field43-land-4-','319.4 322.3'),
 ('竖屏取景','第三关到第五关 · 390 × 844 模拟视口。','field43-port-','2-253.4 3-116.4 4-37.45 4-322.3')]
s="""<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>星海强袭 · 现场记录 43</title>
<style>body{background:#070d18;color:#dcecff;max-width:1080px;padding:5vw;margin:auto;font:16px/1.65 system-ui}h1{font-size:clamp(32px,6vw,70px);line-height:1.2;margin:12px 0}b,button,a{color:#8eeaff}a{text-decoration:none}section{display:grid;grid-template-columns:1fr 1fr;gap:14px}section:last-of-type{grid-template-columns:repeat(4,1fr)}img{width:100%;display:block}small{color:#ffcd87}audio{width:100%;display:block;margin:1em 0}button{border:1px solid #395875;border-radius:6px;background:#101d2d;font:inherit;margin:0 4px 8px 0;padding:6px 10px;cursor:pointer}h2{margin-top:2em;border-top:1px solid #213856;padding-top:1em}@media(max-width:650px){section{grid-template-columns:1fr}section:last-of-type{grid-template-columns:1fr 1fr}}</style>
<b>STELLAR ASSAULT　 /　 ALPHA 43</b><h1>六秒之后</h1>
<p>实机取景与混音记录。点击图片查看原帧。前三组使用镜头内秒数，其余使用战役计时。取景脚本合成天空、战场与 HUD，天空位置和正式游玩略有差异。</p>
<h2>声音分轨试听</h2><p>43 秒，不含音乐。请先调低音量。<a href="../SOUND43.md">录音与署名 ↗</a></p>
<audio controls preload="metadata" src="effects.mp3"></audio><div>"""
for t,label in [(0,'护盾'),(4.6,'重锁'),(8.6,'时钟'),(11.6,'炮击'),(15.6,'倒带'),(18.6,'锁闭'),(23.6,'突入'),(28.6,'冲出'),(31.6,'巨爆'),(36.6,'密集连爆')]:
 s+=f'<button data-t="{t}">{label}</button>'
s+='</div><script>const a=document.querySelector("audio");document.querySelectorAll("button").forEach(b=>b.onclick=()=>{a.currentTime=Number(b.dataset.t);a.play()})</script>'
for i,(name,cap,prefix,frames) in enumerate(groups):
 s+=f'<h2><small>0{i+1}　</small>{name}</h2><p>{cap}</p><section>'
 for frame in frames.split():
  filename=prefix+frame+'.jpg'
  copyfile('build/'+filename,root/filename)
  t=frame.split('-')[-1]
  s+=f'<a href="{filename}"><img loading="lazy" src="{filename}" alt="{name} {t}秒">{t} s</a>'
 s+='</section>'
(root/'index.html').write_text(s+'<p><a href="../TRAILER43.md">宣传片拍摄单 ↗</a></p></html>')
