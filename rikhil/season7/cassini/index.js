import {clock} from '../kittiwake/clock.js'
import {gauge} from '../knot/gauge.js'
import {vision} from '../pulsar/path.js'
import {transit} from './flight.js'
import {plan} from './planner.js'

const defaults={learn:true,turn:true,only:false,discount:.72,space:5,hold:.28,avoid:10,trust:.85,
  gap:410,drive:2.5,slide:.83,start:50,from:7,gaps:false}
export const variants={
  Cassini:{},Simple:{turn:false},Raw:{learn:false},Guard:{only:true,trust:2,drive:0,slide:0},
  Outside:{gap:625,drive:3.8,trust:.36,slide:.4,avoid:13},
  Close:{gap:180,drive:4.8,trust:.32,slide:1.4,avoid:5},
  Flight:{gap:570,drive:2.6,trust:.4,avoid:19,space:13,discount:.25},
  Hard:{gap:275,drive:3.8,trust:.63,slide:1.95,avoid:8},
  Early:{from:4,start:32},Gaps:{from:4,gaps:true},GapsOuter:{from:4,gaps:true,gap:600,drive:4,avoid:14}
}
export const equip=(pilot,cassini)=>({build:pilot.build,pilot,cassini})
export function createCassini({build,pilot,cassini},side,create){
  if(typeof cassini!=='string'||!Object.hasOwn(variants,cassini)||
    build?.tank!==42||pilot?.build?.tank!==42||pilot.cassini||
    build.stats?.join()!=='0,7,7,7,2,6,4,0'||pilot.build.stats?.join()!==build.stats.join())
    throw Error('Invalid Cassini controller')
  const p={...defaults,...variants[cassini]},identify=gauge(),timer=clock(),path=transit(side)
  const detect=vision(2),base=create(pilot,side)
  let level,prev,last,out,hp=1,heat=0,regular=0,offset,visits=0,changes=0,first
  const act=f=>{
    if(!f?.alive)return base(f)
    if(last===f.tick)return out
    last=f.tick
    const a=base(f),s=timer.observe(f)
    const wait=Math.max(1,Math.min(16,Math.round((s.irregular?s.mean:s.c.offset)-1)))
    const forecast=path.observe(s,wait)
    const prior=out
    const finish=q=>out=timer.remember(s,path.remember(s,q))
    if(level===undefined){
      const m=identify(f)
      if(m?.confirmed&&m.accepted>=4&&2*m.accepted>m.n)level=m.level
    }
    regular=offset===s.c.offset?regular+1:1
    offset=s.c.offset
    heat=Math.min(1,heat*.96**s.dt+Math.max(0,hp-f.healthFraction))
    hp=f.healthFraction
    const body=f.entities.find(o=>o.color===15&&o.sides===1&&o.radius===34&&!o.self)
    if(body){
      const x=s.x+body.x,y=s.y+body.y,h=s.t-prev?.t
      const w=h<=8?.58**h:0
      prev={t:s.t,x,y,u:w?w*prev.u+(1-w)*(x-prev.x)/h:0,v:w?w*prev.v+(1-w)*(y-prev.y)/h:0}
    }
    if(level===undefined)return finish(a)
    const foes=detect(f,s.dt||1,level,p.discount)
    const active=s.half?offset>=p.from&&offset<=13&&regular>=4:p.gaps&&s.peak>1&&s.matches>=3
    if(!active||!prior||!prev||s.t-prev.t>12||!a.fire||s.t<p.start||s.c.points<3)return finish(a)
    first??=s.t
    visits++
    const q=plan({...forecast,t:s.t,here:s,last:prior,enemy:prev,heat},foes,p,a)
    if(q!==a)changes++
    return finish(q)
  }
  act.sample=()=>({changes,visits,level,first,...path.usage()})
  return act
}
