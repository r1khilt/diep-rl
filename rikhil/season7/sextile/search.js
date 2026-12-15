import assert from 'node:assert/strict'
import {save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {mutate as wildMutation} from '../wild/shards.js'
import {familyOf} from '../wild/field.js'
import {targets,run,file} from './games.js'
import {players as anchor} from './pace.js'
import {modes} from './probe.js'
const baseline={margin:20,trust:.45,stick:.4,danger:5,range:455,gap:3,orbit:1.7,turn:32,wall:2,rocket:24,
 delay:5,stale:0,horizon:30,cross:0,correction:0,lead:.68,extra:0}
const bounds={margin:[2,65],trust:[0,4],stick:[-.2,3],danger:[0,18],range:[270,800],gap:[0,9],orbit:[0,9],
 turn:[8,180],wall:[0,8],rocket:[8,38],delay:[3,10],stale:[0,16],horizon:[16,44],cross:[-1,7],
 correction:[-.45,.55],lead:[.2,1.3],extra:[-3,5]}
const ints=['turn','stale','delay','horizon']
const pick=(a,r)=>a[Math.floor(r()*a.length)]
export function mutate(profile,r,scale=.16){
 const p={...profile}
 for(const [k,[lo,hi]] of Object.entries(bounds)){
   if(r()>.31)continue
   const x=p[k]??baseline[k]
   const z=Math.sqrt(-2*Math.log(1-r()))*Math.sin(2*Math.PI*r())
   p[k]=+Math.max(lo,Math.min(hi,x+scale*z*(hi-lo))).toFixed(ints.includes(k)?0:3)
 }
 if(r()<.15)p.side=r()<.5?1:-1
 if(r()<.12)p.core=!p.core
 if(r()<.23){
   p.strafe=false;p.flip=0;p.bait=false
   const gene=pick(['flip','strafe','bait','none'],r)
   if(gene!=='none')p[gene]=gene==='flip'?+(.2+.6*r()).toFixed(3):true
 }
 if(r()<.27)p.correction=0
 return p
}
export function rank(data){
 const width=data.config.n*2*data.config.enemies.length
 const out=[]
 for(const [id,rows] of Object.entries(data.rows)){
   const score=rows.reduce((s,r)=>s+(1+r[0])/2,0)/rows.length
   const margin=rows.reduce((s,r)=>s+(r[2]-r[3])/180,0)/rows.length
   const per=data.config.conditions.map((k,i)=>rows.slice(i*width,(i+1)*width).reduce((s,r)=>s+(1+r[0])/2,0)/width)
   out.push({id,score,margin,per,fitness:.9*score+.1*Math.min(...per)+.1*margin})
 }
 return out.sort((a,b)=>b.fitness-a.fitness)
}
export const variant=seed=>wildMutation(targets.Rocketeer,familyOf(55),rng(seed),.95)
export function search(shard,gens=10,size=16,n=2){
 assert.ok(Number.isInteger(shard)&&shard>=0&&shard<32)
 const seed=1771000000+shard*100000
 const path='search-'+shard,r=rng(seed),rounds=[]
 let elites=[{lock:true,correction:0,trust:2,danger:16,gap:0,orbit:0,margin:45},...Object.values(anchor).filter(Boolean)]
 for(let i=0;i<gens;i++){
   const players={}
   for(let j=0;j<size;j++)players['A'+j]=elites[j]??mutate(pick(elites,r),r,i%3===1?.24:.12)
   const bench={Rocketeer:targets.Rocketeer,RocketeerV0:variant(seed+50000+i)}
   const data=run(path+'-'+i,players,bench,seed+1000*i,modes,n,1200)
   const ranking=rank(data)
   elites=ranking.slice(0,4).map(q=>players[q.id])
   rounds.push({data,ranking})
   console.log('Generation',i,ranking[0])
   save(file(path),{seed,gens,size,n,shard,rounds})
 }
}
if(import.meta.main)search(Number(process.argv[2]??0))
