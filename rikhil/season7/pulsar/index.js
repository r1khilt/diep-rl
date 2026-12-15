import {gauge} from '../knot/gauge.js'
import {z} from '../builds.js'
import {clock} from '../kittiwake/clock.js'
import {vision,cost,steer,clip} from './path.js'

export const defaults={start:440,level:4.4,health:.60,rest:45,gap:312,drive:2.2,slide:1.4,
  track:true,trust:1,avoid:5.8,hold:.52,period:65,discount:.72,irregular:false}
export const options={
  Guard:{},Late:{start:900},Early:{start:200},
  Pocket:{gap:200,drive:3.6,avoid:4.3,health:.5},Chase:{gap:150,drive:4.3,avoid:2,health:.5,trust:.7,slide:.55},
  Orbit:{track:false,period:88,gap:300,slide:2.7,drive:2.4},
  Nudge:{drive:1.6,slide:.55,trust:1.6,avoid:7.5,health:.52},
  Uncovered:{discount:0},Open:{discount:.9,avoid:9.4,health:.73},Every:{irregular:true}
}
const valid=b=>b?.tank===42&&b.stats?.join()==='0,7,7,7,2,6,4,0'
export const equip=(pilot,rule)=>({build:pilot.build,pilot,pulsar:rule})
export function parse(rule){
  if(!rule||Array.isArray(rule)||typeof rule!=='object'||Object.keys(rule).some(k=>!Object.hasOwn(defaults,k)))
    throw Error('Invalid Pulsar rule')
  const p={...defaults,...rule}
  if(!['start','rest','period'].every(k=>Number.isSafeInteger(p[k])&&p[k]>=0&&p[k]<=1500)||p.period===0||
    !['track','irregular'].every(k=>typeof p[k]==='boolean')||
    !['discount','health'].every(k=>Number.isFinite(p[k])&&p[k]>=0&&p[k]<=1)||
    !['level','drive','slide','trust','avoid','hold','gap'].every(k=>Number.isFinite(p[k])&&p[k]>=0&&p[k]<=1000)||
    p.level>7)throw Error('Invalid Pulsar parameters')
  return p
}
export function createPulsar({build,pilot,pulsar},side,create){
  if(!valid(build)||!valid(pilot?.build)||pilot.pulsar||!Number.isFinite(side)||side<=0)
    throw Error('Expected a speed-two pilot for Pulsar')
  return createPressure(create(pilot,side),side,parse(pulsar))
}
export function createPressure(base,side,p,log){
  const sensor=gauge(),timer=clock(),project=vision(2),edge=side*z/2
  let first,last,out,level,hand,hit=-Infinity,hp=1,heat=0,one=false,two=false,eligible=0,changes=0,start
  const act=f=>{
    if(!f?.alive)return base(f)
    if(last===f.tick)return out
    const t=f.tick-(first??=f.tick),dt=f.tick-last
    if(last!==undefined){one||=dt!==1;two||=dt!==2}
    last=f.tick
    const a=base(f),prior=out
    out=a
    if(!p.irregular&&one&&two)return out
    const c=timer.observe(f)
    const finish=v=>out=timer.remember(c,v)
    const damage=Math.max(0,hp-f.healthFraction)
    if(damage>.005)hit=t
    heat=clip(heat*.97**(dt||1)+damage)
    hp=f.healthFraction
    if(level===undefined){
      const g=sensor(f)
      if(g?.confirmed&&g.accepted>=4&&g.accepted*2>g.n)level=g.level
    }
    if(level===undefined||level<p.level||t<p.start-12)return finish(a)
    const foes=project(f,dt||1,level,p.discount)
    const b=f.entities.find(q=>q.color===15&&!q.self&&q.sides===1&&q.radius===34)
    if(!b||!a.fire||t<p.start||!prior||hp<p.health||t-hit<p.rest)return finish(a)
    const d=Math.hypot(b.x,b.y)
    if(d<65)return finish(a)
    eligible++
    start??=t
    const nx=b.x/d,ny=b.y/d
    hand??=Math.sign(nx*a.dy-ny*a.dx)||1
    const delay=Math.max(1,Math.min(12,Math.round(one&&two?c.mean-1:c.c.offset-1)))
    const s={t,x:c.x,y:c.y,ux:c.ux,uy:c.uy,edge,level,delay,d,nx,ny,hand,heat,last:prior}
    const risk=cost(s,foes),v=steer(s,a,p,risk)
    if(v!==a)changes++
    if(log)log(s,risk,hp,a,v)
    return finish(v)
  }
  act.report=()=>({level,start,changes,eligible})
  act.usage=()=>changes
  return act
}
