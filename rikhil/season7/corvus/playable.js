import {playable as juno} from '../juno/playable.js'
import {createPentaDetector} from './detect.js'
import {vision,cost,steer} from '../pulsar/path.js'
import {z} from '../builds.js'

export const names=Object.freeze(['Corvus'])
const valid=b=>b?.tank===42&&b.stats?.join()==='0,7,7,7,2,6,4,0'
const response=Object.freeze({gap:120,drive:4,avoid:4,trust:.25,hold:.1,pursue:.8})
export function playable(name,read){
  if(!names.includes(name))throw Error('Unknown Corvus variant')
  const pilot=juno('Juno',read)
  return {build:pilot.build,pilot,corvus:response}
}

// Full-rate movement only. Keep Juno's aim, firing rhythm and ongoing tracking.
// Use the same nominal speed for every detected fan, never a rival's build.
const speed=5
export function createCorvus({build,pilot,corvus:p},side,create){
  if(!valid(build)||!valid(pilot?.build)||!pilot.cinder||pilot.corvus||
     !Number.isFinite(side)||side<=0||!p||Object.keys(p).length!==Object.keys(response).length||
     Object.keys(response).some(k=>p[k]!==response[k]))throw Error('Invalid Corvus deployment')
  const base=create(pilot,side),detect=createPentaDetector(),project=vision(2)
  const edge=side*z/2
  let enemy,prev,out,last,off=false,heat=0,hp=1
  return f=>{
    if(!f?.alive)return base(f)
    if(f.tick===last)return out
    if(last!==undefined&&f.tick!==last+1)off=true
    last=f.tick
    const a=base(f),old=out
    out=a
    if(off||!detect(f))return a
    const x=f.gridX,y=f.gridY,prior=prev
    prev={x,y}
    const foes=project(f,1,speed,.8)
    heat=.95*heat+Math.max(0,hp-f.healthFraction)
    hp=f.healthFraction
    const q=f.entities.find(o=>!o.self&&o.color===15&&o.sides===1&&o.radius===34)
    if(!q||!prior||!a.fire)return a
    const d=Math.hypot(q.x,q.y)
    if(d<64)return a

    // Estimate opponent drift in map coordinates. Reset across lost sightings.
    const nx=q.x/d,ny=q.y/d,ex=x+q.x,ey=y+q.y
    const consecutive=enemy?.tick===last-1
    const vx=consecutive ? .55*enemy.vx+.45*(ex-enemy.x) : 0
    const vy=consecutive ? .55*enemy.vy+.45*(ey-enemy.y) : 0
    enemy={x:ex,y:ey,tick:last,vx,vy}
    // Hold Pulsar's orbit direction fixed. The measured lateral speed supplies
    // both the sign and magnitude of the correction while closing the gap.
    const slide=p.pursue*(nx*vy-ny*vx)
    const s={t:last,x,y,nx,ny,ux:x-prior.x,uy:y-prior.y,d,level:speed,edge,
      heat,last:old,delay:1,hand:-1}
    return out=steer(s,a,{...p,slide,period:Infinity},cost(s,foes))
  }
}
