// Rebuild the exact collection schedule, verify all seven potential outcomes
// and keep every start and both seats together across every data split.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {stages,packet,classes} from './recipe.js'
import {actions} from './options.js'
import {features,items,depth,limit} from './sense.js'
import {schedule} from './shard.js'
export const familyNames=['heavy','spin','rapid','split']
const row=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(x=>Number.isInteger(x)&&Math.abs(x)<=120)
export function verify(c,p){
  assert.equal(p.done,true)
  assert.equal(p.hash,digest(c))
  const tasks=schedule(c)
  assert.equal(tasks.length,p.rows.length)
  let jobs=0,ticks=0
  for(const [i,r] of p.rows.entries()){
    const {seed,rival,mode,seat,choice,history,family,t,outcomes}=r
    assert.deepEqual({seed,rival,mode,seat},tasks[i])
    if(family){
      assert.ok(familyNames.includes(family))
      assert.ok(history.length>=4&&history.length<=depth)
      assert.equal(choice,0)
      assert.ok(Number.isInteger(t)&&t>=16&&t<c.limit)
      for(const [v,tokens] of history){
        assert.ok(row(v,features))
        assert.ok(tokens.length<=limit&&tokens.every(q=>row(q,items)))
      }
      assert.deepEqual(history.at(-1)[0].slice(0,4),familyNames.map(x=>x===family?60:0))
    }else assert.ok([choice,t,history].every(q=>q===undefined))
    assert.equal(outcomes.length,family&&!c.audit?actions.length:1)
    for(const [arm,g] of outcomes.entries()){
      const [z,n,hp,foe,changes]=g
      assert.ok(g.length===5&&Number.isInteger(n)&&n>0&&n<=c.limit)
      assert.ok(Number.isFinite(hp)&&Number.isFinite(foe))
      assert.equal(z,Number(hp>0)-Number(foe>0))
      if(hp>0&&foe>0)assert.equal(n,c.limit)
      assert.ok(Number.isInteger(changes)&&changes>=0&&changes<=n&&(arm||!changes))
      if(!changes)assert.deepEqual(g,outcomes[0])
      jobs++
      ticks+=n
    }
  }
  assert.equal(jobs,p.usage.jobs)
  assert.equal(ticks,p.usage.ticks)
  return {jobs,ticks}
}
export function merge(stage,shards){
  assert.ok(Object.hasOwn(stages,stage))
  const design=packet(stage)
  assert.equal(shards.length,design.parts)
  const usage={jobs:0,ticks:0},sources=[]
  for(const [i,p] of shards.entries()){
    const totals=verify(packet(stage,i),p)
    for(const k of Object.keys(usage))usage[k]+=totals[k]
    sources.push({config:p.hash,data:digest(p.rows),...totals})
  }
  const rows=shards.flatMap(p=>p.rows).sort((a,b)=>a.seed-b.seed||a.seat-b.seat)
  const all=schedule({...design,parts:1,part:0})
  assert.equal(rows.length,all.length)
  for(const [i,r] of rows.entries())assert.equal(2*r.seed+r.seat,2*all[i].seed+all[i].seat)
  return {stage,usage,sources,rows}
}
export const source=stage=>merge(stage,Array.from({length:packet(stage).parts},(_,i)=>read('runs/s7/sextant-'+stage+'-'+i+'.json')))
export function representation(stage,data){
  const {rows,usage,sources}=data
  assert.ok(stage===data.stage&&!packet(stage).audit)
  const samples=rows.map(q=>[q.history??[],q.outcomes.map(([z,,hp,foe])=>[z,(hp-foe)/180])])
  // A whole policy variant per class is withheld in the local pilot.
  // At scale the development packet has separate starts and all-new actors.
  const hold=stage==='pilot'?rows.map(r=>r.rival.endsWith('V1')):undefined
  return {stage,usage,sources,actions,familyNames,samples,hold}
}
export function guard(data){
  const observed={}
  let hits=0,target=0,other=0
  for(const r of data.rows){
    const selected=classes.includes(r.rival)
    target+=+selected
    if(!r.family)continue
    const q=observed[r.rival]??={}
    q[r.family]=(q[r.family]||0)+1
    if(selected)hits++
    else other++
  }
  return {observed,hits,target,other,untargeted:data.rows.length-target,usage:data.usage,sources:data.sources}
}
if(import.meta.main){
  for(const stage of process.argv.slice(2)){
    const d=source(stage)
    console.log(stage,d.usage,d.rows.length,d.rows.filter(r=>r.family).length)
    if(packet(stage).audit){
      console.log(guard(d))
      save('runs/s7/sextant-'+stage+'-summary.json',guard(d))
    }else save('runs/s7/sextant-'+stage+'-data.json',representation(stage,d))
  }
}
