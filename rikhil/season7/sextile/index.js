import {robust} from "./robust.js"
import {rocketLock} from './lock.js'
import {survey} from './observe.js'
import {steer} from './steer.js'
export function createSextile(p,side,pilot){
 const lock=rocketLock(),observe=survey(),planner=p.robust?robust(p.robust,side):steer(p,side)
 let tick,out,changed=false
 const act=f=>{
   if(!f?.alive)return pilot(f)
   if(f.tick===tick)return out
   tick=f.tick
   const a=pilot(f),s=observe(f)
   changed=false
   const seen=p.lock?lock(s):(s.counts.get(p.radius)||0)>=(p.threshold??1)
   if(!seen||!s.body||s.t-s.body.t>(p.stale??0)||!a.fire||p.disrupted&&!s.irregular)return out=a
   if(p.variable&&(!s.irregular||s.regular))return out=a
   out=planner(s,a)
   changed=out.dx!==a.dx||out.dy!==a.dy||out.aimX!==a.aimX||out.aimY!==a.aimY
   return out
 }
 act.changed=()=>changed
 return act
}
