import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {job,summarize} from '../league.js'
import {interval} from '../stats.js'
import {compile as frozen} from '../intercept/network.js'
import {compile} from './network.js'
import {signature} from './shard.js'

export const core=['Intercept','Current']
const ids=['Intercept','Static','NoAction','RoundOne','Orbitals']
export function schedule({seed,n,extra,limit,train,held,modes}){
  const enemies=[...train,...held]
  const size=32*n+8*extra
  assert.ok(enemies.length===8&&new Set(enemies).size===8&&modes.length===4&&core.every(k=>train.includes(k)))
  assert.ok([seed,n,extra,limit].every(Number.isSafeInteger)&&n>0&&extra>=0&&limit>=320&&limit<=1500&&
    seed>=1278000000&&seed+size<=1280000000)
  const starts=[]
  for(const [count,names,panel] of [[n,enemies,'field'],[extra,core,'mirror']]){
    for(let j=0;j<count;j++)for(const condition of modes)for(const enemy of names)
      starts.push({seed:seed+starts.length,condition,enemy,panel})
  }
  return starts
}
export function parity(pilot,net,reference){
  const prior=frozen(pilot.intercept.net)(reference.x.slice(0,36))
  const fn=compile(net)(reference.x,prior)
  for(const a of [-1,0,1])fn(a).forEach((p,j)=>{
    assert.ok(Math.abs(p-reference.p[a][j])<3e-5,'Network export mismatch')
  })
}
export function packet(c,one,two,seed,n,extra=n,limit=1500){
  assert.equal(one.wave,1)
  assert.equal(two.wave,2)
  assert.equal(c.wave,2)
  assert.equal(signature(c),two.usage.hash)
  assert.equal(one.usage.hash,two.usage.prior.hash)
  assert.equal(one.usage.n,two.usage.prior.n)
  assert.deepEqual(one.model.orbitals.model,c.behavior)
  const pilot=c.pilot
  for(const run of [one,two]){
    const {orbitals,...base}=run.model
    assert.deepEqual(base,pilot)
    parity(pilot,orbitals.model,run.report.reference)
    parity(pilot,run.static,run.control.reference)
  }
  const actor=(model,blind=false)=>({...pilot,orbitals:{model,blind,collect:true}})
  const models={Intercept:pilot,Static:actor(two.static),NoAction:actor(two.model.orbitals.model,true),
    RoundOne:actor(one.model.orbitals.model),Orbitals:actor(two.model.orbitals.model)}
  const spec={seed,n,extra,limit,modes:c.modes,train:Object.keys(c.train),held:Object.keys(c.held),
    rivals:{...c.train,...c.held},models}
  schedule(spec)
  return spec
}
const result=g=>[g.ticks,g.result,g.hp,g.hurt,g.timeout,g.first]
export function analyze(spec,records){
  const tasks=schedule(spec),baseline=records.Intercept,stats={}
  assert.deepEqual(Object.keys(records),ids)
  const field=g=>g.panel==='field',mirror=g=>core.includes(g.enemy),held=g=>spec.held.includes(g.enemy)
  // Stratify by both mode and opponent. Every seed belongs to exactly one
  // matchup and both seats remain in the same bootstrap block.
  const stratify=rs=>rs.map(g=>({...g,condition:g.condition+'/'+g.enemy}))
  const diff=(a,b,mask)=>interval(stratify(a.filter(mask)),stratify(b.filter(mask)),4000,spec.seed)
  for(const [k,gs] of Object.entries(records)){
    assert.equal(gs.length,tasks.length*2)
    const changes={frames:0,active:0,changed:0},transitions=Array.from({length:3},()=>[0,0,0])
    for(const [i,g] of gs.entries()){
      const t=tasks[i>>1]
      assert.deepEqual([g.seed,g.condition,g.enemy,g.panel,g.seat],[t.seed,t.condition,t.enemy,t.panel,i%2])
      assert.ok([-1,0,1].includes(g.result)&&g.ticks<=spec.limit)
      transitions[1-baseline[i].result][1-g.result]++
      if(k==='Intercept')continue
      const s=g.sample
      assert.ok(s.frames===g.ticks&&s.active<=s.frames&&s.changed<=s.active&&s.randomized===0)
      for(const name of Object.keys(changes))changes[name]+=s[name]
      if(!s.changed)assert.deepEqual(result(g),result(baseline[i]))
    }
    const compare=mask=>({...summarize(gs.filter(mask)),delta:diff(gs,baseline,mask)})
    stats[k]={all:compare(()=>true),field:compare(field),mirror:compare(mirror),held:compare(held),
      byMode:Object.fromEntries(spec.modes.map(k=>[k,compare(g=>field(g)&&g.condition===k)])),
      rivals:Object.fromEntries([...spec.train,...spec.held].map(k=>[k,compare(g=>g.enemy===k)])),
      transitions,...(k==='Intercept'?{}:{changes})}
  }
  stats.Orbitals.ablations=Object.fromEntries(['Static','NoAction','RoundOne'].map(k=>[k,
    {field:diff(records.Orbitals,records[k],field),mirror:diff(records.Orbitals,records[k],mirror)}]))
  return stats
}

export async function evaluate(spec,output){
  const tasks=schedule(spec),records=Object.fromEntries(ids.map(id=>[id,[]]))
  const usage=await withPool(async(play,usage)=>{
    const batch=Math.max(4,usage.workers*2)
    for(let j=0;j<tasks.length;j+=batch){
      if(existsSync(file('runs/s7/STOP')))throw Error('Stopped')
      const chunk=tasks.slice(j,j+batch)
      const games=await play(chunk.flatMap(s=>[0,1].flatMap(seat=>ids.map(k=>
        job(spec.models[k],spec.rivals[s.enemy],s.seed,seat,s.condition,spec.limit)))))
      for(const [i,g] of games.entries()){
        const {enemy,panel}=chunk[Math.floor(i/(2*ids.length))]
        records[ids[i%ids.length]].push({...g,enemy,panel})
      }
      console.log(usage.jobs,usage.ticks,Math.round(usage.ms))
      if(output&&j%(batch*3)===0)save(output,{done:false,usage,records})
    }
  },process.env.S4_DEDICATED==='1'?Number(process.env.S4_MAX_WORKERS||3):3)
  const stats=analyze(spec,records)
  const result={seed:spec.seed,n:spec.n,extra:spec.extra,limit:spec.limit,done:true,usage,records,stats}
  if(output)save(output,result)
  for(const [id,s] of Object.entries(stats))console.log(id,s.field.points,s.mirror.points)
  return result
}

if(import.meta.main){
  const [name,input,one,two,seed,n,extra,limit]=process.argv.slice(2)
  assert.match(name,/^orbitals-[a-z0-9-]+$/)
  if(one){
    const spec=packet(read(input),read(one),read(two),+seed,+n,extra?+extra:+n,limit?+limit:1500)
    save('runs/s7/'+name+'-in.json',spec)
    console.log(name,schedule(spec).length*10,'games')
  }else await evaluate(read(input),'runs/s7/'+name+'.json')
}
