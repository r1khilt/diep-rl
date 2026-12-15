// Twelve delivered frames ending at the first two-tick mirror decision.
// The camera and public map width are the only inputs. Use coordinates
// along/across the line of sight to remove dependence on compass heading.
import {gauge} from '../knot/gauge.js'
import {z} from '../builds.js'

export const steps=12
export const channels=['body','hp','damage','range','towards','across','away','drift',
  'room','theirRoom','wallAhead','wallAcross','incoming','middle','near','nearest','outgoing',
  'aim','spread','level','known','votes','map','visibility']
const body=f=>f.entities.find(q=>!q.self&&q.color===15&&q.radius===34&&q.sides===1)
const norm=Math.hypot
const pack=x=>Math.round(Math.max(-2,Math.min(2,x))*60)+0
export function encode(prefix,current,side){
  const frames=[...prefix,current],edge=side*z/2,speed=gauge()
  if(!(edge>0)||!Number.isFinite(edge)||frames.length<=steps||frames.length>65||!body(current))
    throw Error('Expected a two-tick mirror history')
  let old,prior,seen=0
  const result=[]
  for(const [i,f] of frames.entries()){
    if(!f.alive||(old&&old.tick+2!==f.tick))throw Error('Unexpected camera gap')
    const b=body(f),reading=speed(f)
    if(b)seen++
    const x=f.gridX,y=f.gridY,tx=x+(b?.x??0),ty=y+(b?.y??0)
    if(i>=frames.length-steps){
      const d=b?Math.max(1,norm(b.x,b.y)):0
      const u=d?b.x/d:0,v=d?b.y/d:0
      const ux=(x-old.gridX)/2,uy=(y-old.gridY)/2
      const dt=prior?f.tick-prior.t:Infinity
      const vx=b&&dt<9?(tx-prior.x)/dt:0,vy=b&&dt<9?(ty-prior.y)/dt:0
      const room=(x,y)=>(edge-Math.max(Math.abs(x),Math.abs(y)))/600
      let shots=0,middle=0,near=0,nearest=700,outgoing=0,aim=0,spread=0
      for(const q of f.entities){
        if(q.self||q.sides!==1||(q.radius!==10&&q.radius!==14))continue
        if(q.color!==15){outgoing++;continue}
        shots++
        middle+=+(q.radius===14)
        const r=norm(q.x,q.y)
        nearest=Math.min(r,nearest)
        near+=+(r<260)
        if(!b)continue
        const a=q.x-b.x,c=q.y-b.y,l=Math.max(1,norm(a,c))
        aim-=(u*a+v*c)/l
        spread+=Math.abs(u*c-v*a)/l
      }
      const known=reading?.accepted>=2
      const values=[+!!b,f.healthFraction,(old.healthFraction-f.healthFraction)*8,
        d/660,(ux*u+uy*v)/8,(uy*u-ux*v)/8,(vx*u+vy*v)/8,(vy*u-vx*v)/8,
        room(x,y),b?room(tx,ty):0,(x*u+y*v)/edge,(y*u-x*v)/edge,
        shots/16,middle/4,near/5,nearest/700,outgoing/16,aim/(shots||1),spread/(shots||1),
        known?reading.level/7:-1,+known,(reading?.n??0)/16,side/6000,seen/(i+1)]
      if(values.length!==channels.length||!values.every(Number.isFinite))throw Error('Invalid Swash measurement')
      result.push(...values.map(pack))
    }
    if(b)prior={x:tx,y:ty,t:f.tick}
    old=f
  }
  return result
}
