// The same confirmed flight data powers the pause card, the postflight report
// and the archive. These strings are never read from save-game HTML.
import {ending} from './story.js'
export const goals=[
 ['空站','晨曦站撤离舰队在跃迁时失踪。零七的父亲就在这一千二百人中。','靠近两只绿舱，收回全站指纹。'],
 ['回声','星门里，同样的六秒反复发生。父亲敲门的暗号传了出来。','穿过三道金门，接通信号源。'],
 ['坠机记录','沈砚发来的坐标指向封闭矿区。有人在那里用零七的呼号求救。','击破四艘菱标重装舰，追查信号源。'],
 ['唯一原件','时间分叉，电子名单已不可信。缄默号带着唯一的纸质原件。','拦截紫标追兵，保护载有姓名和舱号的运输舰。'],
 ['第七秒','失踪舰队就在门后。沈砚故意少敲了一下，裂口那边却补齐了父亲的暗号。','完美规避两次。突破循环尽头的封锁。'],
]
const result=[
 ['绿舱回收不全。缺少指纹，救援队只能逐个核对乘客。','拿到了全部指纹。还需要舱号，才能接引乘客返回自己的泊位。'],
 ['通信中断前，沈砚传出了地幔坐标。她和其他人困在同样的六秒里。','沈砚还在门里，重量却到了空舱。通信稳定，下一关全队过载预充 40%。'],
 ['重装舰带走了部分记录。电子名单也被改写，去截住载有原件的缄默号。','零七已坠毁五次，电子名单也被覆盖。用缴获的装甲保护纸质原件，运输舰耐久 +1。'],
 ['舰长获救，舱号表烧毁。舰队返航后，救援队得逐舱核对。','舰长送到了全站的姓名和舱号。前往失踪坐标，带舰队离开循环。'],
 ['时间恢复正常。','时间恢复正常。']
]
export const outcome=[
 '零七与失踪舰队穿出星门，一千二百人全数归航。指纹和舱号不全，家属逐船认领。',
 '零七随舰队穿出星门，一千二百人全部归航。指纹匹配成功，塔台正为各船重新分配泊位。',
 '零七带舰队穿出星门，一千二百人全部归航。指纹不全，舰长正照着原件逐舱点名。',
 '零七带舰队穿出星门，一千二百人全部归航。指纹与舱号吻合。父亲在泊位上等他。'
]
export const after=(stage,done)=>result[stage][Number(!!done)]
export const inStory=g=>g && !g.lesson && !g.orbit && !g.opts.mode && !g.opts.practice && !g.opts.range && !(g.drill>=0)
export function card(g,finished=false) {
  if(!inStory(g))return ''
  const j=g.stage, a=g.task
  const [title,before,order]=goals[j]
  const done=!!a?.done, lost=!!a?.failed
  const flags=[j===0?done:g.rescued,j===3?done:g.lift]
  const status=flags.map((ok,k)=>{
    const at=k?3:0
    const state=ok?'ok':j>at||j===at&&(finished||lost)?'miss':'wait'
    const text=state==='ok'?'已回收':state==='miss'?'缺失':j<at?'第 4 关':'待回收'
    return '<span class="'+state+'">'+['指纹','舱号表'][k]+' · '+text+'</span>'
  }).join('')
  const message=finished?(j===4?outcome[ending(g).id-18]:after(j,done)):j===3&&lost?'缄默号失联，舱号表未能送达。救援艇仍在搜寻幸存者。':before
  const target=g.beyond?(g.boss?.crystal?'时钟只是投影。击碎异空间里的时空晶体。':'击破分形外环，释放其余时间线的零七。'):g.boss?['摧毁轨道站炮阵，让救援艇靠近逃生舱。','打掉机甲，接收沈砚的坐标。','击穿巨兽，追踪它吞下的发信器。',lost?'打通出口，掩护救援艇撤离。':'击落光翼战机，打开撤离通道。','击破时钟回响，阻止它复制时间。'][j]:lost?'支线已中断。继续突围，保住救援通道。':done?'支线已完成。穿过拦截区，击破守卫。':order
  return '<section class="rescue"><header><b>0'+(j+1)+'　'+title+'</b>'+status+'</header><div>'+message+'</div>'+(finished?'':'<strong>'+target+'</strong>')+'</section>'
}
