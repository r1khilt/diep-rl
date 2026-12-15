import {createLumen} from '../lumen/index.js'
import {compile} from './network.js'
import {camera,observe,horizons} from './vision.js'

// Interpolate average velocity, with a separate estimate of the expected
// lateral error. The anchor is the last visible body location, even when
// part of the displacement has already happened off camera.
export function predict(q,values,h){
  const t=Math.max(0,Math.min(h,horizons.at(-1)))
  let j=1
  while(j<horizons.length-1&&horizons[j]<t)j++
  const w=Math.max(0,(t-horizons[j-1])/(horizons[j]-horizons[j-1]))
  const at=k=>(t+q.age)*8*((1-w)*values[3*j-3+k]+w*values[3*j+k])
  const along=at(0),lateral=at(1)
  return {x:q.a+q.nx*along-q.ny*lateral,y:q.b+q.ny*along+q.nx*lateral,uncertainty:at(2)}
}
function proposal(current,values,trust,penalty){
  if(!current)return {shift:true}
  const project=(h,base)=>{
    const g=predict(current,values,h),mix=trust/(1+penalty*(g.uncertainty/55)**2)
    return {x:base.x+mix*(g.x-base.x),y:base.y+mix*(g.y-base.y)}
  }
  return {shift:true,project}
}
function validate(models,blend,risk){
  if(!Number.isFinite(blend)||blend<0||blend>1||!Number.isFinite(risk)||risk<0||risk>4||
    !Array.isArray(models)||models.length<1||models.length>3)throw Error('Invalid Kepler forecast')
}
function evaluate(net,current,values){
  values.fill(0)
  for(const step of net){
    const out=step(current.X,current.reset)
    for(let i=0;i<out.length;i++)values[i]+=out[i]/net.length
  }
}
export function service({mode,models,blend=1,risk=0},side){
  validate(models,blend,risk)
  const enc=observe(side),net=models.map(w=>compile(mode,w)),values=new Float64Array(3*horizons.length)
  let current
  return {
    observe(f){
      current=enc(camera(f))
      if(!current)return
      evaluate(net,current,values)
    },
    proposal(_offset,options){
      return proposal(current,values,options?.blend??blend,options?.risk??risk)
    }
  }
}

// One instance per duel, shared only by readers of the same camera.
// Encode the camera once per tick. A reader may stop permanently. Each
// recurrent state is needed only when an eligible correction asks for it.
// Vision resets after 32 observations or a long loss of sight, so the
// queue never exceeds a training unroll, regardless of game length.
export function shared(side){
  const enc=observe(side),groups=new Map()
  const stats={encoded:0,requests:0,steps:0,skipped:0,maximum:0}
  let last,frame,current
  function build({mode,models,blend=1,risk=0},size){
    validate(models,blend,risk)
    if(size!==side)throw Error('Expected one arena per camera')
    let state=groups.get(models)
    if(!state){
      state={mode,net:models.map(w=>compile(mode,w)),values:new Float64Array(3*horizons.length),queue:[]}
      groups.set(models,state)
    }
    if(state.mode!==mode)throw Error('Conflicting models for a shared forecast')
    const {net,values,queue}=state
    let observed
    return {
      observe(f){
        if(f.tick!==last){
          current=enc(camera(f))
          last=f.tick
          frame=f
          stats.encoded++
        }else if(frame!==f)throw Error('Expected the same camera object')
        observed=last
        if(last===state.last)return
        state.last=last
        if(!current||current.reset){
          stats.skipped+=queue.length
          queue.length=0
        }
        if(current){
          queue.push(current)
          stats.maximum=Math.max(stats.maximum,queue.length)
        }
      },
      proposal(_offset,options){
        if(last===undefined||last!==observed||last!==state.last)throw Error('Stale forecast request')
        stats.requests++
        for(const step of queue)evaluate(net,step,values)
        stats.steps+=queue.length
        queue.length=0
        return proposal(current,values,options?.blend??blend,options?.risk??risk)
      }
    }
  }
  build.stats=()=>({...stats,groups:groups.size})
  return build
}
export function createKepler({build,pilot,kepler},side,create){
  if(!kepler||typeof kepler!=='object'||Array.isArray(kepler)||pilot?.kepler||
    Object.keys(kepler).some(k=>!['mode','models','blend','risk','rule'].includes(k)))
    throw Error('Invalid Kepler checkpoint')
  const {rule={}}=kepler
  if(rule.motion!==undefined||rule.shift===false)throw Error('Incompatible Kepler rule')
  return createLumen({build,pilot,lumen:rule},side,create,service(kepler,side))
}
export const equip=(pilot,model,options={})=>({build:pilot.build,pilot,kepler:{...model,...options}})
