import {observe} from '../vtrace/index.js'
import {recognize} from '../pulse/index.js'
import {z,accel} from '../builds.js'
import {defaults} from '../breakwater/index.js'
import {rhythm,launch,cruise,H,rad} from '../breakwater/fan.js'
import {field} from '../breakwater/field.js'
import {paths,move,fire} from '../breakwater/plan.js'
import {monitor} from './clock.js'

// Local time substitution is confined to the staggered firing decision.
// Navigation and the underlying pilot always use real delivered time.
function retime(s,a,rows,near,far,p,speed,edge,c){
 const g=c.group
 if(g<0||!a.fire||s.d<115||s.d>625)return a
 const phase=launch[g],state={...s,t:phase}
 if(p.scale&&c.n>=16){
   const adjust=h=>p.scale*(c.speed*h+(cruise+c.speed)*(1-.9**(h+1)))
   // Project the incoming positions onto an equivalent nominal launch
   // circle. This changes only this tick's aim scoring, after path costs.
   for(const q of rows.foes)for(let h=2;h<=H;h++){
     const x=q.x[h]-s.ux,y=q.y[h]-s.uy
     const k=adjust(h-2)/Math.max(36,Math.hypot(x,y))
     q.x[h]-=x*k;q.y[h]-=y*k
   }
   state.d-=adjust(Math.max(0,(s.d-65)/26))
 }
 const sign=phase>=8?1:-1
 const flip=p.spin&&sign!==(s.t%16>=8?1:-1)
 // Use the pilot's forward-facing wing as the first trial.
 const d=Math.atan2(a.aimY*540,a.aimX*960)
 const line=Math.atan2(s.ry,s.rx),tilt=sign*g*rad
 const mismatch=Math.abs(Math.atan2(Math.sin(d-line-tilt),Math.cos(d-line-tilt)))
 if(mismatch>.55){
   a={...a,aimX:.55*Math.cos(line+tilt),aimY:.55*960/540*Math.sin(line+tilt)}
 }
 const out=fire(state,a,rows,far,p,speed,edge,near)
 if(!flip)return out
 const angle=Math.atan2(out.aimY*540,out.aimX*960)-2*tilt
 return {...out,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)}
}
export function createAdapt({build,adapt},side,pilot,adjust,plan){
 if(build.tank!==42||build.stats.join()!=='0,7,7,7,7,3,2,0')throw Error('Adapt requires Tidal stats')
 const baseline={...defaults,gap:370,protect:2.6,future:0}
 const changed={...baseline,...adapt,future:0}
 const edge=side*z/2,speed=10*accel(build.stats[0])
 const watch=observe(edge),confirm=recognize(),clock=rhythm(),bank=field(),measure=monitor()
 let first,last,action,sample
 const act=f=>{
   if(!f?.alive)return pilot(f)
   if(f.tick===last)return action
   last=f.tick
   const base=pilot(f),t=f.tick-(first??=f.tick),s=watch(f,t,base),seen=confirm(f,t)
   const c=measure(f,t)
   if(!s||!seen||s.lag)return action=base
   const timing=clock(f,s)
   const altered=!c.nominal||Math.abs(c.scale-1)>(adapt.threshold??1)&&c.n>=20
   let p=altered?changed:baseline
   if(!c.ready||altered&&adapt.fallback||t<p.warm||s.d>700)return action=base
   const rows=bank.project(f,s,timing,p)
   s.ax=s.ay=0
   const near=paths(s,rows.foes,false,p,speed,edge)
   const far=paths(s,rows.allies,true,p,speed,edge)
   if(adjust)p=adjust(f,s,near,far,p)
   let aimed=altered?retime(s,base,rows,near,far,p,speed,edge,c):fire(s,base,rows,far,p,speed,edge,near)
   if(plan?.aim)aimed=plan.aim(f,s,rows,near,far,p,speed,edge,aimed,c)
   if(plan?.steer)return action=plan.steer(f,s,rows,near,far,p,speed,edge,aimed)
   if(adapt.collect)sample={...c,altered,aimed:aimed!==base}
   return action=move(s,aimed,near,far,p,edge)
 }
 if(adapt.collect)act.pull=()=>{const q=sample;sample=undefined;return q}
 return act
}
