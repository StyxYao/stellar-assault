"""Rebuild the offline review desk after QA captures and the gate A/B export."""
import json
from pathlib import Path
import shutil
import subprocess

root = Path('docs/qa40')
root.mkdir(exist_ok=True, parents=True)
chapters = [
    [(18,'双坞离港','看两翼的泊位依次放行护航舰。'),(135,'断裂轨道','沿着轨道阵列寻找下一道破口。'),(175,'紧急弹射','电磁线圈逐个点亮，舰队从远端加速穿出。')],
    [(18,'晶柱蓄电','电荷沿着晶柱向上攀升。'),(136,'悬停风眼','电弧在两极之间连成一道弯折的桥。'),(178,'冰崩','晶体碎块从天际线剥落。')],
    [(19,'行星环影','护航队沿环影切过熔岩行星。'),(136,'地幔潮汐','侧面熔岩喷泉点亮地表裂缝。'),(176,'卫星凌日','近处的小卫星滑过行星明暗交界。')],
    [(18,'向日镜','反射镜逐片转向光源。'),(137,'焦点','光束在镜面上方汇聚，照亮过境舰船。'),(175,'逆光返航','舰影从失控的光冠前经过。')],
    [(19,'折桥','三层几何结构沿着航向折叠。'),(136,'时间倒流','舰队沿刚刚留下的尾迹后退。'),(179,'六秒之后','轨道环改变转向，拱桥在同一段时间里再次闭合。')],
]
def ff(*args):
    subprocess.run(['ffmpeg','-v','error','-y',*args],check=True)
rows=[]
for stage,group in enumerate(chapters):
    for sec,title,note in group:
        for prefix,name in [('peak','wide'),('phone','tall')]:
            ff('-i',f'build/{prefix}-run-{stage}-0-{sec}.png','-q:v','3',root/f'{name}{len(rows)}.jpg')
        rows.append([stage, f'{sec//60}:{sec%60:02}', title, note])
shutil.copyfile('build/sound40/ab.json', root/'audio.json')
ff('-start_number','1','-i','build/range40-%d.jpg','-vf','crop=288:252:454:216,tile=4x1','-frames:v','1','-q:v','2',root/'rail.jpg')
shutil.copyfile('build/proof.jpg', root/'preview.jpg')
ff('-pattern_type','glob','-i','build/cinema40/reel-*-960.jpg','-vf','scale=336:190,tile=4x8','-frames:v','1','-q:v','3',root/'cinema.jpg')
(root/'index.html').write_text("""<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>潮汐前线 · 星海强袭 3D</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;max-width:1240px;padding:3vh 4vw 5vh;color:#edf7ff;background:radial-gradient(ellipse at top left,#12283b,transparent 60%),#060b12;font:16px/1.6 system-ui,sans-serif}
header,section,nav,footer{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
header,footer{justify-content:space-between}small,footer,a{color:#99c7d8;font-size:13px}h1{font-size:clamp(24px,4vw,44px);letter-spacing:.08em;margin:0}
button{font:inherit;cursor:pointer;color:inherit;background:#142234;padding:7px 13px;border:1px solid #304457;border-radius:6px}
button:hover,button:focus-visible,button[aria-pressed=true]{background:#a0f8ef;color:#00142f}
#meta{font:600 14px monospace;color:#8df8f3;letter-spacing:.08em}figure{margin:16px 0;display:grid;gap:1%;grid-template-columns:78.57% 20.43%}img{display:block;width:100%;height:auto}
p{margin:0 0 17px;color:#c1d8ea}section{margin:18px 0;border-top:1px solid #324258;padding-top:18px}
.legend{display:grid;grid-template-columns:repeat(4,1fr);text-align:center;gap:0}.legend small{font-size:clamp(10px,2.45vw,14px)}footer{justify-content:start;margin-top:18px}strong{color:#f5cf9a}#status{font-size:13px;color:#8df8f3}
@media(max-width:660px){figure{grid-template-columns:1fr;gap:9px}#tall{max-height:49vh;object-fit:contain}body{font-size:14px}nav{gap:6px}button{padding:6px 9px}}
</style>
<header><small>星海强袭 3D　 /　 ALPHA 40.1　 ·　 潮汐前线</small><span id="meta"></span></header>
<header><h1></h1><nav><button id="prev">← 上一幕</button><button id="next">下一幕 →</button></nav></header>
<figure><img id="wide" alt="横屏高画质实拍"><img id="tall" alt="竖屏中画质模拟"></figure>
<p id="note"></p><nav id="stages" aria-label="跳到关卡"></nav>
<section><strong>首趟星门 / 同增益试听</strong><nav id="sounds"></nav><span id="status" role="status"></span></section>
<small>建议先调低音量，再戴耳机比较。原声关闭新增低频层，增强版保留完整合成。画面为固定时刻的无界面截图，试听独立于画面时间。</small>
<section><strong>磁轨溅射 / 同机位</strong><small>依次为一级、四级、八级、八级减弱动态。截图取自固定命中点，亮环随时间扩张。</small></section>
<img src="rail.jpg" alt="一级、四级、八级和八级减弱动态的冲击波对比">
<nav class="legend"><small>Lv.1 · 1.2</small><small>Lv.4 · 1.8</small><small>Lv.8 · 2.6</small><small>Lv.8 · 减弱动态</small></nav>
<footer><a href="preview.jpg">十五幕总览</a><a href="cinema.jpg">过场分镜（含结局）</a><a href="verification.txt">验证记录</a><a href="timing40.json">帧时间</a><a href="audio.json">音频测量</a></footer>
<script>
const shots=__ROWS__, $=id=>document.getElementById(id)
let i=0, audio
function stop(){
 if(audio){audio.pause();audio=null}
 $('status').textContent=''
 for(const el of $('sounds').children)el.setAttribute('aria-pressed',false)
}
function show(index){
 stop();i=(index+shots.length)%shots.length
 const [s,time,title,note]=shots[i]
 $('meta').textContent='0'+(s+1)+'  /  '+time+'　 ·　 '+(i+1)+' / 15'
 document.querySelector('h1').textContent=title
 $('note').textContent=['出航','穿门返回','中场前'][i%3]+'　·　'+note
 for(const name of ['wide','tall'])$(name).src=name+i+'.jpg'
 Array.from($('stages').children).forEach((b,n)=>b.setAttribute('aria-pressed',n===s))
}
function btn(row,name,fn){const b=document.createElement('button');b.textContent=name;b.onclick=()=>fn(b);$(row).append(b)}
;['轨道','晶暴','地幔','日冕','回响'].forEach((x,s)=>btn('stages','0'+(s+1)+' '+x,()=>show(s*3)))
;['入门原声','入门增强','出门原声','出门增强'].forEach((x,k)=>btn('sounds',x,b=>{
 stop();const a=audio=new Audio('cue'+(shots[i][0]*4+k)+'.mp3')
 b.setAttribute('aria-pressed',true);$('status').textContent=x+' …'
 a.onended=()=>{if(audio===a)stop()}
 a.play().catch(()=>{if(audio===a){stop();$('status').textContent='请先解压完整目录'}})
}))
$('prev').onclick=()=>show(i-1);$('next').onclick=()=>show(i+1)
document.onkeydown=e=>{if(e.key==='ArrowLeft')show(i-1);if(e.key==='ArrowRight')show(i+1)}
show(0)
</script></html>""".replace('__ROWS__',json.dumps(rows,ensure_ascii=False)),encoding='utf-8')
