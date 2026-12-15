import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {job,summarize} from '../league.js'
import {interval} from '../stats.js'
import {names,select} from './index.js'
import {signature} from './shard.js'

export function schedule({seed,n,limit,modes,train,held}){
  const roster=[...train,...held],count=n*roster.length*modes.length
  assert.ok(roster.length===8&&new Set(roster).size===8&&modes.length===4)
  assert.ok(Number.isInteger(n)&&n>=1&&n<=256&&Number.isInteger(limit)&&limit>=320&&limit<=1500)
  assert.ok(Number.isInteger(seed)&&seed>=1228000000&&seed+count<=1230000000)
  return Array.from({length:count},(_,j)=>({seed:seed+j,enemy:roster[j%8],condition:modes[Math.floor(j/8)%4]}))
}
export function packet(c,fit,seed,n,limit=1500){
  assert.equal(signature(c),fit.hash)
  const {contact,...base}=fit.model
  assert.deepEqual(base,c.pilot)
  assert.equal(contact.start,c.start)
  assert.ok(fit.fixed>0&&names[fit.fixed])
  const actor=q=>({...base,contact:{start:c.start,...q,collect:true}})
  const spec={seed,n,limit,modes:c.modes,train:Object.keys(c.train),held:Object.keys(c.held),
    rivals:{...c.train,...c.held},models:{Intercept:base,
      Fixed:actor({code:fit.fixed}),Contact:actor(contact),
      Greedy:actor({model:{...contact.model,margin:0,risk:0}})}}
  schedule(spec)
  return spec
}
export function analyze(spec,records){
  const tasks=schedule(spec),base=records.Intercept
  const stats={}
  assert.equal(base.length,tasks.length*2)
  for(const [k,rows] of Object.entries(records)){
    assert.equal(rows.length,base.length)
    const counts=names.map(()=>0),matrix=Array.from({length:3},()=>[0,0,0])
    let inactive=0,changed=0
    for(const [i,g] of rows.entries()){
      const {seed,condition,enemy}=tasks[i>>1]
      assert.deepEqual([g.seed,g.condition,g.enemy,g.seat],[seed,condition,enemy,i%2])
      matrix[1-base[i].result][1-g.result]++
      if(k==='Intercept')continue
      const p=spec.models[k].contact,q=g.sample
      assert.ok(q.frames===g.ticks&&q.changed<=q.active&&q.active<=q.frames)
      assert.equal(q.code,q.x?(p.model?select(p.model,q.x):p.code):0)
      assert.deepEqual(q.x,records.Fixed[i].sample.x)
      assert.equal(q.at,records.Fixed[i].sample.at)
      counts[q.code]++
      changed+=q.changed
      if(!q.changed){
        inactive++
        const outcome=g=>[g.result,g.ticks,g.timeout,g.hp,g.hurt,g.first]
        assert.deepEqual(outcome(g),outcome(base[i]))
      }
    }
    const compare=fn=>{
      const selected=rows.filter(fn)
      return {...summarize(selected),delta:interval(selected,base.filter(fn),4000,spec.seed)}
    }
    stats[k]={...compare(()=>true),matrix,
      byMode:Object.fromEntries(spec.modes.map(m=>[m,compare(g=>g.condition===m)])),
      seen:compare(g=>spec.train.includes(g.enemy)),held:compare(g=>spec.held.includes(g.enemy)),
      ...(k==='Intercept'?{}:{counts,inactive,changed})}
  }
  stats.Contact.vsFixed=interval(records.Contact,records.Fixed,4000,spec.seed)
  return stats
}
export async function evaluate(name,spec){
  assert.match(name,/^contact-[a-z0-9-]+$/)
  const tasks=schedule(spec),ids=Object.keys(spec.models),records=Object.fromEntries(ids.map(k=>[k,[]]))
  await withPool(async(play,usage)=>{
    const batch=Math.max(8,usage.workers*2)
    const checkpoint=(done,stats)=>save('runs/s7/'+name+'.json',{seed:spec.seed,n:spec.n,limit:spec.limit,
      done,usage,records,stats})
    for(let j=0;j<tasks.length;j+=batch){
      if(existsSync(file('runs/s7/STOP')))throw Error('Stopped')
      const chunk=tasks.slice(j,j+batch)
      const games=await play(chunk.flatMap(s=>[0,1].flatMap(seat=>ids.map(id=>
        job(spec.models[id],spec.rivals[s.enemy],s.seed,seat,s.condition,spec.limit)))))
      for(const [i,g] of games.entries()){
        records[ids[i%ids.length]].push({...g,enemy:chunk[Math.floor(i/(2*ids.length))].enemy})
      }
      console.log(name,usage.jobs,usage.ticks,Math.round(usage.ms))
      if(j%(batch*4)===0)checkpoint(false)
    }
    const stats=analyze(spec,records)
    checkpoint(true,stats)
    for(const [k,q] of Object.entries(stats))console.log(k,q.w,q.l,q.d,q.delta,q.counts)
  },Number(process.env.S4_MAX_WORKERS||3))
}
if(import.meta.main){
  const [name,input,fit,seed,n,limit]=process.argv.slice(2)
  assert.match(name,/^contact-[a-z0-9-]+$/)
  if(fit){
    const spec=packet(read(input),read(fit),+seed,+n,limit?+limit:1500)
    save('runs/s7/'+name+'-in.json',spec)
    console.log(name,schedule(spec).length*8,'games')
  }else await evaluate(name,read(input))
}
