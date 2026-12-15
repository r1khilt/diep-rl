// Each option lasts for at least 64 game ticks. A choice uses only visible
// observations and the unmodified command of the frozen pilot at this tick.
import {camera,observe,dim,width,token,capacity} from '../kepler/vision.js'
import {createAim,menu} from './aim.js'

export const options=['Keep','Short','Net','Blend','Tree']
export const size=5,interval=64,spacing=6
export const body=dim+14+15+7+options.length,columns=body+token*capacity
export const info={options,size,interval,spacing,body,columns,token,capacity}
const clip=x=>Math.max(-2,Math.min(2,x))
const pack=x=>Math.round(clip(x)*60)

export function context(q,s,a,action){
  const {X,nx,ny}=q
  const theta=Math.atan2(a.aimY*540,a.aimX*960)-Math.atan2(ny,nx)
  const more=[Math.sin(theta),Math.cos(theta),nx*a.dx+ny*a.dy,nx*a.dy-ny*a.dx,
    s.t/500,s.c.points/15,Math.min(s.matches/20,1)]
  const history=options.map((_,j)=>+(action===j))
  const state=[...X.slice(0,dim),...s.context,...s.mass.slice(2),...more,...history,...X.slice(dim)]
  if(X.length!==width||state.length!==columns||!state.every(Number.isFinite))throw Error('Bad Lyra observation')
  return Int8Array.from(state,pack)
}

export function controller(base,side,model,decide){
  const track=observe(side),buffer=[]
  let active=0,count=0,changed=0,next=0,prior=-Infinity
  const act=createAim(base,side,null,model,(f,s,a,eligible)=>{
    const q=track(camera(f))
    if(!q)return null
    if(s.t-prior>20)buffer.length=0
    prior=s.t
    // Require evidence of uneven delivery before changing anything. Avoid
    // identifying a regular two-tick stream as irregular on its own.
    if(s.peak<2)return null
    const ready=eligible&&s.t>=next
    if(ready||!buffer.length||s.t-buffer.at(-1).t>=spacing){
      const v=context(q,s,a,active)
      if(ready){
        const rows=buffer.filter(r=>s.t-r.t>=spacing).slice(1-size).map(r=>r.v)
        rows.push(v)
        const choice=decide(rows,count,s.t,active)
        if(!Number.isInteger(choice)||choice<0||choice>=options.length)throw Error('Invalid Lyra action')
        if(choice!==active)changed++
        active=choice
        next=s.t+interval
        count++
      }
      if(!buffer.length||s.t-buffer.at(-1).t>=spacing){
        buffer.push({t:s.t,v})
        if(buffer.length>size)buffer.shift()
      }
    }
    return menu[options[active]]
  })
  act.stats=()=>({count,changed,active,changes:act.usage()})
  return act
}
