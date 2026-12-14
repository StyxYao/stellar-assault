// Generate a provider-independent dubbing brief from live subtitles. No network calls.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { spoken, radioTimes, all, endings } from '../src/story.js'
const read = file => fs.readFileSync(file,'utf8')
const cinema=read('src/cinema.js'), hud=read('src/hud.js')
const reels=JSON.parse(cinema.split('export const reels = ')[1].split('export const runtime')[0].trim().replaceAll("'",'"').replace(/,\s*]$/m,']'))
const roles={LU:'陆遥，39岁女，塔台中低声区，冷静省气，亲近但有分寸',QI:'零七，25岁男，清亮中音，座舱近讲，短吸气，紧张时压住声音',JIE:'姐姐，32岁女，柔亮有实音，亲密克制，像隔门对弟弟说话',CAP:'舰长，58岁男，低沉微沙，稳健沉着，顾及整船人的情绪'}
const out=[], round=x=>Number(x.toFixed(3))
function add(id,scene,clock,start,end,delay,duration,by,text,note,condition='',event=null) {
  const key=by.includes('零七')?'QI':by.includes('陆遥')?'LU':by.includes('舰长')||by.includes('缄默')?'CAP':'JIE'
  const max=round(end-start-delay-.06)
  assert.ok(text&&duration<=max&&duration>0,id)
  out.push({id,scene,clock,start_s:round(start),end_s:round(end),onset_s:round(start+delay),target_s:duration,max_s:max,speaker:by.trim(),voice_key:key,text,direction:note,condition,event_line:event,filename:'zh-CN/'+id+'.mp3',instructions:'普通话电影对白，干声。'+roles[key]+'。'+note+' 目标约'+duration+'秒，保留自然内停。'})
}
const film=[
[[.26,2.65,'叫呼号像叫住一个熟人。停两拍再告知事实，“走了”低落，藏住劝返。'],[.31,1.72,'接得很轻。“还有人”连读，停一瞬，把决定落在“没”上。']],
[[.08,3.47,'压平读舱压数据。约5.15秒起说“乘员数”，屏息看第二遍，末击后7.1秒孤立一个“零”。'],[.25,2.38,'前半给指令，停半秒，把耳朵凑近，最后的“听”几乎只有气流和齿音。']],
[[.24,2.78,'刚关掉引擎，松气半拍，再试探“还在”。尾音悬住等证实。'],[.33,2.12,'先确认方向，再惊觉范围。“整片”稍放慢，星云沉下去。']],
[[.2,2.98,'劝他别再试。“追过来”有一点笑意，逗号后立刻失去笑意，“关上”短收。'],[.22,2.0,'先像顺口抬杠，“一直”才加力。下定决心，留一口气给下一个动作。']],
[[.11,2.67,'一口气报告解体。只停约120毫秒，把“一次”钉牢，别尖叫。'],[.12,2.18,'搜到目标吐一口气，半拍后转头叫队友。“跟紧我”三字迅速下行。']],
[[.22,2.97,'第一次点数带疑，停约300毫秒，后半越念越轻，“一样”像问自己。'],[.21,3.21,'叫完呼号犹豫约450毫秒。重音放“每一只”，放轻“你”，有歉意。']],
[[.35,2.6,'隔着舰桥玻璃回望。慢过“最后一盏灯”，句尾像灯丝自己暗下去。'],[.34,1.82,'对着一整船人轻声承诺。“我”清楚，“带路”扎实，不煽情。']],
[[.2,2.63,'先按最坏结果报告。静半秒才相信活了下来，“过来了”带一点气笑。'],[.18,2.4,'先稳稳应答，约200毫秒后切回领队语气。“门口”咬清就收。']],
[[.25,2.45,'呼号简短，报表读到“快了”才紧张。“一秒”独立出来，别拖尾。'],[.32,2.28,'像向老友借火。停在“一秒”后，嘴角微提，末尾的笑只让陆遥听见。']],
[[.1,3.62,'贴近舱壁轻说“这次”，等敲击第一组过去再进“换我来”，末击后轻落“敲门”。']]
]
for (const [i,lines] of film.entries()) {
  const [title,a,x,b,y]=reels[i]
  for (const [j,[delay,d,note]] of lines.entries()){
    const start=j?8:4
    add('C'+String(i).padStart(2,'0')+(j?'B':'A'),title,'cut.t',start,start+4,delay,d,j?b:a,j?y:x,note,'cut.i='+i+(i===7?' 且 success=true':''))
  }
}
for (const [id,start,d,by,text,note] of [
 ['C07FA',4,2.25,'陆遥','缄默号的信号断了。','先稳住频道再开口。“断了”落得比预想轻，留足空白，不替对方哀悼。'],
 ['C07FB',8,2.42,'零七','我记得航线。跟着我。','第一句说服自己，停约300毫秒，第二句对幸存者打开声音。']
]) {
  assert.ok(cinema.includes(text))
  add(id,'断桥 · 失联','cut.t',start,start+4,.24,d,by,text,note,'cut.i=7 且 success=false')
}
const directions={
0:[3.66,'起句是熟练指令。句号短停，像突然压低话筒说秘密，“六下”数得准。'],
1:[3.84,'听出童年的暗号，节奏后停约320毫秒。“姐姐”松软，最后六下自己都不敢相信。'],
2:[3.04,'“无人”确认后停约250毫秒。读到日期才慢下来，“明天”不带问号。'],
3:[3.05,'像反复核实过。重读“每扇”，后半把声音压向耳机，平收。'],
4:[2.66,'“别追”急切，到“飞”收住。短停约350毫秒，后半用姐姐教孩子开锁的耐心。'],
5:[3.38,'先脱口而出，停一口气，后半对塔台说，重心从“姐姐”移到“另一头”。'],
6:[2.53,'报失，前半紧凑，黑匣子三个字要穿透引擎底声。末字向下。'],
7:[3.1,'“我的”短暂卡住，阵亡记录连着说完。留约480毫秒死静，再低声补“五份”。'],
8:[3.4,'前两组同速简短对称。句号后慢一档，“都是你”柔下来，给他消化的时间。'],
9:[3.37,'有礼地接入陌生频道。“最后”承重，停约250毫秒才提出请求，尊严保留。'],
10:[2.62,'忍了很久才发问。钟后悬半拍，咬“究竟”，句尾低问，别演成质问。'],
11:[3.23,'录制日志时已知道代价。每过一秒匀速，轻停，“抹去”失去气力，禁止刻意做电音。'],
12:[3.23,'盯着航迹线边算边说。“我们的”意外加重，最后四字紧而清楚。'],
13:[3.18,'像在预演告别。“以后”换气半拍，“五个我”平静讲清，别渲染惊悚。'],
14:[3.33,'约定暗号，“第六下”坚定清楚。停约380毫秒后卸下军人语气，像收工邀家人同行。'],
22:[3.55,'报坐标时还很职业。过句号轻吸，终于两个字带笑，“你了”别拖成哭腔。'],
23:[3.14,'沉着确认后停一拍。第二次叫呼号像叫老战友，把重音放在“我们”。'],
24:[3.73,'一边靠近一边观察。“还亮着”有希望，下一句连说，到“里面”突然放轻。'],
'24D':[3.34,'快速比对仪表。计时器后顿约200毫秒，“整整”两字拉开，“一天”压低。'],
25:[3.31,'回放刚看过的画面。左翼说快，停约230毫秒后谨慎地复述另一个呼号。'],
26:[3.46,'前段像念检测报告。空约300毫秒后换成读陌生留言的声音，“别关灯”特别轻。'],
27:[3.4,'像数着残灯。第一句短收，后半压住惊惧，“我的编号”逐渐变慢。'],
28:[3.83,'杂音后换短气。后一问急着动手验证，重读“合在一起”，尾部小幅上扬。'],
29:[3.57,'第一问贴耳，等回应约230毫秒。“五个”发实，“第六声”像给弟弟提示。'],
30:[3.86,'急报时一气讲到断桥，换很短一口气，“替我们”透出感激，尾段稳住节拍。'],
31:[3.84,'认出航迹后短停。上次飞到这里加快，“我没能回来”忽然放松，像接受了事实。'],
'31F':[3.69,'失联两字收得极短。停约260毫秒，第二句像注视最后一盏灯，“还亮着”保持温度。'],
32:[2.67,'多次目睹，声音发干。咬清“同一秒”，末字轻断，别叹气。'],
33:[3.08,'像临时改写命令。“这一次”后稍等，重读“留”，频道二字缓慢落稳。']
}
const branches={3:'未接回逃生舱',12:'未护送成功',22:'已接回逃生舱',23:'已护送成功',24:'task.done=false','24D':'task.done=true',31:'task.failed=false','31F':'task.failed=true'}
const stages=['晨曦轨道','雷暴星云','破碎地幔','天穹圣域','时间奇点']
for (const [stage,spawnTime] of [461,458,458,454,425].entries()){
 for (const i of [0,3,1,4,2]){
  const original=i<3?3*stage+i:24+stage*2+i-3
  const alt={3:22,12:23,24:'24D',31:'31F'}[original]
  for(const n of (alt?[original,alt]:[original])){
    const g={stage,spawnTime,rescued:n===22,lift:n===23,task:{done:n==='24D',failed:n==='31F'}}
    const [by,text]=spoken(g,i), t=radioTimes(g)[i], [d,note]=directions[n]
    add('R'+String(n).padStart(2,'0'),stages[stage],'game.timer',t,t+4.1,.08,d,by,text,note,'stage='+stage+' 槽'+i+' '+(branches[n]||'常规'),parseInt(n))
  }
 }
}
for(const [i,[id,by,text,d,note]] of [
 ['R15','陆遥',all[15],2.45,'全剧唯一一次抢话。呼号和返航爆发，停约100毫秒，压着气说完异常，末字清楚。'],
 ['R16','零七',all[16],1.92,'视野骤然合拢，声音往前顶。重音在“五条”和“重叠”，一口完成。'],
 ['R17','姐姐',all[17],1.14,'突然近到像坐在身旁。四字连成一口，轻颤只落在“我”，别拖长去。'],
 ['M00','零七','它在把五条航线拉进自己体内！',2.51,'第一眼就明白了。前半快报，强调“拉进”，末三字收紧，震动来自呼吸。'],
 ['M01','姐姐','听仔细。每一层里，都有一个你。',2.41,'贴耳叫停，留约140毫秒。中间连贯，最后一个“你”像当面指认。'],
 ['M02','零七','收到，零七。',1.07,'另一条航线的自己从容应答。收到后只停约120毫秒，呼号带一丝熟悉的笑。']
].entries()){
  assert.ok(hud.includes(text))
  const j=i%3
  add(id,i<3?'时空晶核':'分形畸体','game.warp',[0,2.8,5.5][j],[2.8,5.5,7][j],i<3?[.13,.06,.03][j]:.06,d,by,text,note,'merging='+(i>=3),i<3?15+j:null)
}
for(const [k,[name,by,d,note]] of [
 ['迟到一秒','姐姐',4.06,'先开个很轻的玩笑。停约550毫秒，像终于把门打开，欢迎两个字带笑，回家落平。'],
 ['归航坐标','陆遥',4.26,'先确认信号再敢相信，坐标后呼气半秒。“终于”略哑，后面让笑意进来。'],
 ['领航者','舰长',4.45,'打开全船广播。领航、船队各留一拍，最后四字放宽胸腔，像带着所有人迈步。'],
 ['全员返航','姐姐',5.12,'听见了是私语。停约400毫秒，像点完数才说六下。再停约550毫秒，把“一个也没落下”说给所有人，最后带一点泪中的笑。']
].entries()) add('E'+(18+k),name,'cut.t',8,15,.35,d,by,endings[k],note,'cut.i=9 且 ending.id='+(18+k)+(k===3?' 或影院预览':''),18+k)
assert.equal(out.length,60)
assert.equal(new Set(out.map(r=>r.id)).size,60)
assert.equal(reels[9][4],endings[3])
assert.deepEqual([...new Set(out.map(r=>r.event_line).filter(n=>n!==null))].sort((a,b)=>a-b),Array.from({length:34},(_,i)=>i))
const folder='voice/'
fs.writeFileSync(folder+'lines.jsonl',out.map(r=>JSON.stringify(r)).join('\n')+'\n')
const file=folder+'演绎交接.md'
let guide=read(file).split('\n<!-- takes -->')[0].trimEnd()+'\n\n<!-- takes -->\n'
let prev
for(const r of out){
 if(r.scene!==prev)guide+='\n#### '+r.scene+'\n'
 prev=r.scene
 guide+='\n**'+r.id+'　'+r.speaker+'**　'+r.onset_s.toFixed(2)+' s 入　·　演 '+r.target_s.toFixed(2)+' s　·　最长 '+r.max_s.toFixed(2)+' s　·　'+r.condition+'\n\n> '+r.text+'\n\n'+r.direction+'\n'
}
fs.writeFileSync(file,guide)
console.log('Verified',out.length,'takes, 34 event codes, four voices',Object.fromEntries(Object.keys(roles).map(k=>[k,out.filter(r=>r.voice_key===k).length])))

