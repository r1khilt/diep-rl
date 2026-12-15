import {observe} from '../vtrace/index.js'
import {recognize} from '../pulse/index.js'
import {z,accel} from '../builds.js'
import {rhythm,group} from './fan.js'
import {field} from './field.js'
import {paths,move,fire} from './plan.js'
import {residual} from '../gyre/policy.js'
import {policy as veer} from '../veer/policy.js'
import {createFjord} from '../fjord/index.js'

export const defaults={warm:48,future:10,incoming:.85,own:.7,lead:.35,bias:.3,rate:.56,
 floor:.1,margin:23,inertia:1.2,avoid:3,drift:.75,width:35,protect:.35,block:.8,tie:.035,
 momentum:0,intercept:0,couple:0,aim:1,move:1,gap:305,drive:2.3,attack:.75,slide:.95,turn:56,hold:.8,danger:7}
export function createBreakwater({build,breakwater},side,pilot){
 if(build.tank!==42||build.stats.join()!=='0,7,7,7,7,3,2,0')throw Error('Breakwater requires Tidal stats')
 const p={...defaults,...breakwater},edge=side*z/2,speed=10*accel(build.stats[0])
 if(!Number.isInteger(p.future)||p.future<0||p.future>16)throw Error('Invalid projection horizon')
 const adapt=p.veer?veer(p.veer):null
 const route=p.fjord?createFjord(p.fjord):null
 const watch=observe(edge),confirm=recognize(),clock=rhythm(),bank=field(p.refraction)
 let first,last,action,sample,previous,ax=0,ay=0
 const act=f=>{
   if(!f?.alive)return pilot(f)
   if(f.tick===last)return action
   last=f.tick
   const base=pilot(f),t=f.tick-(first??=f.tick),s=watch(f,t,base),seen=confirm(f,t)
   adapt?.see(f)
   route?.see(f)
   if(!s||!seen||s.lag)return action=base
   const timing=clock(f,s)
   // Compare recent rival acceleration with the expected drag on its body.
   if(previous&&previous.t===t-1){
     ax=.61*ax+.39*(s.vx-.9*previous.vx)
     ay=.61*ay+.39*(s.vy-.9*previous.vy)
   }else ax=ay=0
   const norm=Math.max(.1*speed,Math.hypot(ax,ay))
   s.ax=ax/norm;s.ay=ay/norm
   previous={vx:s.vx,vy:s.vy,t}
   if(t<p.warm||s.d>700){bank.remember(s,base);return action=base}
   const skip=!p.move&&group[t%16]<0
   const rows=bank.project(f,s,timing,p,skip)
   if(skip){bank.remember(s,base);return action=base}
   const near=paths(s,rows.foes,false,p,speed,edge)
   const far=paths(s,rows.allies,true,p,speed,edge)
   const aimed=fire(s,base,rows,far,p,speed,edge,near)
   let motion=p
   if(p.gyre){
     const v=residual(p.gyre,s,near.pressure,far.pressure,f.healthFraction,edge)
     motion={...p,gap:p.gap+v.gap,danger:p.danger*v.avoid,hold:p.hold+v.trust,lateral:v.lateral}
   }
   if(adapt)motion=adapt.adjust(motion,s,near.pressure,far.pressure,edge)
   if(route)motion=route.adjust(motion,f,s,aimed,rows,near,far,edge)
   action=move(s,aimed,near,far,motion,edge)
   bank.remember(s,action)
   if(p.collect)sample={locked:timing.locked,phase:timing.phase,changed:aimed!==base,near:near.pressure,far:far.pressure}
   return action
 }
 if(p.collect)act.pull=()=>{const r=sample;sample=undefined;return r}
 return act
}
