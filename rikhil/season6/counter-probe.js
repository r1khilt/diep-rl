import {withPool} from '../season4/pool.js'
import {read,save,report,count} from './common.js'
const incumbent=read('models/tempo.json')
const jobs=[], variants=[]
for(const evasion of [.08,.35,1.5]) for(const distance of [115,245,375])for(const spin of [0,1.3]){
  for(const shift of [0,1]){
    const tempo={...incumbent.tempo,evasion,distance,spin,push:1.9,retreat:.2,
      bias:shift?3:1,lead:shift?.9:.55,cycle:shift?-.15:.45,inner:.38,outer:.75,spread:0}
    variants.push({tempo})
    for(let k=0;k<8;k++)jobs.push({kind:'endgame',policies:[{tempo},incumbent],limit:700,seed:8700000+(k>>1),seat:k%2})
  }
}
await withPool(async(play,usage)=>{
  const live=()=>report('Counterplay probe',usage,{target:jobs.length,review:true})
  live()
  const rows=await play(jobs)
  const scores=variants.map(({tempo:p},i)=>{
    const g=rows.slice(i*8,i*8+8)
    const hurt=g.reduce((s,r)=>s+r.hurt[1]-r.hurt[0],0)/g.length
    const c=count(g)
    return {id:i,evasion:p.evasion,distance:p.distance,spin:p.spin,shift:p.bias,w:c.w,l:c.l,d:c.d,hurt:Math.round(hurt),score:c.w-c.l+hurt/90}
  }).sort((a,b)=>b.score-a.score)
  console.table(scores.slice(0,10))
  save('runs/s6/counter-probe.json',{scores,variants,usage})
},5)
report('Counterplay probe complete',{workers:0,jobs:jobs.length},{target:jobs.length,review:true})
