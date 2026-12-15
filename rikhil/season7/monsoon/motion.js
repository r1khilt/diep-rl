// All features live in a local coordinate frame. The positive first axis
// points from us to the opponent and the second axis runs counterclockwise.
import {z} from '../builds.js'

export const horizons=[4,8,12,16,20,24,28,32,40,48,56]
export const past=[2,4,8,12,18,26,38]
export const width=8+5*past.length
export const odd=[2,4,7,...past.flatMap((v,i)=>[9+i*5,11+i*5])]
const clip=(x,n=2)=>Math.max(-n,Math.min(n,x))
export function projected(f){
  const out=[f.tick,f.gridX,f.gridY],body=f.entities.find(o=>!o.self&&o.color===15&&o.sides===1&&o.radius===34)
  if(body)out.push(body.x,body.y)
  return out
}
export function history(side){
  const edge=z*side/2
  const frames=new Map()
  let prior
  return row=>{
    const [t,x,y,u,v]=row
    if(prior!==undefined&&t<=prior)throw Error('Expected increasing source time')
    prior=t
    for(const k of frames.keys()){
      if(k>=t-38)break
      frames.delete(k)
    }
    frames.set(t,row)
    if(row.length!==5)return
    const d=Math.hypot(u,v)
    if(d<1)return
    const nx=u/d,ny=v/d,a=x+u,b=y+v,axis=(x,y)=>[x*nx+y*ny,y*nx-x*ny]
    // Signed wall proximity increases near the boundary. Both the
    // opponent's orientation to a wall and our own can matter.
    const wall=(x,y)=>axis(clip(x/edge,1)**5,clip(y/edge,1)**5)
    const X=[d/620,...axis(a/edge,b/edge),...wall(a,b),edge/900,...wall(x,y)]
    for(const dt of past){
      const p=frames.get(t-dt)
      if(p?.length===5){
        const r=1/(dt*8)
        X.push(...axis((a-p[1]-p[3])*r,(b-p[2]-p[4])*r),...axis((x-p[1])*r,(y-p[2])*r),1)
      }else X.push(0,0,0,0,0)
    }
    return {t,a,b,d,nx,ny,X:X.map(x=>clip(x))}
  }
}
