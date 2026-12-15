import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {job,summarize} from '../league.js'
import {interval} from '../stats.js'
import {signature} from './shard.js'
import {compile} from './network.js'

export function packet(c,fit,seed,n,limit=1500){
  assert.equal(signature(c),fit.hash)
  const {intercept,...pilot}=fit.model
  assert.deepEqual(pilot,c.pilot)
  assert.equal(intercept.mode,'learned')
  const {x,p}=fit.report.reference
  compile(intercept.net)(x).forEach((v,i)=>assert.ok(Math.abs(v-p[i])<2e-5,'Network export mismatch'))
  const spec={seed,n,limit,modes:c.modes,train:Object.keys(c.train),held:Object.keys(c.held),
    rivals:{...c.train,...c.held},models:{SafeStill:pilot,Coast:{...pilot,intercept:{mode:'coast',collect:true}},
      Intercept:{...pilot,intercept:{...intercept,collect:true}}}}
  schedule(spec)
  return spec
}
export function schedule({seed,n,limit,modes,train,held}){
  const names=[...train,...held],count=n*modes.length*names.length
  assert.ok(names.length===8&&new Set(names).size===8&&modes.length===4)
  assert.ok(Number.isInteger(seed)&&Number.isInteger(n)&&n>0&&n<=256&&seed>=1188000000&&seed+count<=1190000000)
  assert.ok(Number.isInteger(limit)&&limit>100&&limit<=1500)
  return Array.from({length:count},(_,i)=>({seed:seed+i,enemy:names[i%names.length],
    condition:modes[Math.floor(i/names.length)%modes.length]}))
}
export function analyze(spec,records){
  const {seed,held}=spec,starts=schedule(spec)
  const {SafeStill,Coast,Intercept}=records
  const stats={}
  for(const [id,rows] of Object.entries(records)){
    assert.equal(rows.length,starts.length*2)
    const totals={frames:0,active:0,adjusted:0,changed:0,shift:0}
    const matrix=Array.from({length:3},()=>[0,0,0])
    for(const [i,g] of rows.entries()){
      const {enemy,condition,seed}=starts[i>>1]
      assert.deepEqual([g.enemy,g.condition,g.seed,g.seat],[enemy,condition,seed,i%2])
      matrix[1-SafeStill[i].result][1-g.result]++
      if(id==='SafeStill')continue
      const s=g.sample
      assert.ok(s.frames===g.ticks&&s.active<=s.frames&&s.changed<=s.active)
      for(const k of Object.keys(totals))totals[k]+=s[k]
      if(!s.changed){
        const out=r=>[r.result,r.ticks,r.timeout,r.hp,r.hurt,r.first]
        assert.deepEqual(out(g),out(SafeStill[i]))
      }
    }
    function subset(mask){
      const own=rows.filter(mask),base=SafeStill.filter(mask)
      return {...summarize(own),delta:interval(own,base,4000,seed)}
    }
    const group={seen:subset(r=>!held.includes(r.enemy)),held:subset(r=>held.includes(r.enemy)),
      mirrors:subset(r=>['SafeStill','Tidal'].includes(r.enemy))}
    const byMode=Object.fromEntries(spec.modes.map(k=>[k,subset(r=>r.condition===k)]))
    const opponents=Object.fromEntries([...spec.train,...held].map(k=>[k,summarize(rows.filter(r=>r.enemy===k))]))
    stats[id]={...subset(()=>true),group,byMode,opponents,matrix,...(id==='SafeStill'?{}:{totals})}
  }
  stats.Intercept.vsCoast=interval(Intercept,Coast,4000,seed)
  return stats
}
export async function evaluate(name,spec){
  assert.match(name,/^intercept-[a-z0-9-]+$/)
  const starts=schedule(spec),ids=Object.keys(spec.models)
  const records=Object.fromEntries(ids.map(k=>[k,[]]))
  const saveRun=(done,usage,stats)=>save('runs/s7/'+name+'.json',{seed:spec.seed,n:spec.n,limit:spec.limit,
    done,usage,records,stats})
  await withPool(async(play,usage)=>{
    const batch=Math.max(8,usage.workers*3)
    for(let j=0;j<starts.length;j+=batch){
      if(existsSync(file('runs/s7/STOP')))throw Error('Stopped')
      const chunk=starts.slice(j,j+batch)
      const games=await play(chunk.flatMap(s=>[0,1].flatMap(seat=>ids.map(id=>
        job(spec.models[id],spec.rivals[s.enemy],s.seed,seat,s.condition,spec.limit)))))
      for(const [i,g] of games.entries()){
        records[ids[i%ids.length]].push({...g,enemy:chunk[Math.floor(i/(2*ids.length))].enemy})
      }
      console.log(name,usage.jobs,usage.ticks,Math.round(usage.ms))
      if(j%(batch*4)===0)saveRun(false,usage)
    }
    const stats=analyze(spec,records)
    saveRun(true,usage,stats)
    for(const [k,q] of Object.entries(stats))console.log(k,q.w,q.l,q.d,q.delta)
  },Number(process.env.S4_MAX_WORKERS||3))
}
if(import.meta.main){
  const [name,input,fit,seed,n,limit]=process.argv.slice(2)
  assert.match(name,/^intercept-[a-z0-9-]+$/)
  if(fit){
    const spec=packet(read(input),read(fit),+seed,+n,limit?+limit:1500)
    save('runs/s7/'+name+'-in.json',spec)
    console.log(name,schedule(spec).length*6,'games')
  }else await evaluate(name,read(input))
}
