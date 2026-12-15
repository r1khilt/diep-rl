// Every causal policy has one and only one recorded path: either it
// refuses all offers or it takes the first one its network accepts.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {verify,schedule} from '../tandem/collect.js'
import {table} from '../polar/paired.js'
import {config,tag} from './recipe.js'
import {load,unpack} from './archive.js'
import {decision} from './index.js'

export const training={dev:'pilot',risk:'pilot',familiar:'train',transfer:'train',shift:'fast'}
export const archive=(stage,i)=>'season7/relay/'+stage+'-'+i+'.json'
export function spec(stage,variant='both'){
  const c=config(stage),{nets}=load(training[stage],variant)
  const {pilot,router,n,bench,conditions,limit,seed}=c
  const deploy=q=>({...pilot,relay:{...router,...q}})
  const players={Pilot:pilot,Rapid:{...pilot,...router},Delay:deploy({fixed:300})}
  for(const [id,fit] of Object.entries(nets))players[id[0].toUpperCase()+id.slice(1)]=deploy({nets:fit})
  return {seed,n,bench,conditions,players,limit}
}
export function index(w,r){
  if(w.trim)return +!!r.history.length
  if(!w.relay)return 0
  const take=decision(w.relay)
  return 1+r.history.findIndex(([t,x],i)=>take(unpack(x),t,i))
}
export function unpackPanel(stage,variant='both',get=i=>read(archive(stage,i))){
  const c=config(stage),p=spec(stage,variant),rows=[],seen=new Set()
  const step=Object.keys(c.bench).length*c.conditions.length
  const usage={jobs:0,ticks:0}
  for(let i=0;i<c.parts;i++){
    const input=config(stage,i),q=get(i)
    const counts=verify(input,q)
    usage.jobs+=counts.jobs
    usage.ticks+=counts.ticks
    for(const [j,task] of schedule(input).entries()){
      const key=task.seed*2+task.seat
      assert.ok(!seen.has(key))
      seen.add(key)
      const {enemy,seed}=task
      rows.push({g:{...task,tank:c.bench[enemy].build.tank},r:q.records[j],cell:(seed-c.seed)%step})
    }
  }
  assert.equal(seen.size,2*c.n*step)
  rows.sort((a,b)=>a.cell-b.cell||a.g.seed-b.g.seed||a.g.seat-b.g.seat)
  const games={}
  for(const [k,w] of Object.entries(p.players))games[k]=rows.map(({g,r})=>{
    const pick=index(w,r)
    const [result,ticks,hp]=r.rows[pick]
    return {...g,result,ticks,hp,pick}
  })
  return {spec:p,games,step,usage,rows}
}
if(import.meta.main){
  const [op,stage,variant='both']=process.argv.slice(2)
  assert.ok(['save','report'].includes(op)&&Object.hasOwn(training,stage))
  if(op==='save'){
    const packets=Array.from({length:config(stage).parts},(_,i)=>read('runs/s7/'+tag(stage,i)+'.json'))
    unpackPanel(stage,variant,i=>packets[i])
    for(const [i,q] of packets.entries())save(archive(stage,i),q)
  }
  const {spec:p,games,usage,rows}=unpackPanel(stage,variant)
  const best=rows.reduce((s,{r})=>s+(1+Math.max(...r.rows.map(q=>q[0])))/2,0)
  console.log(stage,usage,games.Pilot.length,'openings including seats, hindsight points',best)
  for(const [k,v] of Object.entries(games)){
    const {after:a,delta:d}=table(v,games.Rapid,p.seed,false)
    const change=table(v,games.Pilot,p.seed,false).delta
    const picks=Array(7).fill(0)
    for(const g of v)picks[g.pick]++
    console.log(k,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi,change.mean,change.lo,change.hi]
      .map(x=>(x*100).toFixed(3)),picks.join('/'))
  }
}
