import {defaults,formation} from './index.js'
import {summarize} from '../league.js'
import {rng} from '../../sim/engine.js'

const ranges={
  gap:[240,1080,140],drive:[.1,6,1],orbit:[-3,4,.8],swap:[12,160,26],avoid:[.3,15,2.4],
  horizon:[10,32,4],margin:[-6,38,7],center:[-1,3,.6],vision:[.2,5,.7],lead:[.05,1.5,.25],
  smooth:[.15,1,.2],extra:[-3,10,2],pressure:[0,1,.15],turn:[16,145,27],
  trust:[0,3,.5],range:[210,1080,180],stay:[0,5,.75],tangent:[-2,3,.75],corner:[0,5,.8],
  cover:[-1,5,1],look:[13,48,8],forecast:[0,1.5,.3],rim:[0,5,1],out:[0,6,1],
  depth:[35,250,60],brake:[-3,12,2],guard:[0,1,.25],release:[270,900,120],
  flank:[-240,240,72],delay:[0,7,1.5],press:[0,2,.3],precision:[5,90,17],
  phase:[0,7,2],window:[1,6,1],volley:[.2,20,3]
}
const keys=Object.keys(ranges)
const motion=keys.slice(14)
const starting=[
  ['17777220',{}],['17777220',{steer:false,cursor:false}],
  ['57777000',{}],['37777020',{press:.8,trust:.45,rim:2.5}],
  ['17777220',{cursor:false}],['17777220',{steer:false}],
  ['47777010',{rim:4,range:930,stay:1.5,cursor:false}],['07777230',{trust:2,press:.1,guard:0}],
  ['27777120',{steer:false,press:.06,flank:0}],['37777110',{fan:{trust:.2,stay:2,range:920,rim:3}}],
  ['57777000',{steer:false,cursor:false}],['07777320',{press:.6,cover:3,range:310}]
]
export function cohort(){
  return starting.map(([stats,p])=>formation(Array.from(stats,Number),structuredClone(p)))
}
export function genetics(seed){
  const draw=rng(seed)
  const pick=a=>a[Math.floor(draw()*a.length)]
  const normal=()=>Math.sqrt(-2*Math.log(1-draw()))*Math.cos(2*Math.PI*draw())
  return (elite,temperature=1)=>{
    const a=pick(elite),b=pick(elite)
    const stats=[...(draw()<.22?b:a).build.stats]
    if(draw()<.46){
      const slots=[0,0,0,5,6,6,...(draw()<.2?[1,4,7]:[])]
      const from=pick(slots.filter(k=>stats[k]>0))
      const to=pick(slots.filter(k=>k!==from&&stats[k]<7))
      if(from!==undefined&&to!==undefined){
        const amount=Math.min(stats[from],7-stats[to],1+Math.floor(3*draw()**2))
        stats[from]-=amount;stats[to]+=amount
      }
    }
    const p=structuredClone(a.formation)
    const mode=draw()<.42?pick(['fan','fan','swarm']):null
    const patch=mode?(p[mode]??={}):p
    const donor=(mode&&b.formation[mode])||b.formation
    const n=2+Math.floor(11*draw()**1.4)
    for(let i=0;i<n;i++){
      const key=pick(mode?motion:keys),[lo,hi,sigma]=ranges[key]
      const inherited=(draw()<.3?donor[key]:undefined)??patch[key]??p[key]??defaults[key]
      const value=Math.max(lo,Math.min(hi,inherited+normal()*sigma*temperature))
      patch[key]=['turn','phase','window','swap','horizon'].includes(key)?Math.round(value):value
    }
    if(draw()<.3){
      const flag=pick(['cursor','steer'])
      patch[flag]=(patch[flag]??p[flag])===false
    }
    return formation(stats,p)
  }
}

// Results are paired by matchup. Keep wins primary, retain an incentive
// to play well on the weaker simulator and against the designated counter.
export function grade(games){
  const all=summarize(games)
  const home=games.filter(g=>!['native','settled'].includes(g.condition))
  const away=games.filter(g=>['native','settled'].includes(g.condition))
  const counter=games.filter(g=>g.enemy==='Kestrel')
  const field=games.filter(g=>g.enemy!=='Kestrel')
  const score=list=>list.length?summarize(list).points:all.points
  const worst=Math.min(score(home),score(away))
  const speed=games.reduce((sum,g)=>sum+g.result*(1-g.ticks/g.limit),0)/games.length
  const fitness=.38*all.points+.22*score(counter)+.22*score(field)+.18*worst+.025*speed
  return {...all,home:score(home),away:score(away),counter:score(counter),field:score(field),fitness}
}
