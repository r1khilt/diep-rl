import {save,read} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {pool,training,validate,modes} from './matches.js'
import {cohort,genetics,grade} from './evolve.js'

const [name='formation-fit',s='880100000',g='3',n='12',screen='6',depth='8',mix=modes.join(','),init]=process.argv.slice(2)
const seed=+s,generations=+g,width=+n,conditions=mix.split(',')
const sizes=[+screen,+depth]
validate(name,seed,generations*20000)
if(!Number.isInteger(generations)||!Number.isInteger(width)||width<6||!sizes.every(k=>Number.isInteger(k)&&k>=4&&k<10000)||
   !conditions.every(k=>modes.includes(k)))throw Error('Invalid formation training parameters')
const initial=cohort(),draw=rng(seed),mutate=genetics(seed+1)
const extras=Object.keys(training).filter(k=>k!=='Kestrel')
let elite=init?[read(init)]:[],archive=[],history=[]
function panel(gen,stage){
  const m=sizes[stage],jobs=[]
  const offset=Math.floor(draw()*extras.length),phase=(gen*2+stage*3)%conditions.length
  for(let i=0;i<m;i++){
    const condition=conditions[(phase+i)%conditions.length]
    const enemy=i%3===0?'Kestrel':extras[(offset+i-Math.floor(i/3))%extras.length]
    const start=seed+20000*gen+stage*10000+i
    for(const seat of [0,1])jobs.push({condition,enemy,seed:start,seat,limit:stage?1250:740})
  }
  return jobs
}

await pool(training,conditions,async(play,usage)=>{
  for(let gen=0;gen<generations;gen++){
    const population=[...elite]
    if(!gen)population.push(...initial.slice(0,width-population.length))
    const parents=elite.length?elite:initial
    while(population.length<width)population.push(mutate(parents,1-.48*gen/generations))
    const jobs=panel(gen,0),finalJobs=panel(gen,1)
    const first=await play(population,jobs)
    const ranks=first.map((rows,i)=>({i,...grade(rows)})).sort((a,b)=>b.fitness-a.fitness)
    const picks=new Set(ranks.slice(0,Math.ceil(width/5)).map(r=>r.i))
    picks.add(0)
    for(const metric of ['counter','field'])picks.add(ranks.reduce((a,b)=>b[metric]>a[metric]?b:a).i)
    const ids=[...picks]
    const final=await play(ids.map(i=>population[i]),finalJobs)
    const results=final.map((rows,k)=>{
      const stats=grade(rows),i=ids[k]
      return {...stats,i,combined:.72*stats.fitness+.28*ranks.find(r=>r.i===i).fitness}
    }).sort((a,b)=>b.combined-a.combined)
    const survivor=new Set(results.slice(0,Math.max(2,Math.ceil(width/10))).map(r=>r.i))
    survivor.add(results.reduce((a,b)=>b.counter>a.counter?b:a).i)
    elite=[...survivor].map(i=>population[i])
    const best=results[0]
    archive.push(elite[0])
    history.push({gen,jobs,finalJobs,ranks,results})
    console.log(gen+1,'jobs',usage.jobs,'ticks',usage.ticks,'selection',best.w,best.l,best.d,
      'counter',best.counter.toFixed(3),'field',best.field.toFixed(3),'stats',elite[0].build.stats.join(''))
    save('runs/s7/'+name+'.json',{args:process.argv.slice(2),seed,generations,width,sizes,conditions,roster:training,
      usage,elite,archive,history})
    save('runs/s7/'+name+'-best.json',elite[0])
  }
})
