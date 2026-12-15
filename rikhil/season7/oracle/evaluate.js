// One independent, paired comparison. Never call this inside the learner.
import {read,save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {interval} from '../stats.js'
import {actions} from './index.js'
import {opponents,job,summarize} from '../league.js'

const [name,file,config,key='480000000',rep='12',cap='1500']=process.argv.slice(2)
const run=read(file),spec=read(config)
const {seed,actors,base,rounds,starts,validate}=spec
if(!/^oracle[\w.-]*$/.test(name)||run.seed!==seed||!run.history.length||!Number.isInteger(+rep)||+rep<1)throw Error('Mismatched run')
const modes=[...new Set(spec.modes)],tests=[]
for(let i=0;i<Number(rep);i++)for(const mode of modes)for(const [enemy,actor] of Object.entries(actors)){
  const opponent=typeof actor==='string'?opponents[actor]:actor
  if(!opponent)throw Error('Invalid opponent')
  const start=Number(key)+tests.length/2
  for(const seat of [0,1])tests.push({enemy,mode,opponent,seed:start,seat})
}
if(!Number.isInteger(+key)||!Number.isInteger(+cap)||+cap<1||!tests.length||
   +key<4e8||tests.at(-1).seed>=5e8||(+key<seed+rounds*(starts+validate)&&tests.at(-1).seed>=seed))throw Error('Invalid or reused starts')
const candidates=run.comparison??{base:run.model.oracle.ensemble?base:run.model,paired:run.archive.at(-1)}
const entries=Object.entries(candidates)
const match=entries.find(([,p])=>JSON.stringify(p)===JSON.stringify(run.model))
if(!match)entries.push(['selected',run.model])
const metrics={},games={}
await withPool(async(play,usage)=>{
  for(const [method,model] of entries){
    const rows=[]
    const policy=model.oracle?{...model,oracle:{...model.oracle,collect:true}}:model
    const options=Object.fromEntries(actions.map(a=>[a,0]))
    let changed=0
    for(let i=0;i<tests.length;i+=256){
      const batch=tests.slice(i,i+256)
      const data=await play(batch.map(t=>job(policy,t.opponent,t.seed,t.seat,t.mode,+cap)))
      data.forEach((g,j)=>{
        const {seed,seat,result,ticks,timeout,condition}=g
        if(g.decisions?.some(d=>d.code!==0))changed++
        for(const d of g.decisions??[])options[actions[d.code]]++
        rows.push({enemy:batch[j].enemy,seed,seat,result,ticks,timeout,condition})
      })
    }
    const versus={}
    for(const [other,reference] of Object.entries(games))versus[other]=interval(rows,reference,4000,+key)
    games[method]=rows
    const byMode=Object.fromEntries(modes.map(mode=>[mode,summarize(rows.filter(g=>g.condition===mode))]))
    const byEnemy=Object.fromEntries(Object.keys(actors).map(enemy=>[enemy,summarize(rows.filter(g=>g.enemy===enemy))]))
    metrics[method]={...summarize(rows),changed,options,versus,byMode,byEnemy}
    console.log(method,metrics[method].points.toFixed(4),versus.base??'',usage.jobs,usage.ticks)
    save('runs/s7/'+name+'.json',{file,config,seed:+key,repeat:+rep,limit:+cap,usage,selected:match?.[0]??'selected',metrics,games})
  }
})
