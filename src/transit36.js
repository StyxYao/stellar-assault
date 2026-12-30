// Campaign seconds. These windows are shared by both peers, the camera,
// the scenery and the sound bus. Nothing here advances the collision clock.
export const portals36 = [[78,116],[79,117],[77,115],[80,118],[78,119]]
export const portals37 = [[258,301],[262,307],[255,299],[260,308],[286,324]]
const idle=Object.freeze({active:false,inside:0,flash:0,launch:0,arrival:0,drive:0,aim:0,gate:0,dist:0,
  leg:0,kick44:0,lag:0,surge:0,stretch:0})
export function ease36(v){
  const u=Math.max(0,Math.min(1,v))
  return u*u*(3-2*u)
}
export function campaign37(g){
  return !!g && g.phase==='run' && !g.opts?.mode && !g.opts?.range && !g.opts?.practice &&
    !g.opts?.training && !g.lesson && !g.orbit && !(g.drill>=0) && !g.boss && !g.beyond &&
    !g.entry && !g.witness41 && !g.cross25 && !g.shift25 && Number.isFinite(g.spawnTime) &&
    g.timer<g.spawnTime && !!portals36[g.stage]
}
const pulse=(d,t1,t2)=>ease36(1+d/t1)*ease36(1-d/t2)
export function transit36(g) {
  if(!campaign37(g))return idle
  const stage=g.stage, now=g.timer
  const leg=Number(now>=portals37[stage][0]-14)
  const [inTime,outTime]=(leg?portals37:portals36)[stage], a=now-inTime, b=now-outTime
  if(a < -14 || b>5)return idle
  const arrival=b>-12
  const delta=arrival?b:a
  const flash=pulse(delta,.15,.36)
  const gate=ease36((delta+11)/2)*ease36((.68-delta)/.32)
  const inside=ease36((a+.1)/.2)*ease36((.1-b)/.2)
  const drive=arrival?pulse(delta,1.62,.85):pulse(delta,.68,1.92)
  const aim=Math.max(pulse(a+1.3,11,8),pulse(b+1.3,10,6))
  // A short optical hold followed by a rapid dolly. At the far end inertia
  // catches up after the gate is behind us. Operators retain normal control.
  const lag=arrival ? pulse(delta-.47,.35,1.34) : pulse(delta+.55,.83,.39)
  const surge=arrival ? pulse(delta+.025,.67,.36) : pulse(delta-.105,.31,.81)
  const stretch=arrival ? pulse(delta+.18,1.45,.54) : pulse(delta-.32,.64,1.82)
  // Monotonic passage through z=0. Integrate the accelerating approach
  // instead of multiplying a changing velocity by signed time.
  const speed=arrival?156:182
  const brake=arrival?.22:.135
  const dist=delta>=0 ? -speed*delta : -delta*12.5+(speed-12.5)*brake*(1-Math.exp(delta/brake))
  // Optical catapult leads contact, keeping the original crossing and input clocks.
  const kick44=pulse(delta+.115,.235,.21)
  return {active:true,kick44,inside,flash,drive,gate,aim,delta,arrival,dist,lag,surge,stretch,leg,
    launch:a, exit:b, time:now, stage, progress:Math.max(0,Math.min(1,a/(a-b)))}
}

// Gates are also intercut with three incidents in open space.
export function incident37(j, g) {
  if (!campaign37(g)) return null
  if (j.active) {
    if (j.inside < 0.99) return null
    const index = j.leg * 5 + j.stage
    const t = j.launch
    return { index, t, fade: ease36((t - 0.7) / 2) * ease36((-j.exit - 4) / 3), leg: j.leg }
  }
  const time = g.timer
  const index = time < 60 ? 0 : time < 200 ? 1 : 2
  const t = time - [26, 143, 334][index] - g.stage * 0.61
  if (t < 0 || t > 17) return null
  return {
    index: (index * 3 + g.stage * 2) % 10,
    t,
    fade: ease36(t / 2) * ease36((17 - t) / 2),
    leg: index % 2,
  }
}

// Both sound and image sample this clock. Positive age is the aftermath.
export const peaks39 = [[54,57,54,55,57],[238,241,235,238,254]]
export function spectacle39(g) {
  if (!campaign37(g)) return null
  const leg = +(g.timer > 180), stage = g.stage
  const age = g.timer - peaks39[leg][stage]
  if (Math.abs(age) >= 4.6) return null
  return {leg, stage, age, side:leg ? 1 : -1, fade:ease36((age+4.6)/1.65)*ease36((4.6-age)/2)}
}

// Quiet intervals between the previous events, clear of the mid-stage duel.
export const peaks40 = [[18,18,19,18,19],[135,136,136,137,136],[175,178,176,175,179]]
export function epoch40(g) {
  if (!campaign37(g)) return null
  const stage = g.stage, leg = g.timer < 80 ? 0 : g.timer < 160 ? 1 : 2
  const age = g.timer - peaks40[leg][stage]
  if (Math.abs(age) >= 7) return null
  const side = (leg+stage)%2 ? -1 : 1
  return {stage,leg,side,age,z:-62+age*2.7,fade:ease36((7+age)/2.6)*ease36((7-age)/2.7)}
}
