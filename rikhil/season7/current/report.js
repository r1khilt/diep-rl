import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {read,save} from '../../season6/common.js'
import {summarize} from '../league.js'
import {optimizer,draw,gradient} from './es.js'
import {validate,batch,selection,candidates} from './train.js'
import {analyze,packet} from './evaluate.js'

const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const sum=(xs,f)=>xs.reduce((s,x)=>s+f(x),0)
const short=({w,l,d,points})=>({w,l,d,points})

// Rebuild every update from the saved differences and time-dependent schedule.
// This validates aggregation downstream of game returns without rerunning games.
export function replay(c,run){
  validate(c)
  assert.equal(run.phase,'done')
  assert.equal(run.seed,c.seed)
  assert.equal(run.variant,c.variant)
  const {history,trainingUsage,selectionUsage,usage}=run
  assert.ok(run.done===history.length&&run.done<=c.epochs)
  const state=optimizer(c),archive=[],difficulty=Object.fromEntries(c.diverse.map(k=>[k,.5]))
  for(const [i,h] of history.entries()){
    assert.equal(h.epoch,i+1)
    const slots=draw(c,i,difficulty,archive)
    const {noise}=batch(c,state,i,slots,h.sigma)
    const counts={}
    for(const {enemy} of slots)counts[enemy]=(counts[enemy]||0)+4
    assert.deepEqual(counts,Object.fromEntries(Object.entries(h.opponents).map(([k,v])=>[k,v.n])))
    assert.equal(sum(Object.values(h.opponents),v=>v.sum),h.totals.w+h.totals.d/2)
    assert.equal(h.totals.w+h.totals.l+h.totals.d,8*c.directions)
    assert.equal(h.deltas.length,c.directions)
    state.update(gradient(noise,h.deltas,h.sigma),h.rate)
    assert.deepEqual(state.w,h.w)
    for(const k of c.diverse){
      const q=h.opponents[k]
      if(q)difficulty[k]=.8*difficulty[k]+.2*q.sum/q.n
    }
    if((i+1)%c.archive===0)archive.push(h)
  }
  assert.deepEqual(state.ema,run.ema)
  assert.deepEqual(difficulty,run.difficulty)
  assert.equal(trainingUsage.jobs,c.directions*8*history.length)
  assert.equal(trainingUsage.ticks,sum(history,h=>h.totals.frames))
  const pool=candidates(c,history,state.ema),ids=Object.keys(pool),schedule=selection(c)
  const {records,chosen}=run.selection
  assert.equal(records.length,schedule.length*2*ids.length)
  assert.equal(selectionUsage.jobs,records.length)
  assert.equal(selectionUsage.ticks,sum(records,g=>g.ticks))
  for(const key of ['ticks','jobs'])assert.equal(usage[key],trainingUsage[key]+selectionUsage[key])
  for(const [i,g] of records.entries()){
    const {id,condition,seed,seat,enemy}=g
    const j=Math.floor(i/ids.length)
    assert.deepEqual({id,seat,seed,condition,enemy},{id:ids[i%ids.length],seat:j%2,...schedule[j>>1]})
  }
  const scores=ids.map(id=>({id,...short(summarize(records.filter(g=>g.id===id)))}))
    .sort((a,b)=>b.points-a.points||a.l-b.l)
  assert.equal(chosen,scores.find(g=>g.id!=='noop').id)
  assert.deepEqual(run.model,{...c.pilot,current:{...c.policy,weights:pool[chosen]}})
  return {seed:c.seed,scale:c.scale,variant:c.variant,configSHA256:digest(c),modelSHA256:digest(run.model),
    epochs:history.length,trainingUsage,selectionUsage,paired:trainingUsage.jobs/2,
    divergent:sum(history,h=>h.divergent),changedOutcomes:sum(history,h=>h.outcomePairs),chosen,scores}
}

export function compact(c,run,evaluation){
  const training=replay(c,run)
  const {seed,n,limit,usage,records,phase,chosen,trainSeed}=evaluation
  assert.equal(phase,'done')
  assert.equal(trainSeed,c.seed)
  assert.equal(chosen,training.chosen)
  const spec=packet(c,run,seed,n)
  assert.equal(limit,spec.limit)
  assert.deepEqual(Object.keys(records),Object.keys(spec.models))
  assert.equal(usage.jobs,sum(Object.values(records),rs=>rs.length))
  assert.equal(usage.ticks,sum(Object.values(records),rs=>sum(rs,g=>g.ticks)))
  const analysis=analyze(evaluation)
  assert.deepEqual(analysis,evaluation.stats)
  const scores={}
  for(const [id,q] of Object.entries(analysis)){
    const {interventions,delta,vsStateless,transitions}=q
    const groups=Object.fromEntries(Object.entries(q.groups).map(([k,g])=>[k,{...short(g),delta:g.delta}]))
    scores[id]={...short(q),delta,vsStateless,groups,transitions,interventions}
  }
  // Per-actor returns share the deterministic ordering from starts(), seat 0 first.
  const returns=Object.fromEntries(Object.entries(records).map(([k,g])=>[k,g.map(r=>r.result)]))
  return {training,confirmation:{seed,n,limit,usage,packetSHA256:digest(spec),scores,returns}}
}

if(import.meta.main){
  const [input,runPath,confirmPath,out]=process.argv.slice(2)
  const c=read(input),run=read(runPath)
  if(!confirmPath)console.log(replay(c,run))
  else{
    const result=compact(c,run,read(confirmPath))
    if(out==='local'){
      assert.equal(c.scale,'pilot')
      save('season7/current/local.json',run.model)
      save('season7/current/pilot.json',result)
    }else{
      assert.match(out,/^current-[a-z0-9-]+$/)
      save('runs/s7/'+out+'.json',result)
    }
    console.log(result.confirmation.scores.Current)
  }
}
