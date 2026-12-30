import { portals36 } from './transit36.js'
// 无名质量 · 六秒之后。Keep the original numeric tape IDs for old campaign saves.
// Each radio exchange is one call and one immediate reply. The array order is
// historical. Chronological order within a chapter is 0, 3, 1, 4, 2.
const tower = '塔台  /  陆遥', pilot = '零七', physicist = '沈砚', captain = '缄默号  /  舰长'
export const script = [
  [
    [tower, '零七，两只绿舱在发信号。取回指纹。'],
    [pilot, '塔台，空舱怎么多了六十八公斤？'],
    [tower, '晨曦站脱轨了。两侧的炮都瞄着绿舱！'],
  ],[
    [tower, '指纹没收齐。穿过三道金环，先接通站内。'],
    [physicist, '零七，我是沈砚。你爸让我敲的门。'],
    [physicist, '那台机甲是我修的。它在焊死出口！'],
  ],[
    [physicist, '菱标是矿区的回收舰，专捡坠机残骸。'],
    [tower, '五份坠机录音。最后一句，要放吗？'],
    [pilot, '那头巨兽吞了发信器。谁把它引出矿井的？'],
  ],[
    [captain, '缄默号呼叫！紫标是护航队，停火！'],
    [pilot, '舰长，麻烦翻到维修班最后一行。'],
    [tower, '光翼领航机堵住了出口。认得它吗？'],
  ],[
    [tower, '舱号表烧了。先找到失踪舰队，再挨舱核对。'],
    [physicist, '放大钟面。你认得里面的地方吗？'],
    [tower, '找到那台机器了。代号时钟回响。'],
  ],
]
// The fourth cue is played between the two gates, in live combat.
const echoes = [
  [[pilot, '塔台，亚空间里怎么有本站的巡逻机？'],[tower, '门里每六秒呼救一次。连喘气声都一样。']],
  [[pilot, '刚打掉的那架又飞进来了，连弹孔都在。'],[physicist, '六秒一到，扳手又在我手里。地上也有一把。']],
  [[pilot, '那艘船在播我的求救信号。我没呼救啊。'],[physicist, '五架残骸。我刮开了铭牌，都是同一个出厂号。']],
  [[captain, '我看见出口了。门那边也有一艘缄默号。'],[captain, '我还没发灯语。对面怎么就回了？']],
  [[pilot, '一架零七擦过我左翼。塔台，我还有僚机？'],[physicist, '把五段记录叠起来。每响一声，航迹就多一条。']],
]
const answers = [
  [[pilot, '一千二百人。总该有个人接电话吧？'],[tower, '氧气没少。零七，听听舱壁。'],[pilot, '救援艇先退！我去拆炮阵。'],[tower, '机号对上了。可我正看着它们入库。'],[pilot, '把话筒贴上去。爸，听见就敲三下。']],
  [[pilot, '看见金环了。我把天线串起来。'],[pilot, '……他还活着。告诉他，我在路上。'],[pilot, '它也收到了封站令。我开路，你发坐标。'],[tower, '标记弹孔。要是下一架也有呢？'],[pilot, '先别捡。下一轮，数数地上有几把。']],
  [[pilot, '我去截四艘。看看它们捡到了谁。'],[pilot, '别放。我记得。我喊的是……爸，开门。'],[physicist, '有东西在学它的心跳。听，快了半拍。'],[tower, '信号在货舱里。是你的飞行记录仪。'],[pilot, '残骸有五架。为什么一具遗体都没有？']],
  [[pilot, '真机还跟在后面。舰长，别转向，我来拦。'],[captain, '你爸签到了。还替人换了个夜班。'],[pilot, '领航机？第一轮撤离时，我亲眼看着它坠毁的。'],[pilot, '别跟它。带着原件，跟我的尾灯走。'],[tower, '译文是“别出门”。可发送时间还差六秒才到。']],
  [[pilot, '只要人回得来，我陪你们从头点名。'],[pilot, '晨曦站，地幔……等下。它一直在看我？'],[pilot, '五次都栽在这儿。第六次，换我去拆它。'],[tower, '没有。它左翼那道焊疤，跟一号残骸对得上。'],[pilot, '如果它比我们多一个维度……这些都是它的切面？']],
]
const variant = {
  '22': [[tower, '两舱指纹都在。穿过三道金环，接通站内。'],[pilot, '我来接线。听听是谁在敲门。']],
  '23': [[captain, '舱号表已送达。零七，带他们回家。'],[pilot, '收到。先让他们看见第七秒。']],
  '24D': [[tower, '指纹到手。亚空间里的敌机，全挂着本站机号。'],[pilot, '我出发时，它们还在机库里。']],
  '30F': [[tower, '缄默号失联。出口那艘船不答话。'],[pilot, '我留下引路灯。救援艇，沿灯找。']],
  '10F': [[pilot, '塔台，维修班的名单还能找回来吗？'],[tower, '电子档被覆盖了。先把舰长救出来。']],
  '11F': [[tower, '光翼领航机的副本封了出口。救援艇被困！'],[pilot, '它以前带我们回家。这次换我来领航。']],
  '31F': [[tower, '救援艇找到了舰长。原件烧毁了。'],[pilot, '人还活着就好。叫他别再往火里跑了。']],
}
// The clock is only identified as a projection after its destruction.
export const riftLines = [[pilot,'钟碎了……钟声还在！从晶体里传来的？'],[physicist,'波形重合。钟是投影，本体是时空晶体！'],[tower,'晶体在漏！进环，借别的时间线的力量！']]
export const mergeLines = [[pilot,'五个信号……是坠机的那五个我！'],[physicist,'他们还活着。击碎外环，接他们回来！'],[pilot,'这里是零七。全体，跟我回家！']]
export const endingLines = [
  [physicist, '时间展开了。一千二百人全回来了。零七，循着敲声找你爸。'],
  [tower, '舰队出门了。一千二百枚指纹全对上了。零七，带他们靠港。'],
  [captain, '一千二百人，全部归航。现在点名。维修班，听见请回答。'],
  [physicist, '一千二百人，一个没少。零七，回头。你爸来接你了。'],
]
export const endings = endingLines.map(r => r[1])
export const endingNames = ['第七秒','错站','点名','体温']
export const all = [...script.flat().map(r=>r[1]),...riftLines.map(r=>r[1]),...endings,variant[22][0][1],variant[23][0][1]]
export function ending(g) {
  const k = Number(g.route.includes('接回逃生舱')) + 2 * Number(g.route.includes('护送运输舰'))
  return {id:18+k,text:endings[k],name:endingNames[k]}
}
export function cue(g,i) {
  if(i===0 && g.stage===1 && g.rescued)return 22
  if(i===0 && g.stage===4 && g.lift)return 23
  return i>=3 ? 24+g.stage*2+i-3 : g.stage*3+i
}
export function branchKey(g,id) {
  if(id===24 && g.task?.done)return '24D'
  if([10,11,30,31].includes(id) && g.task?.failed)return id+'F'
  return String(id)
}
export function exchange(g,i,key=branchKey(g,cue(g,i))) {
  return variant[key] || [i<3?script[g.stage][i]:echoes[g.stage][i-3],answers[g.stage][i]]
}
export function spoken(g,i) {return exchange(g,i)[0]}
export const interlude=spoken
export function radioTick(g,prev,now,rift=false) {
  if(g.lesson||g.orbit||(!rift&&(g.opts.mode||g.opts.practice||g.boss)))return
  const times=rift?[.13,2.86,5.53]:radioTimes(g)
  times.forEach((at,i)=>{
    if(prev<at&&at<=now){
      const line=rift?15+i:cue(g,i)
      // Freeze this pair at reception. A mid-sentence rescue or loss must
      // not replace one half of an exchange or change the archived variant.
      if(!rift)g.dialogue={stage:g.stage,at,key:branchKey(g,line)}
      g.event('voice',{line})
    }
  })
}
export const omenTime=g=>g.spawnTime*(g.stage===4?.747:.647)
export function firstInterlude(g) {
  const gates = portals36[g.stage]
  // Leave both boost flashes and the exit approach clear of subtitles.
  return g.spawnTime === 360 && gates ? (gates[0] + gates[1]) / 2 - callDuration : g.spawnTime * .31
}
export const radioTimes=g=>[5.5,g.spawnTime*(g.stage===4?.45:.48),g.spawnTime-11,firstInterlude(g),omenTime(g)]
export const callDuration=4.55
// The first mid-flight insert freezes the simulation at miniClear + .72 s.
export const debriefDelay = group => group === 0 ? 1.05 : .65
export function radioPair(g) {
  const times=radioTimes(g)
  for(const i of [2,4,1,3,0]){
    const age=g.timer-times[i]
    if(!Number.isFinite(age)||age<0||age>=callDuration*2)continue
    const active=g.dialogue
    const key=active?.stage===g.stage && Math.abs(active.at-times[i])<.01?active.key:undefined
    return [age%callDuration,exchange(g,i,key)[Number(age>=callDuration)]]
  }
}
const salvage=[
  [tower,'截到封站令。所有靠近星门的船一律击落。'],
  [physicist,'机甲每六秒焊一次。焊缝越叠越厚。'],
  [tower,'地幔下有星环巨兽的巢。听，心跳。'],
  [tower,'领航机也收到了封站令。护航队听它的。'],
  [physicist,'查到封站令的时间戳了。第六秒的最后一帧。'],
  [tower,'信号源在钟面后面。像台机器，没有识别码。'],
  [pilot,'钟声一响，航迹又折回去了。是谁在拨针？'],
]
export const miniLine=(stage,group=0)=>salvage[stage+(stage===4?group:0)]
export const reels=[
  ['空站','陆遥','晨曦站星门故障。撤离舰队失踪，一千二百人。','零七','我爸在维修班。塔台，准我起飞。'],
  ['敲门','陆遥','听。有人在敲。','零七','三、二、一……我爸回家就是这么敲门的。'],
  ['六秒','陆遥','我对过三段录音。每六秒，敲门声就从头开始。','零七','可他听见我了。下一轮，接通那艘船。'],
  ['回话','沈砚','六十八公斤，是我的体重。你能看见我吗？','零七','舱里没人。你站起来试试……秤动了！'],
  ['坠机记录','沈砚','信号穿过一道裂口。另一头是地幔矿区。','零七','那儿封了十年。谁在用我的呼号求救？'],
  ['原件','陆遥','五份记录，同一秒，你死在五个地方。','零七','缄默号有纸质原件。我去接它。'],
  ['护航','舰长','一千二百个名字，连着舱号，都在我手里。','零七','缄默号，跟紧我。进门以后，别跟丢了。'],
  ['签收','舰长','原件送到了。你爸那页，折角是他自己留的。','零七','我看见失踪舰队了。怎么又回到起点了？'],
  ['第七秒','沈砚','我改了敲门的节拍。裂口那边，跟着改了。','零七','它听得懂？它想进来，还是想让我们出去？'],
  ['归航','零七','第七秒。爸，开门。','沈砚',endings[3]],
]
export const failedBridge=['失火','陆遥','舰长获救，名单烧了。只能逐舱核对。','零七','我去找失踪舰队。你们准备接人。']
export const lostReels={
  1:['余音','陆遥','绿舱没收齐。听。','零七','三、二、一……我爸回家就是这么敲门的。'],
  3:['弱信号','沈砚','六十八公斤，是我的体重。听见请回……','零七','断了。还好，她把坐标发出来了。'],
  5:['备份','陆遥','只剩五段坠机录音。乘客名单已被覆盖。','零七','缄默号还留着纸质原件。我去护航。'],
  7:failedBridge
}
export function reelFor(i,success=true,finale=null){
  if(i===9){
    const k=endings.indexOf(finale)
    if(k>=0)return [...reels[9].slice(0,3),['沈砚','陆遥','舰长','沈砚'][k],endings[k]]
  }
  return !success && lostReels[i] || reels[i]
}
