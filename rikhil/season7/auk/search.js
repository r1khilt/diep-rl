import assert from 'node:assert/strict'
import {save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {familyOf} from '../wild/field.js'
import {mutate as wild} from '../wild/shards.js'
import {players as initial,dodge} from './hypotheses.js'
import {settings} from './predict.js'
import {run,targets,file} from './games.js'
import {defaults} from './plan.js'
export const ranges={
 gap:[0,590],drive:[0,8],orbit:[-6,6],turn:[8,130],side:[-3,6],wall:[0,7],
 trust:[0,4],stick:[-.4,2.5],margin:[0,45],dodge:[.2,22],delay:[3,9],lead:[.15,1.4],
 extra:[-5,6],aim:[-.25,1.2],memory:[0,1],horizon:[16,39],drift:[0,1.8],
 prior:[0,1.2],track:[2,29],life:[20,100],bait:[0,.9],edge:[0,6]
}
const aimBounds={carry:[0,1.35],learn:[0,1],lead:[.08,1.4],extra:[-4,6],curve:[-1,5],center:[.35,5],
 sharp:[.4,2],width:[.35,2],shift:[-1.75,1.75],preserve:[0,.6],dist:[0,350],swap:[3,45],mix:[.35,1.15]}
const ints=['turn','delay','horizon','track','life']
const pick=(a,r)=>a[Math.floor(r()*a.length)]
// JSON normalizes -0 to 0. Do this before playing, saving and replaying
// any mutated pilot so that the exact audit survives a round trip.
const rounded=(x,digits)=>Number(x.toFixed(digits))+0
export function mutate(parent,r,scale=.15){
 const next={...parent}
 if(next.predict||r()<.45){
   next.predict={...next.predict}
   for(const [name,[lo,hi]] of Object.entries(aimBounds)){
     if(r()>.36)continue
     const normal=Math.sqrt(-2*Math.log(1-r()))*Math.sin(2*Math.PI*r())
     const value=(next.predict[name]??settings[name])+normal*(hi-lo)*scale
     next.predict[name]=rounded(Math.min(hi,Math.max(lo,value)),name==='swap'?0:3)
   }
   if(r()<.28)next.predict.wings=pick([1,2,3,5],r)
   if(r()<.15)next.predict.learn=0
   if(r()<.2)next.predict.mix=1
 }
 if(r()<.25)next.keep=true
 if(r()<.13&&next.keep)Object.assign(next,dodge,{keep:false})
 if(r()<.15)next.skipHalf=!next.skipHalf
 if(r()<.1)next.onlyGaps=!next.onlyGaps
 for(const [name,[lo,hi]] of Object.entries(ranges)){
   if(r()>.24)continue
   const normal=Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r())
   const value=(next[name]??defaults[name])+normal*(hi-lo)*scale
   next[name]=rounded(Math.min(hi,Math.max(lo,value)),ints.includes(name)?0:3)
 }
 if(r()<.18)next.second=pick([0,2,3,-1],r)
 if(r()<.22||next.predict)next.aim=0
 if(r()<.15)next.aimOnly=false
 if(r()<.12)next.bait=0
 if(r()<.22)next.detect=pick(['prior','either','paired'],r)
 if(r()<.14)next.relative=!next.relative
 if(r()<.15)next.recover=!next.recover
 if(r()<.14)next.spin=pick([1,-1],r)
 if(r()<.16)next.residual=pick([0,.05,.15,.4],r)
 return next
}
export const variant=(k,seed,level=1)=>wild(targets[k],familyOf(targets[k].build.tank),rng(seed),level)
export function bench(seed){
 return {...targets,Arc:variant('Hunter',seed),Kite:variant('Predator',seed+1)}
}
export function rank(data){
 const width=data.config.n*data.config.enemies.length*2
 const rows=Object.entries(data.rows).map(([id,list])=>{
  const score=list.reduce((s,q)=>s+.5*(1+q[0]),0)/list.length
  const health=list.reduce((s,q)=>s+(q[2]-q[3])/180,0)/list.length
  const cells=data.config.conditions.map((_,i)=>list.slice(i*width,(i+1)*width).reduce((s,q)=>s+.5*(1+q[0]),0)/width)
  const classes=[0,1].map(i=>list.reduce((s,q,j)=>s+(Math.floor(j/(data.config.n*2))%2===i?(1+q[0]):0),0)/list.length)
  const fitness=.8*score+.1*Math.min(...cells)+.1*Math.min(...classes)+.105*health
  return {id,score,health,cells,classes,fitness}
 })
 return rows.sort((a,b)=>b.fitness-a.fitness)
}
export function nextPool(elites,g,r,size){
 const group={}
 for(let i=0;i<size;i++)group['A'+i]=elites[i]??mutate(pick(elites,r),r,g%3===1?.26:.12)
 return group
}
export function environments(g,shard){
 const other=['near','uneven','loss','short','center','open','far','half','clean','arena','short']
 return ['burst','sampled',g%2?'physics':'jitter',other[(g+shard)%other.length]]
}
export function evolve(shard,gens=11,size=20,n=1){
 assert.ok(Number.isSafeInteger(shard)&&shard>=0&&shard<32)
 const seed=1941000000+shard*100000,r=rng(seed),rounds=[],name='search-'+shard
 let elites=Object.values(initial).filter(Boolean)
 for(let g=0;g<gens;g++){
   const players=nextPool(elites,g,r,size)
   const opponents=bench(seed+50000+2*g)
   const data=run(name+'-'+g,players,opponents,seed+1000*g,environments(g,shard),n,1250)
   const ranking=rank(data)
   elites=ranking.slice(0,5).map(q=>players[q.id])
   rounds.push({data,ranking})
   save(file(name),{seed,shard,size,n,gens,rounds})
   console.log('Generation',g,ranking[0].id,ranking[0].score,ranking[0].classes)
 }
}
if(import.meta.main)evolve(Number(process.argv[2]??0))
