import {withPool} from '../../../season4/pool.js'
import {read,save} from '../../../season6/common.js'
import {pairs,summarize,brief} from '../../league.js'
import {interval} from '../../stats.js'
import {Kestrel,opening} from '../field.js'
const [name='wild7-guard',begin='837000000',count='3',arms='Close,Pressure,Hub,Clear,Sweep,Ward',modes='lag,standard',list='Gale']=process.argv.slice(2)
const policies={Kestrel}
const settings={
  Close:{},Pressure:{gap:85,avoid:.65,orbit:.18,pellet:0,forecast:0,lead:.7},
  Hub:{aim:1,avoid:2.5,guard:390,lead:.35},
  Clear:{aim:2,avoid:3.5,guard:300,drive:2,lead:.35},
  Sweep:{aim:3,orbit:1.45,avoid:1.1,forecast:.3,pellet:.03,margin:6},
  Ward:{aim:2,guard:390,avoid:1,orbit:.25,forecast:.2,drive:3.3},
  Plain:{forecast:0,pellet:0,avoid:0,orbit:0,lead:.45},
  Cautious:{forecast:.42,avoid:5,orbit:1.4,pellet:.09,lead:.5}
}
for(const id of arms.split(',')){
  if(!settings[id])throw Error('Unknown Guard candidate')
  policies[id]={...Kestrel,guard:settings[id]}
}
const opponents={Gale:read('season7/wild/gale.json'),Default:opening(54,0),Fast:opening(54,2)}
const seed=+begin,n=+count
let next=seed
const tests=modes.split(',').flatMap(condition=>list.split(',').map(enemy=>{
  const q={condition,enemy,seed:next}
  next+=n
  return q
}))
if(!/^wild7[\w.-]*$/.test(name)||!Number.isInteger(n)||n<1||!Number.isInteger(seed)||seed<837000000||next>840000000)throw Error('Invalid Guard schedule')
await withPool(async(play,usage)=>{
  const records={},reports={}
  for(const [id,policy] of Object.entries(policies)){
    const games=await play(tests.flatMap(q=>pairs(policy,opponents[q.enemy],q.seed,n,q.condition,1500)))
    const rows=records[id]=games.map((g,i)=>({...brief(g),enemy:tests[Math.floor(i/(2*n))].enemy}))
    const by=key=>Object.fromEntries([...new Set(rows.map(r=>r[key]))].map(k=>[k,summarize(rows.filter(r=>r[key]===k))]))
    const r=reports[id]={...summarize(rows),by:by('condition'),enemy:by('enemy'),delta:interval(rows,records.Kestrel,4000,seed)}
    console.log(id,r.w,r.l,r.d,r.delta)
    save('runs/s7/'+name+'.json',{seed,n,tests,policies,usage,reports,records})
  }
},Number(process.env.S4_MAX_WORKERS||2))
