// Seed sets are disjoint across opponents. Every candidate plays the exact
// same starts in both seats. Keep validation and training starts excluded.
import {read,save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {interval} from '../stats.js'
import {job,summarize} from '../league.js'
import {movements,aims,stacks,leads} from './index.js'

const [name,checkpoint,config,first='450500000',rep='8',limit='1500',
  opponents='Bolt,Breach,Student,Fort,Prism',methods='Bolt,core,focus,model,current',
  conditions='standard,arena,physics,open,lag']=process.argv.slice(2)
const run=read(checkpoint),c=read(config)
const seed=Number(first),n=Number(rep),cap=Number(limit)
const after=c.seed+c.games*c.iterations+Math.ceil(c.iterations/c.saveEvery)*c.validate
const names=opponents.split(','),modes=conditions.split(','),total=n*names.length*modes.length
if(!/^vtrace[\w.-]*$/.test(name)||run.seed!==c.seed||!run.current||![seed,n,cap].every(x=>Number.isInteger(x)&&x>0)||
  seed<400000000||seed+total>459000000||seed<after&&seed+total>c.seed)throw Error('Invalid run or reused starts')
const bench={...c.bench}
if(names.includes('Student'))bench.Student=read('season7/student/local.json')
bench.Fort={...bench.Bolt,striker:{...bench.Bolt.striker,gap:375,turn:32,stack:.96,lead:.77,orbit:1,avoid:6,margin:22,center:.4}}
const fixed=constant=>({build:c.base.build,vtrace:{core:c.base.striker,constant,stride:c.stride}})
const candidates={Bolt:bench.Bolt,core:c.base,focus:fixed(movements.length),model:run.model,current:run.current}
for(let code=0;code<movements.length*aims.length;code++)candidates['a'+code]=fixed(code)
for(const [i,p] of run.archive.entries())candidates['r'+i]=p
const tests=[]
for(let i=0;i<n;i++)for(const enemy of names)for(const mode of modes){
  if(!bench[enemy])throw Error('Unknown opponent '+enemy)
  const start=seed+tests.length/2
  for(const seat of [0,1])tests.push({enemy,mode,start,seat})
}
const aliases={},metrics={},games={},unique=new Map()
await withPool(async(play,usage)=>{
  for(const id of methods.split(',')){
    const p=candidates[id]
    if(!p)throw Error('Unknown method '+id)
    const key=JSON.stringify(p)
    if(unique.has(key)){aliases[id]=unique.get(key);continue}
    unique.set(key,id)
    const actor=p.vtrace?{...p,vtrace:{...p.vtrace,collect:true}}:p
    const firstOptions=p.vtrace?.refine?stacks:movements,secondOptions=p.vtrace?.refine?leads:aims
    const rows=[],left=Object.fromEntries(firstOptions.map(k=>[k,0])),right=Object.fromEntries(secondOptions.map(k=>[k,0]))
    for(let i=0;i<tests.length;i+=180){
      const batch=tests.slice(i,i+180)
      const outcomes=await play(batch.map(q=>job(actor,bench[q.enemy],q.start,q.seat,q.mode,cap)))
      for(const [j,r] of outcomes.entries()){
        const {seed,seat,result,condition,ticks,timeout,hp}=r
        rows.push({enemy:batch[j].enemy,seed,seat,result,condition,ticks,timeout,hp})
        for(const d of r.decisions??[]){
          left[firstOptions[d.code%movements.length]]++
          right[secondOptions[Math.floor(d.code/movements.length)]]++
        }
      }
    }
    const byEnemy={},versus={}
    for(const enemy of names)byEnemy[enemy]=summarize(rows.filter(r=>r.enemy===enemy))
    for(const [other,g] of Object.entries(games))versus[other]=interval(rows,g,4000,seed)
    const choices=p.vtrace?.refine?{stacks:left,leads:right}:{moves:left,aim:right}
    metrics[id]={...summarize(rows),byEnemy,versus,...choices}
    games[id]=rows
    console.log(id,usage.jobs,usage.ticks,metrics[id].points.toFixed(4),versus.Bolt??'')
    save('runs/s7/'+name+'.json',{checkpoint,config,seed,n,cap,names,modes,metrics,games,usage,aliases})
  }
  save('runs/s7/'+name+'.json',{checkpoint,config,seed,n,cap,names,modes,metrics,games,usage,aliases})
})
