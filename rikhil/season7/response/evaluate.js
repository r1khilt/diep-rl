import assert from 'node:assert/strict'
import {read,save,file} from '../../season6/common.js'
import {existsSync} from 'node:fs'
import {job,summarize} from '../league.js'
import {withPool} from '../../season4/pool.js'
import {interval} from '../stats.js'
import {signature} from '../contact/shard.js'
import {names,select} from '../contact/index.js'
import {predict,choose,validate} from './index.js'

export function schedule({seed,n,limit,train,held,modes}){
  const enemies=[...train,...held]
  assert.ok(new Set(enemies).size===8&&enemies.length===8&&modes.length===4)
  assert.ok(Number.isSafeInteger(n)&&n>0&&n<=256&&Number.isInteger(limit)&&limit>=320&&limit<=1500)
  assert.ok(Number.isInteger(seed)&&seed>=1248000000&&seed+32*n<=1250000000)
  return Array.from({length:32*n},(_,i)=>({seed:seed+i,enemy:enemies[i%8],condition:modes[(i>>3)%4]}))
}

export function packet(c,result,seed,n,limit=1500){
  assert.equal(result.hash,signature(c))
  const {response,...pilot}=result.model
  assert.deepEqual(pilot,c.pilot)
  assert.equal(response.start,c.start)
  assert.ok(names[result.fixed]&&result.fixed>0)
  validate(response.model)
  const actor=q=>({...pilot,response:{start:c.start,model:q,collect:true}})
  const models={
    Intercept:pilot,Fixed:{...pilot,contact:{start:c.start,code:result.fixed,collect:true}},
    Ridge:{...pilot,contact:{...result.ridge,collect:true}},Response:actor(response.model),
    Greedy:actor({...response.model,risk:0,margin:0})
  }
  const spec={seed,n,limit,train:Object.keys(c.train),held:Object.keys(c.held),modes:c.modes,
    rivals:{...c.train,...c.held},models}
  schedule(spec)
  return spec
}
const signatureOf=g=>[g.result,g.hp,g.hurt,g.first,g.ticks,g.timeout]
export function analyze(spec,records){
  const starts=schedule(spec),stats={}
  const {Intercept,Response,Fixed,Ridge,Greedy}=records
  const codes=new Map()
  for(const id of Object.keys(spec.models)){
    const games=records[id],policy=spec.models[id]
    const counts=names.map(()=>0),transitions=names.slice(0,3).map(()=>[0,0,0])
    let changed=0
    assert.equal(games.length,starts.length*2)
    for(const [i,g] of games.entries()){
      const s=starts[i>>1]
      assert.deepEqual([g.seed,g.seat,g.condition,g.enemy],[s.seed,i%2,s.condition,s.enemy])
      transitions[1-Intercept[i].result][1-g.result]++
      const d=g.sample
      if(id==='Intercept')continue
      assert.equal(d.frames,g.ticks)
      assert.deepEqual(d.x,Fixed[i].sample.x)
      assert.equal(d.at,Fixed[i].sample.at)
      const selected=!d.x?0:policy.response?choose(predict(policy.response.model,d.x),policy.response.model):
        policy.contact.model?select(policy.contact.model,d.x):policy.contact.code
      assert.equal(d.code,selected)
      counts[d.code]++
      changed+=d.changed
      if(!d.changed||d.code===0)assert.deepEqual(signatureOf(g),signatureOf(Intercept[i]))
      const key=i+'-'+d.code
      if(codes.has(key))assert.deepEqual(signatureOf(g),codes.get(key),'Equal option diverged')
      codes.set(key,signatureOf(g))
    }
    const scoped=fn=>{
      const rows=games.filter(fn)
      return {...summarize(rows),delta:interval(rows,Intercept.filter(fn),4000,spec.seed)}
    }
    stats[id]={...scoped(()=>true),transitions,...(id==='Intercept'?{}:{counts,changed}),
      seen:scoped(g=>spec.train.includes(g.enemy)),held:scoped(g=>spec.held.includes(g.enemy))}
  }
  for(const [k,g] of Object.entries({Fixed,Ridge,Greedy})){
    stats.Response['vs'+k]=interval(Response,g,4000,spec.seed)
    stats.Response['switchesFrom'+k]=Response.filter((q,i)=>q.sample.code!==g[i].sample.code).length
  }
  return stats
}

export async function evaluate(spec,output){
  const plan=schedule(spec),ids=Object.keys(spec.models)
  const records=Object.fromEntries(ids.map(k=>[k,[]]))
  const usage=await withPool(async(play,usage)=>{
    const batch=Math.max(4,usage.workers*2)
    for(let i=0;i<plan.length;i+=batch){
      if(existsSync(file('runs/s7/STOP')))throw Error('Stopped')
      const block=plan.slice(i,i+batch)
      const jobs=block.flatMap(q=>[0,1].flatMap(seat=>ids.map(id=>
        job(spec.models[id],spec.rivals[q.enemy],q.seed,seat,q.condition,spec.limit))))
      const rows=await play(jobs)
      for(const [j,g] of rows.entries()){
        const enemy=block[Math.floor(j/(2*ids.length))].enemy
        records[ids[j%ids.length]].push({...g,enemy})
      }
      console.log(usage.jobs,usage.ticks,Math.round(usage.ms))
      if(output&&i%(4*batch)===0)save(output,{done:false,usage,records})
    }
  },process.env.S4_DEDICATED==='1'?Number(process.env.S4_MAX_WORKERS||2):2)
  const stats=analyze(spec,records)
  const result={seed:spec.seed,n:spec.n,limit:spec.limit,usage,records,stats,done:true}
  if(output)save(output,result)
  return result
}

if(import.meta.main){
  const [name,input,fit,seed,n,limit]=process.argv.slice(2)
  assert.match(name,/^response-[a-z0-9-]+$/)
  if(fit){
    const p=packet(read(input),read(fit),+seed,+n,limit?+limit:1500)
    save('runs/s7/'+name+'-in.json',p)
    console.log(name,schedule(p).length*10,'games')
  }else await evaluate(read(input),'runs/s7/'+name+'.json')
}
