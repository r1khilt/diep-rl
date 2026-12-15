// Estimate off-screen motion with the shared entity-attention GRU. Use
// the response only when the camera has identified a Gunner Trapper.
import model from '../undertow2/network.json' with {type:'json'}
import {tracker} from '../undertow2/track.js'
import {compile,position} from '../undertow2/network.js'
import {padding} from '../aster/trajectory.js'
import {optimize} from '../kittiwake/index.js'
import {clock} from '../kittiwake/clock.js'
import {residual} from './adapt.js'

const clamp=(v,r)=>Math.min(r,Math.max(-r,v))
export const settings={
  Cinder:{},
  CinderLearn:{adapt:true},
  CinderLinear:{linear:true},
  CinderFlat:{flat:true},
  CinderEarly:{every:true},
  CinderHidden:{hidden:true},
  CinderMass:{mass:true},
  CinderQuick:{lead:.77},
  CinderLate:{lead:1.2},
  CinderFull:{every:true,adapt:true}
}
export const equip=(pilot,cinder)=>({build:pilot.build,pilot,cinder})
export function createCinder({build,pilot,cinder},side,create){
  if(!Object.hasOwn(settings,cinder)||typeof cinder!=='string'||!Number.isFinite(side)||side<=0||
    build?.tank!==42||pilot?.build?.tank!==42||pilot.cinder||!Array.isArray(build.stats)||
    build.stats.join()!==pilot.build.stats?.join()||
    build.stats.join()!=='0,7,7,7,2,6,4,0')throw Error('Invalid Cinder configuration')
  const {linear,adapt,every,flat,hidden,mass,lead=1}=settings[cinder]
  const base=create(pilot,side),track=tracker(side),timer=clock()
  const net=linear?null:compile(model),online=adapt?residual():null
  const stats={active:0,hidden:0,changed:0,first:null,updates:0}
  let last,out
  const act=f=>{
    if(!f?.alive)return base(f)
    if(f.tick===last)return out
    last=f.tick
    const a=base(f),s=track(f),l=timer.observe(f)
    const finish=v=>out=timer.remember(l,v)
    // Keep the original normalized edge features in the training domain.
    // Only final position clipping uses the enlarged physical boundary.
    const target=flat?s:{...s,edge:s.edge+padding}
    const pred=net?.(s)
    const forecast=h=>pred?position(target,pred,h):{
      x:clamp(s.a+Math.min(30,s.age+h)*s.u,target.edge),
      y:clamp(s.b+Math.min(30,s.age+h)*s.v,target.edge)
    }
    const project=online?online(target,forecast):forecast
    if(online)stats.updates=online.stats().updates
    if(!a.fire||s.kind!=='Gunner'||!every&&s.gaps<2||l.c.points<3||
       hidden&&s.seen||!s.known&&!s.shots.length)return finish(a)
    const b=project(0),d=Math.hypot(b.x-s.x,b.y-s.y)
    if(d<120||d>1320)return finish(a)
    stats.first??=l.t
    stats.active++
    if(!s.seen)stats.hidden++
    const weights=l.mass.slice(2)
    if(!mass&&!l.irregular&&l.c.offset>=2&&l.c.offset<=16){
      weights.fill(0)
      weights[l.c.offset-2]=1
      if(l.half&&l.c.offset<16)weights[l.c.offset-1]=1
    }
    const p={spin:0,stay:.06,min:.045,noise:s.seen?1.2:2.6,center:1.55,lead:1}
    const q=optimize(p,l,{...b,t:l.t,u:0,v:0},a,target.edge,weights,{project:h=>project(h*lead),shift:true},2)
    if(q!==a)stats.changed++
    return finish(q)
  }
  act.sample=()=>({...stats})
  return act
}
