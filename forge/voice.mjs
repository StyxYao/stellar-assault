import {detourLines431} from '../src/detour431.js'
import {lines43} from '../src/splice43.js'
import {radio41,title41,witnessCuts41} from '../src/witness41.js'
import { furyOrder } from '../src/fury29.js'
// Offline ADR manifest generated from the exact game branches.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {exchange,radioTimes,callDuration,debriefDelay,riftLines,mergeLines,miniLine,endings,reelFor,cue} from '../src/story.js'
const roles = {
  LU: '陆遥，39岁女，塔台中低音，冷静省气',
  QI: '零七，25岁男，清亮中音，座舱近讲，吸气短',
  SHEN: '沈砚，32岁女，柔亮实音，用科学家的准确和病人的疲惫说话',
  CAP: '缄默号中国籍舰长，58岁男，低沉微沙，稳健沉着',
}
const out = [],
  round = (x) => Number(x.toFixed(3))
// The six knocks land at 4.32–6.78 seconds. Reserve the whole motif.
const takeEnd = (id, end) => /^C(01F?|09E[0-3])A$/.test(id) ? 4.20 : end
function add(id, scene, clock, start, end, delay, duration, by, text, note, condition = '', event = null) {
  const key = by.includes('零七')
    ? 'QI'
    : by.includes('陆遥')
      ? 'LU'
      : by.includes('舰长') || by.includes('缄默')
        ? 'CAP'
        : 'SHEN'
  const max = round(takeEnd(id,end) - start - delay - 0.06)
  assert.ok(text && duration <= max && duration > 0, id)
  out.push({
    id,
    scene,
    clock,
    start_s: round(start),
    end_s: round(end),
    onset_s: round(start + delay),
    target_s: duration,
    max_s: max,
    speaker: by.trim(),
    voice_key: key,
    text,
    direction: note,
    condition,
    event_line: event,
    filename: 'zh-CN/' + id + '.mp3',
    instructions:
      '普通话电影对白，干声。' + roles[key] + '。' + note + ' 目标约' + duration + '秒，保留自然内停。',
  })
}
const chapters=['空站','回声','坠机记录','唯一原件','第七秒']
const mood=['刚收到失踪通报，克制焦灼。','从电流声中辨认对方，第二句比第一句近。','越接近真相，声音越低。','隔着炮火确认一个人的下落。','接受前五次失败，陈述决定时稳住气息。']
const beats=[
 ['失联人数说准，吞下后半口气。','先报家人的岗位，申请起飞时强行稳住。'],
 ['在敲击前收声。轻声，像把耳朵贴在舱壁上。','按三、二、一的顺序轻声复述。爸字几乎脱口而出。'],
 ['六秒稍慢，最后半句让开耳机里的回声。','放慢说得急，辨出第二个人后压低声音。'],
 ['说出体重像在核对工号，镇定中有颤音。','先让对方起身，等秤读数动了才惊呼。'],
 ['裂口二字放慢，后半句说清坐标。','十年咬清，后半句贴近耳麦。'],
 ['同一秒后停半拍，压着震惊核对坠毁地点。','抓住仅存的线索，双唇靠近话筒。'],
 ['把册子交到别人手里之前，最后确认一遍。','放慢语速，给舰长信心。'],
 ['送达像卸下重物，提到父亲时带一点笑意。','先因看见舰队而放松，发现又回到起点时突然压低嗓门。'],
 ['先说自己的动作，停半拍，再说对方也改了。','别急着下结论，像是当面问那个陌生意识。'],
 ['爸字贴近话筒，别喊。在第一下敲击前收声。','缓慢呼气后才回答。']
]
function emit(id,scene,clock,start,end,row,note,when,event=null){
 const delay=end-start<3?.06:.13
 const n=row[1].replace(/[，。！、？……]/gu,'').length
 const duration=round(Math.min(takeEnd(id,end)-start-delay-.09,.24+n/4.9))
 add(id,scene,clock,start,end,delay,duration,...row,note,when,event)
}
for(let i=0;i<10;i++){
 const options=i===9?[0,1,2,3]:i%2?[true,false]:[true]
 for(const v of options){
  const [title,a,x,b,y]=reelFor(i,v,i===9?endings[v]:null)
  const prefix='C'+String(i).padStart(2,'0')+(i===9?'E'+v:v?'':'F')
  const when='cut.i='+i+(i===9?' / ending.id='+(18+v):i%2?' / success='+v:'')
  const note=i===9? [beats[9][0],['时间展开后第一次完整呼气，最后轻声指路。','核完指纹，停半拍，恢复塔台指挥的力度。','沉着，点名像在叫熟人的名字。','前半报人数，回头两字贴近耳麦，最后两个字带着笑意。'][v]]:v?beats[i]:['承认损失，报告还能用的线索。','轻吸一口气，马上说下一步。']
  emit(prefix+'A',title,'cut.t',2.4,i===9?4.2:7.2,[a,x],i===1?beats[1][0]:note[0],when)
  emit(prefix+'B',title,'cut.t',i===9?8:7.2,i===9?14.95:11.95,[b,y],i===1?beats[1][1]:note[1],when)
 }
}
for(let stage=0;stage<5;stage++){
 const g={stage,spawnTime:360}
 for(const i of [0,3,1,4,2]){
  const id=cue(g,i)
  const alt={3:22,12:23,24:'24D',10:'10F',11:'11F',30:'30F',31:'31F'}[id]
  const start=radioTimes(g)[i]
  for(const key of alt?[id,alt]:[id]){
   exchange(g,i,key).forEach((row,k)=>{
    const when='stage='+stage+' / dialogue.key='+key
    const text=row[1]
    const anchor={
      '1B':'核对两台秤，停顿后才意识到没人呼吸。',
      '4A':'先确认身份，报出敲门的人时放轻声音。',
      '7B':'我记得后停一拍。爸，开门四个字几乎用气声。结尾同样的四个字终于能用实音说出口。',
      '10B':'好像正翻到那一页。夜班二字有一点温度。',
      '14B':'不喊。五次和第六次形成停顿，最后带一点笑。',
    }[key+(k?'B':'A')]
    const note=anchor||mood[stage]+(String(key).endsWith('F')?'没有收到回音，向塔台求证。':text.includes('爸')?'说到父亲稍慢，尽量不让同伴听出私情。':text.includes('？')?'留出回答的空隙，尾音别扬得过高。':k?'接住上一句的末词，落实下一步行动。':'先确认现场，再报告异常，别念旁白。')
    emit('R'+key+(k?'B':'A'),chapters[stage],'game.timer',start+k*callDuration,start+(k+1)*callDuration,row,note,when,k?null:parseInt(key))
   })
  }
 }
 for(let j=0;j<(stage===4?3:1);j++)
  emit('D'+stage+j,chapters[stage],'miniClear + seconds',debriefDelay(j),debriefDelay(j)+4.1,miniLine(stage,j),mood[stage]+'爆炸过去，第一口气短，后一句恢复清晰。','stage='+stage+' / group='+j)
}
for(const [n,lines] of [riftLines,mergeLines].entries()){
 const t=[0,2.8,5.5,7]
 lines.forEach((line,i)=>emit((n?'M':'W')+i,'门内','game.warp',t[i],t[i+1],line,['近乎失声，像突然听不到同伴。','一口气给出发现或对策。','爆发后立刻停住。'][i],'merging='+!!n))
}
// Read the exact subtitle literals without instantiating the WebGL renderer.
const cross = fs.readFileSync('src/crossing25.js','utf8').split('const notes = [')[1].split('\n]')[0]
const rows = [...cross.matchAll(/\['[^']+', '([^']+)', '([^']+)'/gu)].map(m=>m.slice(1))
const hud = fs.readFileSync('src/hud.js','utf8')
const lines = key => [...hud.split('const '+key+' = [')[1].split('][i]')[0].matchAll(/'([^']+)'/gu)].map(m=>m[1])
const signals=lines('signal')
for(const list of [rows,signals]) assert.equal(list.length,5)
const directions=[
 ['听字单独说，留出半拍静默，后半句像在确认。','先认出舱，再突然瞥见炮口，立刻加速。','讯号短促，重读交叉。'],
 ['松手后先呼气，再急着确认对方看见了。','看着电流汇拢，声音压低，落在机体二字。','第一拍报蓄能，第二拍给规避指令。'],
 ['先数到五，迟疑后轻声问，重音落在我的。','靠近麦克风，停一口气，张嘴二字压低。','像读仪表，延时两字说清。'],
 ['听见援军稍松口气，确认航道时恢复指挥口吻。','先报位置，喊呼号后把信任交出去。','急但不吼，强调缺口。'],
 ['先报剩余封锁数，听到钟声时突然收声。','两次和一格之间留一拍，像在核对自己的听觉。','前句快，后半句压实别字，立刻收尾。']
]
for(let i=0;i<5;i++){
 const when='stage='+i+' / cinema'
 emit('X'+i,chapters[i],'4.5 - game.cross25',.56,3.94,rows[i],directions[i][0],when)
 emit('B'+i,chapters[i],'7.6 - game.entry',.08,3.61,signals[i].split('　'),directions[i][1],when)
 for(let cycle=0;cycle<3;cycle++){
  const order=furyOrder(i,cycle).split('　')
  if(order.length===1) order.unshift('陆遥')
  emit('T'+i+(cycle?'V'+cycle:''),chapters[i],'2.8 - game.shift25',.04,2.78,order,'前半句确认攻击方式。最后的方位或动作短促清楚。',when+' / optional / furyCycle % 3 = '+cycle)
 }
}
for(const [stage,rows] of radio41.entries()){
 const cuts=witnessCuts41(stage)
 for(const [i,row] of rows.entries())
  emit('S'+stage+i,title41[stage],'9.6 - game.witness41',cuts[i],cuts[i+1],row,stage===1?[
   '前半句是压力读数，接着急喊零七，切断他的进门动作。',
   '让爆声先过。断口后停顿，跟着两次亮光数出两处焊痕，用疑问收尾。',
   '认出自己的手艺，声音忽然放轻。第二句只字落重，让困惑留在句末。'
 ][i]:[
   '先看见异常，压低声线提醒同伴。重音落在方位或数量上。',
   '让开第一下爆裂声，短促吸气，再辨认眼前的变化。',
   '声音跟着残响落下。最后半句留给同伴，不要念成结论。'
  ][i],'stage='+stage+' / witness41 > 0')
}
lines43.forEach(([stage,at,len,who,line],i)=>emit('G43-'+i,'航道现场','game.timer',at,at+len,[who,line],[
 '先按敌炮转向上报，等半拍才发现目标，门轴二字短促落地。',
 '锁爪报得快，门还亮着说清，冲字一口吐出，留给穿门声。',
 '出口在收缩是读数，突然想到后船，后半句抬一度。',
 '殿后两字收住气息，过门就散开逐字落下，稳定全队。',
 '通道塌了轻一点。呼叫时带一口急促呼吸，不要失声。',
 '近讲，先听见喘气，再报左边。挤出来时松口气，不笑。',
 '第一句往下掉，等字突然截住，最后压低声音确认所见。',
 '看到炮口再次发亮立即打断前句，重点放在又。',
 '先说装甲，停一下看表，第二次压重读，别抬高音量。',
 '中弹短促，停一下，残影像问自己，不要喊出来。',
 '看护航灯用指令口吻，后半句读慢，表现推测刚被证实。',
 '半圈说得实，问要不要绕时留一个快速换气。',
 '别转向抢进来，确认锁销归位后才敢降速。',
 '刚好轻读，吸一口气，最后四字贴近话筒，满是疑惑。',
 '在等等后屏息，骨架轻读。',
 '先抢断点火，明确下一座才是目标。',
 '前半句像是隔着舱窗辨认，后半句带着不解。',
 '晨曦站脱口而出，追问时放低声音。',
 '像接到了难以相信的地面报告，午夜两个字说慢。',
 '一瞬失声，随即转为向塔台下令。',
 '行星二字放轻，停半拍，看清破口再提问。',
 '往里落加重。突然想到家，最后一句脱口而出。',
 '压住慌张，午夜稍停，最后一个字咬实。',
][i],'stage='+stage+' / campaign / cinema'))
detourLines431.forEach(([at,len,dir,who,line,note],i)=>emit('D431-'+i,'副门改道','game.timer',at,at+len,[who,line],note,
  'stage=1 / cinema / '+(dir<0?'左侧晶谷':dir>0?'右侧高线':'选路前')))
assert.equal(new Set(out.map(x=>x.id)).size,out.length)
assert.equal(out.length,151+lines43.length+detourLines431.length)
const dir='voice/'
fs.mkdirSync(dir,{recursive:true})
fs.writeFileSync(dir+'lines.jsonl',out.map(x=>JSON.stringify(x)).join('\n')+'\n')
const intro=[
 '# 第七秒 · Alpha 43.2 配音交接',
 '本版默认头像与字幕，无需联网。全表含互斥分支，切勿整表串播。按 voice_key 分配演员，甲乙分别录，保留接话感。相同台词在不同结局单独处理。',
 'C01 和 C09 共用六声敲击，按三、二、一分组。A 句必须在 4.20 秒前结束，留给音效完整的回响。C01 在 7.2 秒接话，C09 在 8 秒接话。C09 的四个结局都保留全员归航，11 秒穿门时语气从紧绷转为放松。',
 'G43 是可操纵的战场通信，按 game.timer 排，倒带只反转画面中的物体，演员保持正向说话。G43-4 和 G43-5 隔着一次短促的呼叫等待，舰长回答前先喘口气。第五关的 G43-13 最后四个字放轻，问句不要读成已经知道答案。',
 'S 为目击镜头，暂停战斗，跳过立即淡出。X 为途中，B 为接敌，T 为可选战术提示。T 按当前狂暴招式三选一，未署名的 T4 由陆遥演绎。双门之间的 R 台词随战斗播放，途中镜头 X 暂停模拟时钟，D 的首组回报留在镜头结束后。跳过镜头取消对应音轨。',
 ...Object.values(roles),
 '数字零七逐字读，六十八公斤自然连读。人名沈砚读 shěn yàn，陆遥读 lù yáo。禁用机器人腔和播音腔。交付单声道 48 kHz 干声母带和同名 MP3，响度约 −18 LUFS，真峰值低于 −2 dBTP。对讲效果在游戏混音时统一做。',
 '游戏计时会暂停或减速。按当前模拟时钟触发，台词本身保持原速。跳过过场立即淡出。射击提示优先于对白。切换存档或重试后丢弃旧队列。支线在一句话中途改变时，以接收第一句时冻结的 dialogue.key 选取整对。',
 'R 是战斗问答，D 是截击后回报，W 是坠入门内，M 是融合。C 是影片，尾缀 F 表示未完成支线。C09 的四个结局只播本次命中项。不要将黑匣子中保存的整数当作音频清单下标。',
 '|编号|场景|起声秒|目标秒|角色|台词|演绎|','|---|---|---|---|---|---|---|']
fs.writeFileSync(dir+'演绎交接.md',[...intro.map((v,i)=>i<intro.length-2?v+'\n':v),...out.map(o=>[o.id,o.scene,o.onset_s,o.target_s,o.speaker,o.text,o.direction].join(' | '))].join('\n')+'\n')
console.log('PASS',out.length,'takes')
