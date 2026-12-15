// Estimate the visible speed stat from short tracks of newly observed fan
// circles. A track casts one vote. A longer match replaces its earlier vote.
import {z} from '../builds.js'
import {fan} from '../prismarc/index.js'

const norm=Math.hypot
const clip=x=>Math.min(7,Math.max(0,x))
export function estimate(pixels,ticks,carry=.9){
  // A short-lived velocity component from the first tick is proportional
  // to the cruising speed. Treat the original zero-carry fit as a control.
  const drift=1-.9**ticks
  return ((pixels/z-295*drift)/(ticks+carry*drift)-20)/3
}

export function gauge(carry=.9){
  const mirror=fan()
  const votes=[],active=[]
  let last=-Infinity,enemy,confirmed=false,at,score=null,previous
  function read(){
    if(!votes.length)return null
    const list=votes.map(q=>q.level).sort((a,b)=>a-b)
    const median=list[list.length>>1]
    let w=0,sum=0,accepted=0
    for(const q of votes){
      const weight=Math.min(4,q.dt)**1.5/(1+((q.level-median)/.7)**2)
      if(Math.abs(q.level-median)<1)accepted++
      w+=weight
      sum+=q.level*weight
    }
    return {level:clip(sum/w),accepted,n:votes.length}
  }
  return f=>{
    if(!f?.alive||f.tick<=last)return previous
    const t=f.tick
    last=t
    if(!confirmed&&mirror(f)){confirmed=true;at=t}
    const row=[]
    let body,dirty=false
    for(const v of f.entities){
      if(v.self||v.color!==15||v.sides!==1)continue
      const q={x:f.gridX+v.x,y:f.gridY+v.y,r:v.radius}
      if(v.radius===34)body=q
      else if(v.radius===10||v.radius===14)row.push(q)
    }
    for(let i=active.length-1;i>=0;i--){
      const p=active[i],dt=t-p.t
      if(dt>7){active.splice(i,1);continue}
      let chosen,best=Infinity,level
      for(const q of row){
        if(q.used||q.r!==p.r)continue
        const x=q.x-p.x,y=q.y-p.y
        const along=x*p.u+y*p.v
        if(along<dt*15)continue
        const across=Math.abs(x*p.v-y*p.u)
        if(across>2+3*dt)continue
        const l=estimate(norm(x,y),dt,carry)
        if(l< -1.3||l>8.4)continue
        const error=across/dt+(p.dt?3*Math.abs(l-p.level):.12*Math.abs(l-(score?.level??4)))
        if(error<best){level=l;chosen=q;best=error}
      }
      if(!chosen){active.splice(i,1);continue}
      chosen.used=true
      if(!p.dt){votes.push(p);if(votes.length>48)votes.shift()}
      p.level=level
      p.dt=dt
      dirty=true
    }
    // A new circle is observed near the body position from the preceding
    // tick. Interpolate that position when camera delivery skipped frames.
    if(body){
      const dt=enemy?t-enemy.t:Infinity
      const x=dt<=8?body.x+(enemy.x-body.x)/dt:body.x
      const y=dt<=8?body.y+(enemy.y-body.y)/dt:body.y
      for(const q of row){
        if(q.used)continue
        const dx=q.x-x,dy=q.y-y,r=norm(dx,dy)
        if(q.r===14?r<59||r>70:r<40||r>63)continue
        active.push({...q,t,u:dx/r,v:dy/r,dt:0})
      }
      enemy={...body,t}
    }
    if(dirty)score=read()
    return previous={confirmed,at,...score}
  }
}
