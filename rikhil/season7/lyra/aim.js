// A causal alternative to the standard tracking pilot. Candidate actions
// can change only the bearing. The observer never receives a mode label.
import {clock} from '../kittiwake/clock.js'
import {optimize} from '../kittiwake/index.js'
import {predict} from '../kittiwake/tree.js'
import {gate} from '../selene/watch.js'
import {service} from '../kepler/index.js'
import {z} from '../builds.js'
import tree from '../kittiwake/strict.json' with {type:'json'}

export const menu={
  Keep:null,
  Drift:{lead:.4,stay:.13},
  Short:{lead:.19,stay:.32},
  Net:{lead:.4,stay:.13,net:true},
  Guard:{lead:.4,stay:.13,net:true,risk:.8},
  Blend:{lead:.4,stay:.32,net:true,risk:.3,blend:.55},
  Tree:{lead:.4,stay:.13,net:true,risk:.8,tree:true}
}
function distribution(s,fromTree){
  // A full-rate path has no gaps and the calibrated release offset gives
  // the visible execution time. Infer a distribution when frames coalesce.
  if(s.peak===1){
    const p=new Float64Array(15)
    if(s.c.offset>=2&&s.c.offset<=12)p[s.c.offset-2]=1
    return p
  }
  if(fromTree)return predict(tree.tree,s.context)
  return s.mass.slice(2)
}
export function createAim(base,side,p,model,selector,{level=5,pad=0,gaps=false,caution,forecasts=service}={}){
  if(!p&&!selector)return base
  const edge=z*side/2+pad,timer=clock(),mirror=gate()
  const motion=p?.net||selector?forecasts(model,side):null
  let last,out,target,changes=0,seen=0,wide=false,one=false,blocked=false
  const act=f=>{
    if(!f?.alive)return base(f)
    if(last===f.tick)return out
    last=f.tick
    const a=out=base(f)
    if(blocked)return a
    const s=timer.observe(f)
    if(s.dt===1)one=true
    if(s.dt>2)wide=true
    const finish=v=>out=timer.remember(s,v)
    const b=f.entities.find(q=>!q.self&&q.color===15&&q.radius===34&&q.sides===1)
    if(mirror(f,b)||caution?.(f,b)||f.entities.some(q=>!q.self&&q.color===15&&q.radius===31&&q.sides===4)){
      blocked=true
      return a
    }
    motion?.observe(f)
    if(b){
      seen++
      const x=f.gridX+b.x,y=f.gridY+b.y,h=s.t-target?.t,c=h<=8?.68**h:0
      target={x,y,t:s.t,u:c?c*target.u+(1-c)*(x-target.x)/h:0,v:c?c*target.v+(1-c)*(y-target.y)/h:0}
    }
    const eligible=(!gaps||s.peak>=2)&&(one||wide)&&a.fire&&s.t>=40&&seen>=4&&s.t-target.t<=12&&s.c.points>=4
    const choice=selector?selector(f,s,a,eligible):p
    if(!eligible||!choice)return finish(a)
    const rule={...tree.routes.sampled,lead:choice.lead,stay:choice.stay}
    const weights=distribution(s,choice.tree)
    const forecast=choice.net?motion.proposal(null,choice):{shift:true}
    const r=optimize(rule,s,target,a,edge,weights,forecast,level)
    if(a!==r)changes++
    return finish(r)
  }
  act.usage=()=>changes
  return act
}
