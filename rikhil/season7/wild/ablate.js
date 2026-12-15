import {withPool} from '../../season4/pool.js'
import {read,save} from '../../season6/common.js'
import {interval} from '../stats.js'
import {summarize} from '../league.js'
import {compare} from './matches.js'

const Gale=read('season7/wild/gale.json')
const rivals={Gale,Radial:{...Gale,wild:{...Gale.wild,vertical:0}},Pilot:{build:Gale.build,pilot:{track:true},guide:{}}}
const modes=['standard','arena','open','lag','physics'],seed=835000000
const tests=modes.flatMap((mode,i)=>Array.from({length:6},(_,j)=>({mode,seed:seed+6*i+j,enemy:'Kestrel'})))
await withPool(async(play,usage)=>{
  const group=await compare(play,Object.values(rivals),tests,1500,true)
  const records=Object.fromEntries(Object.entries(rivals).map(([id,policy])=>[id,group.find(r=>r.policy===policy).records]))
  const result={}
  for(const [id,rows] of Object.entries(records)){
    const by=Object.fromEntries(modes.map(m=>[m,summarize(rows.filter(q=>q.condition===m))]))
    const diff=interval(records.Gale,rows,4000,seed)
    result[id]={...summarize(rows),by,diff,ci:interval(rows,null,4000,seed)}
    console.log(id,result[id].w,result[id].l,result[id].d,diff)
  }
  save('runs/s7/wild7-ablate.json',{usage,seed,result,records})
},Number(process.env.S4_MAX_WORKERS||2))
