import {accel,z} from '../builds.js'
import {padding} from '../aster/trajectory.js'

const clip=(v,r)=>Math.min(r,Math.max(-r,v))
const thrust=accel(0)
const length=8
function inner(a,b){
  let s=0
  for(let j=0;j<length;j++)s+=a[j]*b[j]
  return s
}

// A small, regularized multivariate correction to the queue simulation.
// Share x and y coefficients. Learn only when the actual source tick is
// seen, never by interpolation at the end of a camera gap.
function corrections(){
  const w=new Float64Array(length),u=w.slice()
  const matrix=Array.from({length},(_,j)=>{
    const r=new Float64Array(length)
    r[j]=.25
    return r
  })
  const learn=(x,y)=>{
    for(let i=0;i<length;i++)u[i]=inner(x,matrix[i])
    const d=.994+inner(x,u),diff=clip(y-inner(x,w),1.4)
    for(let i=0;i<length;i++){
      const k=u[i]/d
      w[i]+=k*diff
      for(let j=0;j<length;j++)matrix[i][j]=(matrix[i][j]-k*u[j])/.994
    }
  }
  return {learn,value:x=>clip(inner(w,x),1)}
}

export function advance(s,edge,commands,delay,h=delay){
  let {x,y,ux:u,uy:v}=s
  let index=-1
  for(let j=1;j<=h;j++){
    const sent=s.t+j-delay-1
    while(index+1<commands.length&&commands[index+1].t<=sent)index++
    const q=commands[index]
    u=.9*u+thrust*(q?.dx??0)
    v=.9*v+thrust*(q?.dy??0)
    x=clip(x+u,edge)
    y=clip(y+v,edge)
  }
  return {x,y,u,v}
}

export function transit(side){
  if(!Number.isFinite(side)||side<=0)throw Error('Invalid Cassini arena')
  const edge=side*z/2+padding
  const pending=[],history=[],fit=corrections()
  let prev,last,updates=0
  const observe=(s,delay)=>{
    if(!Number.isSafeInteger(delay)||delay<1||delay>16||
      !Number.isSafeInteger(s.t)||s.t<=last)throw Error('Unordered Cassini observation')
    last=s.t
    for(let i=pending.length-1;i>=0;i--){
      const {t,x,y,fx,fy}=pending[i]
      if(t>last)continue
      pending.splice(i,1)
      if(t!==last)continue
      fit.learn(fx,(s.x-x)/8)
      fit.learn(fy,(s.y-y)/8)
      updates++
    }
    const newest=history.at(-1)
    const estimate=h=>{
      const p=advance(s,edge,history,delay,h)
      const axis=(x,u,v,z,r,a,k,b)=>[u/6,clip((u-v)/2,2),clip((z-x-h*u)/14,2),
        r/6,a,k,b,Math.sign(z)*Math.max(0,1-(edge-Math.abs(z))/35)]
      const fx=axis(s.x,s.ux,prev?.ux??s.ux,p.x,p.u,newest?.dx??0,newest?.ax??0,history.at(-2)?.dx??0)
      const fy=axis(s.y,s.uy,prev?.uy??s.uy,p.y,p.v,newest?.dy??0,newest?.ay??0,history.at(-2)?.dy??0)
      const dx=8*fit.value(fx),dy=8*fit.value(fy)
      return {...p,fx,fy,dx,dy}
    }
    const horizon=s.half?Math.min(16,2*Math.round((delay+.5)/2)):delay
    const at=estimate(horizon)
    pending.push({t:s.t+horizon,x:at.x,y:at.y,fx:at.fx,fy:at.fy})
    const p=horizon===delay?at:estimate(delay)
    prev={ux:s.ux,uy:s.uy}
    const corrected=(q,h)=>({x:clip(q.x+q.dx,edge),y:clip(q.y+q.dy,edge),
      u:q.u+q.dx/h,v:q.v+q.dy/h})
    return {edge,delay,horizon,raw:p,adjusted:corrected(p,delay),measured:at,
      forecast:corrected(at,horizon),updates}
  }
  const remember=(s,a)=>{
    if(s.t!==last||last===history.at(-1)?.t)throw Error('Unexpected Cassini action')
    const n=Math.hypot(a.dx,a.dy)||1
    const angle=Math.atan2(a.aimY*540,a.aimX*960)
    history.push({t:s.t,dx:a.dx/n,dy:a.dy/n,ax:a.fire?Math.cos(angle):0,ay:a.fire?Math.sin(angle):0})
    while(history.length>1&&history[1].t<=s.t-20)history.shift()
    return a
  }
  return {observe,remember,usage:()=>({updates,pending:pending.length,history:history.length})}
}
