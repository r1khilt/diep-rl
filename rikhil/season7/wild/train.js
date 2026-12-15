// One independent population per shard. The two screening stages draw
// different starts. A champion's record here is selection evidence only.
import {existsSync} from 'node:fs'
import {withPool} from '../../season4/pool.js'
import {save} from '../../season6/common.js'
import {config,mutate,schedule} from './shards.js'
import {compare,archive} from './matches.js'
import {continuation,stream} from './checkpoint.js'

const [name='wild7',id='0',scale='smoke',prefix]=process.argv.slice(2)
if(!/^wild7[\w.-]*$/.test(name))throw Error('Invalid Wild run')
if(scale==='auk'){
  if(prefix!==undefined)throw Error('Invalid response arguments')
  const {train}=await import('./auk-search.js')
  await train(name,id)
}else if(scale==='sextile'){
  if(prefix!==undefined)throw Error('Invalid response arguments')
  const {train}=await import('./responses.js')
  await train(name,id)
}else await population()

async function population(){
const c=config(+id,scale),{prior,parent}=continuation(c,name,prefix)
const {random,state,forkAt}=stream(c,prior)
const {family,seed,population,keep,generations,starts,deep,limit,check}=c
const pick=a=>a[Math.floor(random()*a.length)]
const started=Date.now(),{history=[],bank=[],leaders={}}=prior??{}
const stem=name.endsWith('-'+id)?name:name+'-'+id
const file='runs/s7/'+stem+'.json'
let {cursor=seed,elite=[]}=prior??{}
const stopAt=Number(process.env.S7_WILD_ROUNDS||generations)
if(!Number.isInteger(stopAt)||stopAt<=history.length||stopAt>generations)throw Error('Invalid generation limit')
if(prefix===file)throw Error('Keep the parent prefix separate')
function fresh(n,deep){
  if(cursor+n>seed+100000)throw Error('Wild shard schedule exhausted')
  const games=schedule(cursor,n,random,deep)
  cursor+=n
  return games
}
await withPool(async(play,usage)=>{
  if(prior)for(const k of ['jobs','ticks','ms'])usage[k]=prior.usage[k]
  for(let g=history.length;g<stopAt;g++){
    if(existsSync('runs/s7/STOP')||Date.now()-started>1000*c.seconds)break
    const group=g?elite.slice():c.starters.slice(0,population)
    while(group.length<population){
      const root=pick(elite.length&&random()<.78?elite:c.starters)
      group.push(mutate(root,family,random,(.55+random())*(1-.55*g/generations)))
    }
    const stage=await compare(play,group,fresh(starts,false),limit,true)
    archive(bank,stage,limit)
    const finalists=stage.slice(0,keep-1)
    // Reserve one place for a different class if the leaders converge.
    const extra=stage.slice(keep-1).find(r=>!finalists.some(q=>q.policy.build.tank===r.policy.build.tank))
    finalists.push(extra??stage[keep-1])
    const ranked=await compare(play,finalists.map(r=>r.policy),fresh(deep,true),check,true)
    archive(bank,ranked,check)
    elite=ranked.slice(0,Math.max(2,Math.ceil(keep/2))).map(r=>r.policy)
    for(const r of ranked){
      const id=r.policy.build.tank
      if(!leaders[id]||r.fitness>leaders[id].fitness){
        const {records,...candidate}=r
        leaders[id]=candidate
      }
    }
    const top=ranked[0]
    history.push({tank:top.policy.build.tank,primary:top.primary,record:top.record,fitness:top.fitness})
    const best=Object.values(leaders).sort((a,b)=>b.fitness-a.fitness)[0].policy
    const done=g+1===generations
    save(file,{name,shard:c.shard,seed,cursor,family,scale,generations,done,usage,history,leaders,elite,best,bank,
      stream:state,forkAt,parent})
    console.log(family,g+1,usage.jobs,usage.ticks,top.policy.build.tank,top.primary.w,top.primary.l,top.primary.d)
  }
},Number(process.env.S4_MAX_WORKERS||2))
}
