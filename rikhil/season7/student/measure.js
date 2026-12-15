// Conditions draw disjoint start IDs. The same start is reused across
// opponents and both seats, so cluster paired differences by that ID.
import {read} from '../../season6/common.js'
import {summarize} from '../league.js'
const [file,exclude='']=process.argv.slice(2)
const {report,records,starts}=read(file)
const control=report[0].id
const other=new Set(exclude.split(',').filter(Boolean))
for(const general of other.size?[false,true]:[false]){
  const indices=report[0].groups.flatMap(({enemy},i)=>other.has(enemy)===general?
    Array.from({length:starts*2},(_,j)=>i*starts*2+j):[])
  if(!indices.length)continue
  for(const {id} of report){
    const values=new Map()
    let changed=0
    const rows=indices.map(i=>{
      const a=records[control][i],b=records[id][i]
      if(a.seed!==b.seed||a.seat!==b.seat||a.condition!==b.condition)throw Error('Unpaired comparison')
      if(a.result!==b.result||a.ticks!==b.ticks||a.hp.some((v,j)=>v!==b.hp[j]))changed++
      const sum=values.get(a.seed)??[0,0]
      sum[0]+=(a.result-b.result)/2;sum[1]++
      values.set(a.seed,sum)
      return b
    })
    const diffs=Array.from(values.values(),([s,n])=>s/n)
    const mean=diffs.reduce((s,x)=>s+x,0)/diffs.length
    const se=diffs.length<2?null:Math.sqrt(diffs.reduce((s,x)=>s+(x-mean)**2,0)/diffs.length/(diffs.length-1))
    const {w,l,d,points}=summarize(rows)
    console.log(JSON.stringify({field:general?'general':'spread',id,w,l,d,points,starts:diffs.length,studentMinusArm:mean,se,changed}))
  }
}
