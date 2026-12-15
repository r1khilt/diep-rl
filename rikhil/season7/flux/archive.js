// Reconstruct every W/L/D result and paired confidence interval without
// generating new games or reading the adjacent simulator.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {design,digest,replay} from '../matched.js'
import {checkpoint,checkRemote,homeRows,estimates,arms,config,pilot,primary,away,bench} from './arena.js'
import {training,held} from './recipe.js'
import {schedule} from '../memory/schedule.js'

const trained=['control','both','double']
const source=id=>'season7/flux/'+id+'.json'
export function trainingPlan(){
  const {draw}=schedule(config)
  const rivals=Object.values(training),entries=[]
  assert.deepEqual(rivals,config.rivals)
  for(let step=0;step<config.updates;step++){
    const {jobs}=draw(step,{})
    assert.equal(jobs.length,config.batch)
    for(let i=0;i<jobs.length;i+=2){
      const a=jobs[i],b=jobs[i+1]
      assert.equal(a.seat,0)
      assert.equal(b.seat,1)
      assert.equal(a.seed,b.seed)
      assert.equal(a.condition,b.condition)
      const foe=rivals.indexOf(a.policies[1])
      assert.ok(foe>=0&&b.policies[1]===rivals[foe])
      entries.push([a.seed,foe,a.condition])
    }
  }
  assert.equal(entries.length,new Set(entries.map(q=>q[0])).size)
  return digest(entries)
}

// The secondary runner orders by layout before rival, and both camera
// conditions replay the same 24 layouts.
export function secondary(){
  const {seed,modes,n}=away
  return modes.flatMap(condition=>Array.from({length:n},(_,i)=>Object.keys(bench)
    .flatMap(enemy=>[0,1].map(seat=>({condition,seed:seed+i,seat,enemy})))).flat())
}
function pack(list){
  return list.map(g=>g.timeout?-g.ticks:g.ticks)
}
function restore(list,times,cap){
  assert.equal(list.length,times.length)
  return list.map((g,i)=>{
    const duration=times[i],ticks=Math.abs(duration),timeout=duration<0
    assert.ok(Number.isSafeInteger(ticks)&&ticks>=1&&ticks<=cap)
    assert.ok(!timeout||g.result===0&&ticks===cap)
    assert.ok([-1,0,1].includes(g.result))
    return {...g,ticks,timeout}
  })
}
export function frozen(id){
  return trained.includes(id)?read(source(id)):checkpoint(id).model
}
export function verify(q,deep=true){
  assert.deepEqual(q.arms,arms)
  assert.deepEqual(q.training,Object.keys(training))
  assert.deepEqual(q.held,Object.keys(held))
  assert.deepEqual([q.primary,q.away],[design(primary),design(away)])
  assert.equal(q.recipe,digest(config))
  assert.equal(q.roster,digest(bench))
  if(deep)assert.equal(q.plan,trainingPlan())
  const home={},foreign={},starts=secondary()
  for(const id of arms){
    const p=q.models[id],model=frozen(id)
    assert.equal(p.hash,digest(model))
    if(trained.includes(id)){
      const {memory,...rest}=model
      assert.deepEqual(rest,pilot)
      assert.equal(memory.scheme,'flux')
      assert.equal(memory.explore,undefined)
      assert.equal(p.usage.jobs,config.updates*config.batch)
      assert.equal(p.updates.length,config.updates)
      let total=0
      for(const row of p.updates){
        const [w,l,d,ticks]=row
        assert.ok(row.every(x=>Number.isSafeInteger(x)&&x>=0))
        assert.equal(w+l+d,config.batch)
        assert.ok(ticks>0&&ticks<=config.batch*config.limit)
        total+=ticks
      }
      assert.equal(total,p.usage.ticks)
      assert.ok(p.decisions>0&&p.decisions<=total)
      if(id!=='control')assert.ok(p.maxError>=0&&p.maxError<.001)
      if(id==='double')assert.deepEqual(memory.q,{epsilon:0})
      else assert.equal(memory.q,undefined)
    }
    for(const stream of ['full','sampled']){
      const t=p[stream]
      assert.ok(t.mean>0&&t.p50>0&&t.p50<=t.p95&&t.p95<=t.p99)
      assert.ok(t.changed>=0&&t.changed<=1&&Number.isSafeInteger(t.calls)&&t.calls>0)
      assert.equal(t.calls,q.models.pilot[stream].calls)
    }
    assert.equal(p.away.length,starts.length)
    home[id]=restore(replay(q.primary,p.home),p.homeTicks,primary.limit)
    foreign[id]=restore(starts.map((g,i)=>({...g,result:p.away[i]})),p.awayTicks,away.limit)
    for(const [k,rows] of [['primary',home[id]],['secondary',foreign[id]]]){
      assert.equal(rows.length,p[k].jobs)
      assert.equal(rows.reduce((s,r)=>s+r.ticks,0),p[k].ticks)
    }
  }
  if(deep)assert.deepEqual(q.stats,{...estimates(home),...estimates(foreign)})
  return {home,foreign}
}
export function archive(){
  const q=read('runs/s7/flux-timing.json')
  q.recipe=digest(config)
  q.plan=trainingPlan()
  q.roster=digest(bench)
  const reference=new Map()
  for(const id of arms){
    const r=checkpoint(id),p=q.models[id]
    assert.equal(digest(r.model),p.hash)
    if(trained.includes(id)){
      p.updates=r.history?r.history.map(({record:{w,l,d,ticks}},i)=>{
        assert.equal(r.history[i].update??r.history[i].iter,i+1)
        return [w,l,d,ticks]
      }):r.updates
      if(r.torch)p.torch=r.torch
      save(source(id),r.model)
    }
    const secondary=read('runs/s7/flux-away-'+id+'.json')
    const first=homeRows(id),second=checkRemote(id,secondary,reference)
    assert.deepEqual(p.home,first.map(g=>g.result))
    assert.deepEqual(p.away,second.map(g=>g.result))
    p.primary=read('runs/s7/flux-test-'+id+'.json').usage
    p.secondary=secondary.usage
    p.homeTicks=pack(first)
    p.awayTicks=pack(second)
  }
  verify(q)
  save('dashboard/s7-flux.json',q)
  console.log('Verified',q.plan,arms.length,'arms')
}
if(import.meta.main)archive()
