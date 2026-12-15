import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {job,summarize} from '../league.js'
import {interval} from '../stats.js'
import {actor,digest} from './config.js'
import {same,threads} from './shard.js'
import {compile} from './network.js'

export const actors=['Intercept','Orbitals','NoAction','Venture','Reward','Cascade']
export function schedule({seed,n,train,held,modes,limit}){
  const names=[...train,...held]
  assert.ok([seed,n,limit].every(Number.isSafeInteger)&&seed>=1378000000&&n>0&&
    seed+32*n<=1380000000&&limit>=300&&limit<=1500)
  assert.deepEqual(train,actors.slice(0,4))
  assert.ok(held.length===4&&new Set(names).size===8&&modes.length===4&&new Set(modes).size===4)
  const out=[]
  for(let i=0;i<n;i++)for(const condition of modes)for(const enemy of names)
    out.push({seed:seed+out.length,condition,enemy})
  return out
}
export function parity(model,reference){
  const predict=compile(model)
  for(const [i,x] of reference.x.entries()){
    const {mean,sd,id}=predict(x)
    for(let j=0;j<4;j++){
      assert.ok(Math.abs(mean[j]-reference.mean[i][j])<2e-5)
      assert.ok(Math.abs(sd[j]-reference.sd[i][j])<2e-5)
    }
    assert.equal(id,reference.pick[i])
  }
}
export function packet(c,fit,seed,n,limit=1500){
  assert.equal(digest(c),fit.usage.hash)
  assert.equal(fit.usage.jobs,6*fit.usage.starts)
  assert.ok(fit.usage.starts>0&&fit.usage.starts%64===0&&fit.usage.starts<=c.starts)
  const models={...c.train}
  for(const k of ['Reward','Cascade']){
    const {model,metrics}=fit[k]
    parity(model,metrics.reference)
    models[k]=actor(c,{model,collect:true})
  }
  const spec={seed,n,limit,train:Object.keys(c.train),held:Object.keys(c.held),
    modes:c.modes,rivals:{...c.train,...c.held},models}
  schedule(spec)
  return spec
}
export function analyze(spec,records){
  const starts=schedule(spec),stats={}
  assert.deepEqual(Object.keys(records),actors)
  const masks={all:()=>true,core:g=>spec.train.includes(g.enemy),held:g=>spec.held.includes(g.enemy)}
  const diff=(a,b,m)=>interval(records[a].filter(m),records[b].filter(m),4000,spec.seed)
  for(const [k,gs] of Object.entries(records)){
    assert.equal(gs.length,starts.length*2)
    const gate=['Reward','Cascade'].includes(k)
    const totals={frames:0,active:0,changed:0,picks:[0,0,0]}
    for(const [i,g] of gs.entries()){
      const t=starts[i>>1]
      assert.deepEqual([g.seed,g.enemy,g.seat,g.condition,g.limit],[t.seed,t.enemy,i%2,t.condition,spec.limit])
      assert.ok([-1,0,1].includes(g.result)&&g.ticks>0&&g.ticks<=spec.limit)
      if(!gate)continue
      const s=g.sample
      assert.equal(s.frames,g.ticks)
      assert.ok(s.changed<=s.active&&s.active<=s.frames)
      assert.deepEqual(s.first,records.Reward[i].sample.first)
      assert.equal(s.reaction,null)
      if(!s.changed)assert.deepEqual(same(g),same(records.Intercept[i]))
      for(const key of ['frames','active','changed'])totals[key]+=s[key]
      s.picks.forEach((v,j)=>totals.picks[j]+=v)
    }
    const group=m=>({...summarize(gs.filter(m)),delta:diff(k,'Intercept',m)})
    stats[k]={...Object.fromEntries(Object.entries(masks).map(([key,m])=>[key,group(m)])),
      byMode:Object.fromEntries(spec.modes.map(m=>[m,group(g=>g.condition===m)])),
      byEnemy:Object.fromEntries([...spec.train,...spec.held].map(e=>[e,group(g=>g.enemy===e)])),
      ...(gate?{totals}:{})}
  }
  stats.Cascade.vs=Object.fromEntries(actors.slice(1,-1).map(k=>[k,
    Object.fromEntries(Object.entries(masks).map(([key,m])=>[key,diff('Cascade',k,m)]))]))
  return stats
}
export async function evaluate(spec,output){
  const starts=schedule(spec),hash=digest(spec),records=Object.fromEntries(actors.map(k=>[k,[]]))
  const usage=await withPool(async(play,usage)=>{
    const batch=Math.max(4,usage.workers*2)
    for(let j=0;j<starts.length;j+=batch){
      if(existsSync(file('runs/s7/STOP')))throw Error('Stopped')
      const chunk=starts.slice(j,j+batch)
      const games=await play(chunk.flatMap(s=>[0,1].flatMap(seat=>actors.map(k=>
        job(spec.models[k],spec.rivals[s.enemy],s.seed,seat,s.condition,spec.limit)))))
      for(const [i,g] of games.entries()){
        const {enemy}=chunk[Math.floor(i/(2*actors.length))]
        records[actors[i%actors.length]].push({...g,enemy})
      }
      console.log(usage.jobs,usage.ticks,Math.round(usage.ms))
      if(output&&j%(batch*3)===0)save(output,{done:false,usage,hash,records})
    }
  },threads())
  const {seed,n,limit}=spec
  const stats=analyze(spec,records)
  const result={hash,seed,n,limit,done:true,usage,records,stats}
  if(output)save(output,result)
  for(const [k,s] of Object.entries(stats))console.log(k,s.all.points,s.core.points,s.held.points)
  return result
}
if(import.meta.main){
  const [name,config,fit,seed,n,limit]=process.argv.slice(2)
  if(name==='pilot'){
    const d='season7/cascade/work/'
    const spec=packet(read(d+'pilot-in.json'),read(d+'fit.json'),1378000000,2)
    save(d+'confirm-in.json',spec)
    await evaluate(spec,d+'confirm.json')
  }else{
    assert.match(name,/^cascade-[a-z0-9-]+$/)
    if(fit){
      const spec=packet(read(config),read(fit),+seed,+n,limit?+limit:1500)
      save('runs/s7/'+name+'-in.json',spec)
      console.log(name,schedule(spec).length*12,'games')
    }else await evaluate(read(config),'runs/s7/'+name+'.json')
  }
}
