import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {job,summarize} from '../league.js'
import {interval} from '../stats.js'
import {digest} from './config.js'
import {replay,verify,same} from './learn.js'
import {threads} from './train.js'

export const actors=['Intercept','Press','Sweep','Latest','Venture']
export const family=['Intercept','Orbitals','NoAction','Response']
export function schedule({seed,n,train,held,modes,limit}){
  const opponents=[...train,...held]
  assert.ok([seed,n,limit].every(Number.isSafeInteger)&&seed>=1328000000&&n>0&&
    seed+32*n<=1330000000&&limit>=300&&limit<=1500)
  assert.ok(train.length===4&&held.length===4&&new Set(opponents).size===8&&
    modes.length===4&&new Set(modes).size===4&&family.every(k=>opponents.includes(k)))
  const tasks=[]
  for(let i=0;i<n;i++)for(const condition of modes)for(const enemy of opponents){
    tasks.push({seed:seed+tasks.length,enemy,condition})
  }
  return tasks
}
export function packet(c,fit,seed,n,limit=1500){
  const {w,avg}=replay(c,fit)
  const wrap=q=>({...c.pilot,venture:{...q,collect:true}})
  const models={Intercept:c.pilot,Press:wrap({fixed:1}),Sweep:wrap({fixed:2}),
    Latest:wrap({w}),Venture:wrap({w:avg})}
  const spec={seed,n,limit,train:Object.keys(c.train),held:Object.keys(c.held),modes:c.modes,
    models,rivals:{...c.train,...c.held}}
  schedule(spec)
  return spec
}
export function analyze(spec,records){
  const tasks=schedule(spec),baseline=records.Intercept
  assert.deepEqual(Object.keys(records),actors)
  const masks={all:()=>true,family:g=>family.includes(g.enemy),held:g=>spec.held.includes(g.enemy)}
  // Hold the mode mix fixed. With few starts per opponent, allow the
  // opponent counts to vary within modes when estimating uncertainty.
  const paired=(a,b,mask)=>interval(records[a].filter(mask),records[b].filter(mask),4000,spec.seed)
  const stats={}
  for(const [id,gs] of Object.entries(records)){
    assert.equal(gs.length,tasks.length*2)
    const totals={frames:0,active:0,decisions:0,changed:0,chosen:[0,0,0]}
    const matrix=Array.from({length:3},()=>[0,0,0])
    for(const [i,g] of gs.entries()){
      const s=tasks[i>>1]
      assert.deepEqual([g.seed,g.enemy,g.condition,g.seat,g.limit],[s.seed,s.enemy,s.condition,i%2,spec.limit])
      assert.ok([-1,0,1].includes(g.result)&&g.ticks>0&&g.ticks<=spec.limit)
      matrix[1-baseline[i].result][1-g.result]++
      if(id==='Intercept')continue
      verify(g,{...s,seat:i%2,limit:spec.limit})
      assert.deepEqual(g.sample.first,records.Press[i].sample.first)
      assert.ok(!g.sample.g&&!g.sample.f)
      if(!g.sample.changed)assert.deepEqual(same(g),same(baseline[i]))
      for(const k of ['frames','active','decisions','changed'])totals[k]+=g.sample[k]
      for(let j=0;j<3;j++)totals.chosen[j]+=g.sample.chosen[j]
    }
    const group=mask=>({...summarize(gs.filter(mask)),delta:paired(id,'Intercept',mask)})
    stats[id]={...Object.fromEntries(Object.entries(masks).map(([k,m])=>[k,group(m)])),
      byMode:Object.fromEntries(spec.modes.map(k=>[k,group(g=>g.condition===k)])),
      byEnemy:Object.fromEntries([...spec.train,...spec.held].map(k=>[k,group(g=>g.enemy===k)])),
      matrix,...(id==='Intercept'?{}:{totals})}
  }
  stats.Venture.vs=Object.fromEntries(actors.slice(1,-1).map(id=>[id,
    Object.fromEntries(Object.entries(masks).map(([k,m])=>[k,paired('Venture',id,m)]))]))
  return stats
}
export async function evaluate(spec,output){
  const tasks=schedule(spec),records=Object.fromEntries(actors.map(k=>[k,[]]))
  const hash=digest(spec)
  const usage=await withPool(async(play,usage)=>{
    const batch=Math.max(4,2*usage.workers)
    for(let i=0;i<tasks.length;i+=batch){
      if(existsSync(file('runs/s7/STOP')))throw Error('Stopped')
      const chunk=tasks.slice(i,i+batch)
      const games=await play(chunk.flatMap(s=>[0,1].flatMap(seat=>actors.map(k=>
        job(spec.models[k],spec.rivals[s.enemy],s.seed,seat,s.condition,spec.limit)))))
      for(const [j,g] of games.entries()){
        const s=chunk[Math.floor(j/(2*actors.length))]
        records[actors[j%actors.length]].push({...g,enemy:s.enemy})
      }
      console.log(usage.jobs,usage.ticks,Math.round(usage.ms))
      if(output&&i%(batch*3)===0)save(output,{done:false,hash,records,usage})
    }
  },threads())
  const stats=analyze(spec,records)
  const {seed,n,limit}=spec
  const result={hash,seed,n,limit,done:true,records,usage,stats}
  if(output)save(output,result)
  for(const [k,v] of Object.entries(stats))console.log(k,v.all.points,v.family.points,v.held.points)
  return result
}
if(import.meta.main){
  const [name,config,fit,seed,n,limit]=process.argv.slice(2)
  if(name==='pilot'){
    const d='season7/venture/work/'
    const spec=packet(read(d+'pilot-in.json'),read(d+'pilot.json'),1328000000,2,1500)
    save(d+'confirm-in.json',spec)
    await evaluate(spec,d+'confirm.json')
  }else{
    assert.match(name,/^venture-[a-z0-9-]+$/)
    if(fit){
      const input=read(config)
      const spec=packet(input.config??input,read(fit),+seed,+n,limit?+limit:1500)
      save('runs/s7/'+name+'-in.json',spec)
      console.log(name,schedule(spec).length*10,'games')
    }else await evaluate(read(config),'runs/s7/'+name+'.json')
  }
}
