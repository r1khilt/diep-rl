// Pool all available class champions. Stage one compares the entire
// archive on common starts. Freeze the challenger before the holdout.
import {read,save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {summarize} from '../league.js'
import {interval} from '../stats.js'
import {rivals,familyOf} from './field.js'
import {compare} from './matches.js'
import {config} from './shards.js'
import {build} from '../builds.js'

const [name='wild7-merge',prefix='wild7-fleet',ids='0,1,2,3,4,5,6',scale='full',run='0']=process.argv.slice(2)
const scales={
  smoke:{screen:1,select:1,test:1,keep:2,limit:200},
  pilot:{screen:4,select:2,test:3,keep:3,limit:1500},
  full:{screen:30,select:10,test:32,keep:8,limit:1500},
  large:{screen:60,select:16,test:64,keep:12,limit:1500}
}
const shards=ids.split(',').map(Number)
if(![prefix,name].every(x=>/^wild7[\w.-]*$/.test(x))||!Object.hasOwn(scales,scale)||
  new Set(shards).size!==shards.length||!Number.isInteger(+run)||+run<0||+run>99)throw Error('Invalid Wild merge')
const c=scales[scale],indexed=new Map(),sources=[]
for(const id of shards){
  const data=read('runs/s7/'+prefix+'-'+id+'.json')
  const layout=config(id,data.scale)
  if(data.seed!==layout.seed||data.shard!==id||data.family!==layout.family||!data.history.length)throw Error('Shard mismatch '+id)
  sources.push({id,family:data.family,rounds:data.history.length,usage:data.usage,done:data.done,scale:data.scale})
  for(const r of Object.values(data.leaders)){
    const w=r.policy
    build(w.build.tank,w.build.stats)
    if(!w.wild||familyOf(w.build.tank)!==data.family)throw Error('Invalid champion')
    indexed.set(JSON.stringify(w),w)
  }
}
if(!indexed.size)throw Error('No class champions')
const modes=['standard','arena','open','lag','physics']
const enemies=Object.keys(rivals)
const first=831000000+10000*(+run),hold=836000000+10000*(+run)
const tasks=(begin,n,list)=>list.flatMap((enemy,j)=>Array.from({length:n},(_,i)=>({
  enemy,mode:modes[i%modes.length],seed:begin+j*n+i
})))
const controls=[rivals.Kestrel,rivals.Cross]
const pack=({records,...rest})=>rest
const output={sources,first,hold,scale,challengers:indexed.size}
const checkpoint=(phase,usage)=>save('runs/s7/'+name+'.json',{...output,phase,usage})
const score=rows=>{
  const cells=new Map()
  for(const r of rows){
    if(!cells.has(r.condition))cells.set(r.condition,new Set())
    cells.get(r.condition).add(r.seed)
  }
  // A single start in a mode makes a within-mode bootstrap degenerate.
  const ci=[...cells.values()].every(set=>set.size>1)?interval(rows,null,4000,hold):null
  return {...summarize(rows),ci}
}
await withPool(async(play,usage)=>{
  const screen=await compare(play,[...indexed.values()],tasks(first,c.screen,['Kestrel']),c.limit)
  output.screen=screen.map(pack)
  checkpoint('screen',usage)
  // Preserve a different family among the finalists whenever possible.
  const finals=screen.slice(0,c.keep-1)
  const extra=screen.slice(c.keep-1).find(o=>!finals.some(q=>familyOf(o.policy.build.tank)===familyOf(q.policy.build.tank)))
  if(screen.length>finals.length)finals.push(extra??screen[finals.length])
  const select=await compare(play,finals.map(o=>o.policy),tasks(first+1000,c.select,enemies),c.limit)
  output.selection=select.map(pack)
  output.best=select[0].policy
  checkpoint('selected',usage)
  // Separate Kestrel test receives three times the starts of each other
  // opponent, then compute the broad score with equal opponent weights.
  const tests=[...tasks(hold,c.test,enemies),...tasks(hold+1500,c.test*2,['Kestrel'])]
  const all=await compare(play,[output.best,...controls],tests,c.limit,true)
  const get=w=>all.find(o=>o.policy===w).records
  const broad=rows=>rows.filter(r=>r.seed<hold+1500)
  const reference=get(rivals.Kestrel)
  output.results={}
  for(const [key,w] of Object.entries({Challenger:output.best,Kestrel:rivals.Kestrel,Cross:rivals.Cross})){
    const records=get(w)
    const by=Object.fromEntries(enemies.map(k=>[k,score(records.filter(r=>r.enemy===k))]))
    const delta=interval(broad(records),broad(reference),4000,hold)
    output.results[key]={by,broad:score(broad(records)),delta,records}
    console.log(key,w.build.tank,'Kestrel',by.Kestrel.w,by.Kestrel.l,by.Kestrel.d,'broad',output.results[key].broad.points,delta)
  }
  checkpoint('complete',usage)
},Number(process.env.S4_MAX_WORKERS||2))
