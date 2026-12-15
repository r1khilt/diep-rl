import {rng} from '../../sim/engine.js'
import {read,save} from '../../season6/common.js'
import {school} from './index.js'
import {run,load,train,core} from './games.js'
import {rank} from './stats.js'
import {build} from '../builds.js'
import {digest} from '../matched.js'
import assert from 'node:assert/strict'

const center={wind:school.school.pilot.wind,quay:school.school.pilot.quay,start:school.school.pilot.start,aim:school.school.aim,
 tether:{range:165,wing:1,brake:.08,trust:3,margin:.14,start:0},learn:{lead:.97,extra:1,mix:.6}}
const bounds={
 wind:{range:[470,940],vertical:[465,875],cross:[-6,1],stick:[.1,4],avoid:[4,24],stay:[1,7],margin:[0,27],
  orbit:[-3,3],drive:[.8,8],screen:[-.5,5],shield:[.05,.99],turn:[12,71],trail:[4,39],start:[0,38]},
 quay:{flank:[140,440],depth:[24,325],pressure:[.1,3],brake:[3,15],split:[10,150],follow:[.5,4],avoid:[.5,6]},
 start:{range:[465,775],until:[7,58],shove:[.4,9],avoid:[1,12],ahead:[7,30],cross:[-1,5]},
 aim:{lead:[.65,1.4],extra:[-2,4],follow:[.05,1.2],preview:[-6,16],speed:[3,9],stale:[1,20],
  window:[0,2],half:[2,5],pair:[0,3],scatter:[1,4],uncertain:[3,8]},
 tether:{range:[35,350],wing:[-1,2.5],brake:[0,.28],trust:[.4,9],margin:[0,1],start:[0,84]},
 learn:{lead:[.7,1.35],extra:[-1,3],mix:[.1,1]}
}
const ints=new Set(['stale','half','pair','scatter','uncertain','window','turn','start','trail','ahead','until'])
const pick=(a,r)=>a[Math.floor(r()*a.length)]
const randn=r=>Math.sqrt(-2*Math.log(1-r()))*Math.sin(2*Math.PI*r())
export function mutate(parent,other,r,amp){
 const gene=structuredClone(parent)
 if(r()<.14)gene.move=pick([3,4,5,5,5,6,7],r)
 for(const family of ['tether','learn'])if(r()<.08){
  if(gene[family])delete gene[family]
  else gene[family]={}
 }
 for(const [key,ranges] of Object.entries(bounds)){
  if(['learn','tether'].includes(key)&&!gene[key])continue
  if(other[key]&&r()<.15)gene[key]=structuredClone(other[key])
  if(r()<.35)continue
  const part=gene[key]??={}
  for(const [name,[lo,hi]] of Object.entries(ranges))if(r()<.22){
   const old=part[name]??center[key][name]
   assert.ok(Number.isFinite(old))
   part[name]=+Math.min(hi,Math.max(lo,old+(hi-lo)*amp*randn(r))).toFixed(ints.has(name)?0:3)
  }
 }
 if(r()<.12)gene.launch=+(randn(r)*.95-.7).toFixed(4)
 return gene
}
export function decode(gene){
 const p=school.school.pilot
 const buildStats=gene.move<=5?[gene.move,7,7,7,7,0,5-gene.move,0]:[gene.move,7,7,7,12-gene.move,0,0,0]
 const result={build:build(52,buildStats),school:{aim:{...center.aim,...gene.aim},pilot:{...p,
  start:{...center.start,...gene.start},wind:{...center.wind,...gene.wind},quay:{...center.quay,...gene.quay},
  launch:{...p.launch,arc:gene.launch??p.launch.arc}}}}
 if(gene.tether)result.tether={...center.tether,...gene.tether}
 if(gene.learn)Object.assign(result,{...center.learn,...gene.learn,w:load('weights').w})
 return result
}
const initial=[{move:5},{move:7},{move:5,tether:{}},{move:5,learn:{lead:1.18,extra:0,mix:1}},{move:6,tether:{}}]
export function pool(elites,r,size,g){
 const genes={},seen=new Set()
 while(Object.keys(genes).length<size){
  const i=Object.keys(genes).length
  const gene=i<elites.length?elites[i]:mutate(pick(elites,r),pick(elites,r),r,g%3===0?.22:.105)
  const hash=digest(decode(gene))
  if(seen.has(hash))continue
  seen.add(hash);genes['C'+i]=gene
 }
 return genes
}
export const design={seed:1793150000,size:16,rounds:14,keep:4}
export function evolve(replay=false){
 const r=rng(design.seed),rounds=[]
 let elites=initial
 for(let g=0;g<design.rounds;g++){
  const genes=pool(elites,r,design.size,g)
  const players={School:{},...Object.fromEntries(Object.entries(genes).map(([k,v])=>[k,decode(v)]))}
  const spec={players,bench:train,seed:design.seed+1000*(g+1),conditions:core,n:1}
  const name='round'+g
  const data=replay?load(name):run(name,spec)
  assert.deepEqual(data.spec.players,JSON.parse(JSON.stringify(players)))
  const ranking=rank(data)
  elites=ranking.filter(q=>q.id!=='School').slice(0,design.keep).map(q=>genes[q.id])
  rounds.push({genes,ranking})
  if(!replay)console.log('LEAD',g,ranking[0],elites[0])
 }
 return rounds
}
if(import.meta.main)save('season7/estrel/evolution.json',evolve())
