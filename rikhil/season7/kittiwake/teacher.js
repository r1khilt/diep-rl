import {duelWorker} from '../../sim/episode.js'
import {rng} from '../../sim/engine.js'
import {receiver,profile} from '../transfer/stress.js'
import {modes} from '../polar/bench.js'
import {release,clock} from './clock.js'
import {Rapid5} from '../sundial/speed.js'
const make=duelWorker()
export const setups={...modes,
  sparse:{transport:{viewTicks:2,inputTicks:2,jitterTicks:2,drop:.26,burst:5}},
  faster:{transport:{viewTicks:1,inputTicks:1,jitterTicks:1,drop:.18,burst:4}},
  slower:{transport:{viewTicks:3,inputTicks:3,jitterTicks:2,drop:.22,burst:6}}}
// A delayed view for the policy, a separately recorded full-rate camera
// for post-hoc labels. No hidden simulator state is used for attribution.
export function probe(mode,seed,seat,limit=640,native=false){
 const p=profile(setups[mode].transport)
 const sim=make({side:4200,seed,...native?{inputTicks:p.inputTicks,jitterTicks:p.jitterTicks,viewTicks:p.viewTicks}:{}},'center',[Rapid5.build,Rapid5.build])
 const draw=rng(seed^(seat?0x3421:0x73ed))
 const up=rng(seed^(seat?0x285a:0x1933))
 const delay=[],out=[],history=[],shots=[]
 let previous
 const timer=clock()
 const peer=receiver(f=>{
   const s=timer.observe(f),angle=(history.length*8%19)*Math.PI*2/19
   const a={fire:true,dx:0,dy:0,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)}
   history.push({t:f.tick,angle,context:s.context,c:s.c,local:s.t,mass:s.mass})
   return timer.remember(s,a)
 },seed,seat,p)
 let frames=sim.observe()
 for(let t=0;t<limit;t++){
   const f=frames[seat]
   if(f?.alive===false)break
   if(f&&f.tick!==previous?.tick){
     const ux=previous?(f.gridX-previous.gridX)/(f.tick-previous.tick):0
     const uy=previous?(f.gridY-previous.gridY)/(f.tick-previous.tick):0
     const q=release(f,ux,uy)
     if(q)shots.push({...q,t:f.tick})
     previous=f
     const due=Math.max(delay.at(-1)?.due??t,t+p.viewTicks+Math.floor(draw()*(2*p.jitterTicks+1))-p.jitterTicks)
     delay.push({f,due})
   }
   let view=null
   while(delay[0]?.due<=t)view=delay.shift().f
   const a=peer.sample(native?f:view,t)
   let send=a
   if(!native){
    const due=Math.max(out.at(-1)?.due??t,t+p.inputTicks+Math.floor(up()*(2*p.jitterTicks+1))-p.jitterTicks)
    out.push({a,due})
    send=null
    while(out[0]?.due<=t){
      const cmd=out.shift().a
      if(!send&&cmd)send=cmd
    }
   }
   frames=sim.step(seat?[null,send]:[send,null])
 }
 const rows=[]
 let i=0
 for(const q of shots){
  while(history[i]&&history[i].t<q.t-16)i++
  const list=[]
  for(let j=i;j<history.length&&history[j].t<=q.t-2;j++){
    const a=history[j],d=a.angle-q.angle
    list.push({a,h:q.t-a.t,err:Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))})
  }
  const hits=list.filter(k=>k.err<.15)
  if(hits.length!==1||q.t<60)continue
  rows.push({group:q.group,winner:hits[0],list})
 }
 return {rows,ticks:frames[seat]?.tick,observed:shots.length,issued:history.length}
}
