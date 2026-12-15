import {createHarbor} from '../../harbor/index.js'
import {z} from '../../builds.js'

const dirs=Array.from({length:8},(_,i)=>{
  const dx=Math.round(Math.cos(i*Math.PI/4))||0,dy=Math.round(Math.sin(i*Math.PI/4))||0
  const n=Math.hypot(dx,dy)
  return {dx,dy,x:dx/n,y:dy/n}
})

// Reprioritize the two active barrels against nearby minions. Keep the
// strict Harbor camera gate for timing and Factory recognition.
export function createFactory(weights,side,pilot){
  const settings=weights.jetty?.factory
  if(!settings)return pilot
  const harbor={min:1,range:140,...settings,onTimeOnly:true}
  const {cut,swerve=0,period=9}=settings
  if(cut===undefined)return createHarbor({build:weights.build,harbor},side,pilot)

  // A fleeing Factory can outrun Squall. Aim the chase across its path
  // instead of following it down a wall. All coordinates use camera pixels.
  const edge=side*z/2
  const clip=x=>Math.max(-edge,Math.min(edge,x))
  let ordinary,prev,vx=0,vy=0,last,action
  const track=createHarbor({build:weights.build,harbor:{...harbor,feint:.01}},side,f=>ordinary=pilot(f))
  return f=>{
    if(!f?.alive)return track(f)
    if(f.tick===last)return action
    last=f.tick
    action=track(f)
    const box=f.entities.find(o=>o.color===15&&!o.self&&o.sides===4&&o.radius===31)
    if(!box)return action
    const x=box.x+f.gridX,y=box.y+f.gridY
    if(prev&&last-prev.tick===1){
      vx=.63*vx+.37*(x-prev.x)
      vy=.63*vy+.37*(y-prev.y)
    }else vx=vy=0
    prev={tick:last,x,y}
    // The required feint above creates a new command only for an on-time
    // visible Factory with a minion. All other frames keep the base object.
    if(action===ordinary)return action
    const a=clip(x+vx*cut)-f.gridX,b=clip(y+vy*cut)-f.gridY
    const spin=Math.floor(last/period)%2?swerve:-swerve
    const score=q=>q.x*(a-b*spin)+q.y*(b+a*spin)
    const {dx,dy}=dirs.reduce((p,q)=>score(q)>score(p)?q:p)
    return action={...action,dx,dy}
  }
}
