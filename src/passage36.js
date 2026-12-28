import {transit36} from './transit36.js'
// Edges in simulation time. A pause or a delayed network snapshot cannot
// stack repeated booms. Separate charge and exit so the impact stays in sync.
export function edge36(j){
  if(!j.active || j.delta < -1.34 || j.delta>.55)return 0
  return (j.arrival?2:0)+(j.delta<0?1:2)
}
export function passage36(ctx,bus,g,vol,t){
  const j=transit36(g), edge=edge36(j)
  if(bus.passage36===edge)return
  bus.passage36=edge
  if(!edge || !vol || j.delta>.2)return
  const rise=edge%2===1, span=rise?-j.delta:j.arrival?.88:1.28
  if(span<.05)return
  if(!bus.wind36){
    const buf=ctx.createBuffer(2,Math.ceil(ctx.sampleRate*1.5),ctx.sampleRate)
    for(let i=0;i<2;i++){
      const a=buf.getChannelData(i)
      for(let n=0;n<a.length;n++)a[n]=Math.random()*2-1
    }
    bus.wind36=buf
  }
  for(let i=0;i<2;i++){
    const source=i?ctx.createBufferSource():ctx.createOscillator()
    const amp=ctx.createGain(),filter=i?ctx.createBiquadFilter():source
    if(i){
      source.buffer=bus.wind36
      source.connect(filter)
      filter.type='bandpass'
      filter.Q.value=.92
    }
    filter.connect(amp)
    amp.connect(bus.dry)
    const f0=i?(rise?180:3800):(rise?29:136)
    const f1=i?(rise?3200:94):(rise?91:32)
    filter.frequency.setValueAtTime(f0,t)
    filter.frequency.exponentialRampToValueAtTime(f1,t+span*(rise?1:.48))
    const gain=vol*(rise?.042:.133)*(i?.72:1)
    amp.gain.setValueAtTime(.0001,t)
    amp.gain.linearRampToValueAtTime(gain,t+(rise?span*.94:.012))
    amp.gain.exponentialRampToValueAtTime(.0001,t+span)
    source.start(t)
    source.stop(t+span+.01)
  }
}
