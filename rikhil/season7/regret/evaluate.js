// Paired controls use the same mode, opponent, seed, and seat for each policy.
// Each independent start is used in exactly one opponent/mode combination.
import {read,save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {interval} from '../stats.js'
import {job,summarize,hp} from '../league.js'
import {actions} from './index.js'
import {isDeepStrictEqual} from 'node:util'

const [name,checkpoint,config,first='869000000',rep='3',limit='1200',methods='pilot,wide,learned']=process.argv.slice(2)
const run=read(checkpoint),c=read(config)
const seed=Number(first),n=Number(rep),cap=Number(limit),rivals=Object.keys(c.rivals),modes=c.modes
const total=n*rivals.length*modes.length
const {regret,...pilot}=run.model
if(!/^regret[\w.-]*$/.test(name)||!isDeepStrictEqual(pilot,c.pilot)||run.seed!==c.seed||
   ![seed,n,cap].every(x=>Number.isInteger(x)&&x>0)||seed<860000000||seed+total>870000000||
   seed<c.seed+c.starts&&seed+total>c.seed)throw Error('Invalid checkpoint or reused training starts')
const options={pilot,learned:run.model,unpenalized:{...pilot,regret:{...regret,penalty:0}}}
for(const [constant,key] of actions.entries())options[key]={...pilot,regret:{...c.regret,constant}}
const schedule=[]
for(let i=0;i<n;i++)for(const enemy of rivals)for(const mode of modes){
  const start=seed+schedule.length/2
  for(const seat of [0,1])schedule.push({enemy,mode,start,seat})
}
const metrics={},games={}
await withPool(async(play,usage)=>{
  for(const id of methods.split(',')){
    const p=options[id]
    if(!p||games[id])throw Error('Unknown or repeated method '+id)
    const actor=p.regret?{...p,regret:{...p.regret,collect:true}}:p
    const rows=[],choices=Object.fromEntries(actions.map(k=>[k,0]))
    let balance=0
    for(let i=0;i<schedule.length;i+=100){
      const batch=schedule.slice(i,i+100)
      const results=await play(batch.map(q=>job(actor,c.rivals[q.enemy],q.start,q.seat,q.mode,cap)))
      for(const [j,g] of results.entries()){
        const {seed,seat,result,condition,ticks,timeout}=g,enemy=batch[j].enemy
        rows.push({enemy,seed,seat,result,condition,ticks,timeout,hp:g.hp})
        balance+=g.hp[0]/hp(actor)-g.hp[1]/hp(c.rivals[enemy])
        for(const d of g.decisions??[])choices[actions[d.code]]++
      }
    }
    const versus={},byEnemy={},byMode={}
    for(const [other,group] of Object.entries(games))versus[other]=interval(rows,group,4000,seed)
    for(const enemy of rivals)byEnemy[enemy]=summarize(rows.filter(g=>g.enemy===enemy))
    for(const mode of modes)byMode[mode]=summarize(rows.filter(g=>g.condition===mode))
    metrics[id]={...summarize(rows),balance:balance/rows.length,byEnemy,byMode,versus,choices}
    games[id]=rows
    console.log(id,usage.jobs,usage.ticks,metrics[id].points.toFixed(4),versus.pilot??'')
    save('runs/s7/'+name+'.json',{checkpoint,config,seed,n,cap,rivals,modes,metrics,games,usage})
  }
},Number(process.env.S4_MAX_WORKERS||2))
