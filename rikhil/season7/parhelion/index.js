// Speed-seven Spread Shot with a separate response to observed camera gaps.
// Full-rate frames still go through the original Azimuth Linear controller.
import {playable as azimuth} from '../meridian/azimuth/playable.js'
import {response} from '../meridian/azimuth/response.js'
import {gauge} from '../knot/gauge.js'
import {gate} from '../selene/watch.js'
import {clock} from '../kittiwake/clock.js'
import {optimize} from '../kittiwake/index.js'
import {cost,vision} from '../pulsar/path.js'
import {dirs} from '../breakwater/plan.js'
import {padding} from '../aster/trajectory.js'
import {z} from '../builds.js'

const clip=(v,r=1)=>Math.min(r,Math.max(-r,v))
const defaults={start:160,rest:30,hp:.55,drive:2,gap:255,across:2,avoid:8,trust:1,discount:.78,
  timing:'clock',lead:.72,center:1.45,stay:.08,offset:0}
const choices={
  Parhelion:{},ParhelionMove:{timing:'none'},ParhelionAim:{drive:0},
  ParhelionFar:{gap:445,drive:3,avoid:13,across:.8,trust:1.4},ParhelionFast:{start:66,rest:15,hp:.4,drive:3.2,gap:180,across:2.8},
  ParhelionShort:{lead:.28},ParhelionLong:{lead:1.16},ParhelionMass:{timing:'mass'},
  ParhelionPlus:{offset:1},ParhelionMinus:{offset:-1},ParhelionCenter:{lead:0,center:2.5},
  ParhelionStill:{across:0},ParhelionTrail:{across:-1.7},ParhelionCoast:{avoid:16,hp:.38,rest:16},
  ParhelionCover:{discount:0},ParhelionLearn:{learn:true}
}
export const names=Object.freeze(Object.keys(choices))
export function playable(id,read){
  if(!names.includes(id))throw Error('Unknown Parhelion strategy')
  const pilot=azimuth('AzimuthLinear',read)
  return {build:pilot.build,pilot,parhelion:id}
}
export function steering(p,s,a,foes){
  const {d,nx,ny,x,y,ux,uy,heat,last,edge,lateral}=s
  const risk=cost(s,foes),advance=p.drive*clip((d-p.gap)/155),across=p.across*lateral
  const u=nx*advance-ny*across+p.trust*a.dx,v=ny*advance+nx*across+p.trust*a.dy
  let best=-Infinity,choice
  for(const [i,q] of dirs.entries()){
    const margin=edge-Math.max(Math.abs(x+ux*8+q.x*75),Math.abs(y+uy*8+q.y*75))
    const score=u*q.x+v*q.y-p.avoid*(1+3*heat)*risk[i]
      +.25*(q.dx===last.dx&&q.dy===last.dy)-Math.max(0,45-margin)/40
    if(score>best){choice=q;best=score}
  }
  return a.dx===choice.dx&&a.dy===choice.dy?a:{...a,dx:choice.dx,dy:choice.dy}
}
export function timing(l,p){
  const weights=l.mass.slice(2)
  if(!l.half||p.timing==='mass')return weights
  const h=clip(l.c.offset+p.offset,15)
  if(h<2)return weights
  weights.fill(0)
  weights[h-2]=weights[h-1]=1
  return weights
}
export function create({build,pilot,parhelion},side,factory){
  if(!names.includes(parhelion)||!Number.isFinite(side)||side<=0||
    build?.tank!==42||build.stats?.join()!=='0,7,7,7,7,2,1,2'||
    pilot?.build?.tank!==42||pilot.azimuth!=='AzimuthLinear'||pilot.parhelion||
    pilot.build.stats?.join()!==build.stats.join())throw Error('Invalid Parhelion deployment')
  const base=factory(pilot,side),p={...defaults,...choices[parhelion]}
  const timer=clock(),speed=gauge(),identify=gate(),project=vision(7)
  const fit=p.learn?response(9):null
  const edge=side*z/2+padding
  const stats={gapped:0,recognized:0,steered:0,aimed:0,level:null,offset:null}
  let last,out,body,hp=1,heat=0,hit=-Infinity,level
  const act=f=>{
    if(!f?.alive)return base(f)
    if(f.tick===last)return out
    last=f.tick
    const prev=out,a=base(f),l=timer.observe(f),{t,dt,x,y,ux,uy}=l
    const finish=b=>out=timer.remember(l,b)
    const damage=Math.max(0,hp-f.healthFraction)
    if(damage>.005)hit=t
    hp=f.healthFraction
    heat=.976**dt*heat+damage
    if(l.peak<=1)return finish(a)
    stats.gapped++
    const b=f.entities.find(q=>!q.self&&q.color===15&&q.sides===1&&q.radius===34)
    const recognized=identify(f,b)
    if(level===undefined){
      const g=speed(f)
      if(g.accepted>=4&&2*g.accepted>=g.n)level=stats.level=g.level
    }
    if(!recognized)return finish(a)
    stats.recognized++
    stats.offset=l.c.offset
    const foes=project(f,dt||1,level??4,p.discount)
    if(!b||!a.fire||!prev)return finish(a)
    const X=x+b.x,Y=y+b.y,h=t-body?.t,k=h>=1&&h<=9?.55**h:0
    fit?.see(t,X,Y)
    const u=k?k*body.u+(1-k)*(X-body.x)/h:0
    const v=k?k*body.v+(1-k)*(Y-body.y)/h:0
    body={x:X,y:Y,u,v,t}
    const d=Math.hypot(b.x,b.y)
    if(!k||d<65)return finish(a)
    const nx=b.x/d,ny=b.y/d
    let lateral=(nx*v-ny*u)/5
    if(fit){
      const radial=(nx*u+ny*v)/5
      const features=[1,lateral,radial,(nx*uy-ny*ux)/5,lateral*radial,
        Math.sign(lateral),lateral*clip(d/650),nx*a.dy-ny*a.dx,heat]
      const pred=fit.predict({x:X,y:Y,nx,ny,scale:150,end:t+30,z:features,base:.5*lateral})
      const trust=Math.min(1,fit.stats().count/30)
      lateral=(1-trust)*lateral+2*trust*clip(pred)
    }
    let move=a
    if(p.drive&&t>=p.start&&t-hit>=p.rest&&hp>=p.hp){
      const delay=Math.max(1,Math.min(14,Math.round((l.irregular?l.mean:l.c.offset)-1)))
      const s={d,nx,ny,x,y,ux,uy,heat,last:prev,edge,lateral,delay}
      move=steering(p,s,a,foes)
      if(move!==a)stats.steered++
    }
    if(p.timing==='none'||l.c.points<3||t<40)return finish(move)
    const target=optimize({min:.04,noise:1.9,spin:0,stay:p.stay,lead:p.lead,center:p.center},
      l,body,move,edge,timing(l,p),{shift:true},7)
    if(target!==move)stats.aimed++
    return finish(target)
  }
  act.sample=()=>({...stats})
  return act
}
