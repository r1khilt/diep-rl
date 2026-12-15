// Compact, public results. Raw rollouts stay private. Bind the deployed
// weights to the exact panel inputs including unmodified opponent policies.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {check,plan} from '../polar/bench.js'
import {digest} from '../matched.js'
import {types} from '../builds.js'
import {actions} from './options.js'
import {modes,best,compile} from './network.js'
import {guard,source,familyNames} from './data.js'
import {classes,packet} from './recipe.js'
import {panels,analyze} from './panel.js'
import {combine} from './away.js'
import {schedule} from './shard.js'

export const file=k=>'season7/sextant/'+k+'.json'
const scratch=k=>read('runs/s7/sextant-'+k+'.json')
export function compact(d){
  return {usage:d.usage,sources:d.sources,
    development:d.rows.filter(q=>q.rival.endsWith('V1')).map(q=>q.history??null),
    rows:d.rows.map(q=>[
    q.family?familyNames.indexOf(q.family):-1,q.outcomes.map(g=>g[0]),q.outcomes.map(g=>g[1])])}
}
export function reconstruct(fit,table){
  const {out:{evidence,setup,selected,fixtures},actors}=fit
  const c=packet('pilot'),tasks=schedule(c)
  assert.equal(setup.label,'pilot')
  assert.equal(table.sources.length,1)
  assert.equal(table.sources[0].config,digest(c))
  assert.equal(table.rows.length,tasks.length)
  const stats=Array.from({length:4},()=>Array(7).fill(0))
  const sizes=Array(4).fill(0)
  const results=[]
  let jobs=0,ticks=0,dev=0,base=0,chosen=0,oracle=0
  for(const [i,[family,scores,lengths]] of table.rows.entries()){
    assert.ok(Number.isInteger(family)&&family>=-1&&family<4)
    assert.equal(scores.length,family<0?1:actions.length)
    assert.equal(scores.length,lengths.length)
    assert.ok(scores.every(x=>[-1,0,1].includes(x)))
    assert.ok(lengths.every(x=>Number.isInteger(x)&&x>0&&x<=c.limit))
    jobs+=scores.length
    ticks+=lengths.reduce((s,v)=>s+v,0)
    if(tasks[i].rival.endsWith('V1')){
      const h=table.development[dev]
      assert.equal(Boolean(h),family>=0)
      if(h)assert.deepEqual(h.at(-1)[0].slice(0,4),familyNames.map((_,i)=>i===family?60:0))
      results.push(scores)
      dev++
      const a=family<0?0:best(actors.family.table[family])
      chosen+=(1+scores[a])/2
      base+=(1+scores[0])/2
      oracle+=(1+Math.max(...scores))/2
    }else if(family>=0){
      sizes[family]++
      for(const [j,r] of scores.entries())stats[family][j]+=(1+r)/2
    }
  }
  assert.deepEqual(table.usage,{jobs,ticks})
  assert.equal(setup.dev,dev)
  assert.equal(table.development.length,dev)
  assert.deepEqual(setup.example.map(i=>table.development[i]),fixtures)
  assert.equal(setup.train+dev,tasks.length)
  assert.equal(setup.eligible,sizes.reduce((s,x)=>s+x,0))
  const mapping={}
  for(const [k,f] of familyNames.entries()){
    const means=stats[k].map(v=>v/sizes[k])
    const average=means.reduce((s,v)=>s+v,0)/means.length
    for(const [j,x] of means.entries())assert.ok(Math.abs(actors.family.table[k][j]-(x-average))<2e-7)
    mapping[f]={action:actions[best(means)],examples:sizes[k],means}
  }
  assert.equal(evidence.family.score,chosen/dev)
  assert.equal(selected,modes.reduce((a,b)=>evidence[b].score>evidence[a].score?b:a))
  for(const name of modes){
    const q=evidence[name],policy=actors[name]
    assert.equal(q.hash,digest(policy))
    const forward=compile(policy)
    const score=table.development.reduce((s,h,i)=>s+(1+results[i][h?best(forward(h)):0])/2,0)
    assert.equal(score/dev,q.score)
    for(const [i,h] of fixtures.entries()){
      const prediction=forward(h)
      for(const [j,p] of prediction.entries())assert.ok(Math.abs(p-q.trace[i][j])<2e-6)
    }
  }
  return {mapping,dev,base:base/dev,oracle:oracle/dev,
    scores:Object.fromEntries(modes.map(k=>[k,evidence[k].score]))}
}
function classPanel(row){
  const {candidate,reference,delta}=row
  return {score:candidate.mean,base:reference.mean,delta,record:[candidate.w,candidate.l,candidate.d],
    prior:[reference.w,reference.l,reference.d]}
}
export function reducePanel(result){
  const format=rows=>Object.fromEntries(Object.entries(rows).map(([k,q])=>[k,classPanel(q)]))
  return {all:classPanel(result.classes),classes:format(result.byClass),conditions:format(result.byMode)}
}
export function overview(fit,table,detector,live,away,extra,cost){
  const pilot=reconstruct(fit,table)
  assert.equal(detector.sources[0].config,digest(packet('guard')))
  assert.equal(detector.other,0)
  assert.equal(detector.untargeted+detector.target,detector.usage.jobs)
  const usage={jobs:0,ticks:0},reports={}
  const add=q=>{for(const k of ['jobs','ticks'])usage[k]+=q.usage[k]}
  add(detector)
  add(table)
  const designs=panels(fit)
  assert.deepEqual(Object.keys(live),Object.keys(designs))
  for(const [name,packet] of Object.entries(live)){
    const spec=designs[name]
    const q=analyze(spec,packet)
    const game=check(spec,packet)
    const changes={}
    for(const name of ['Sextant','Recurrent']){
      const diff=game[name].filter((r,i)=>!classes.includes(r.enemy)&&
        (r.result!==game.Equinox[i].result||r.ticks!==game.Equinox[i].ticks))
      changes[name]={count:diff.length,others:[...new Set(diff.map(g=>g.enemy))]}
    }
    reports[name]={Sextant:reducePanel(q.SextantOverEquinox),Recurrent:reducePanel(q.RecurrentOverEquinox),
      gap:classPanel(q.RecurrentOverSextant.classes),...(name==='full'?{changes}:{})}
    assert.equal(plan(spec).length*3,packet.usage.jobs)
    add(packet)
  }
  const {first,second,gap}=combine(fit,away,extra)
  for(const k of ['native','settled'])reports[k]={Sextant:reducePanel(first[k]),
    Recurrent:reducePanel(second[k]),gap:classPanel(gap[k].classes)}
  add(away)
  add(extra)
  const names=Object.fromEntries(Object.values(designs.full.bench).map(({build:b})=>[b.tank,types[b.tank].name]))
  const timing=Object.fromEntries(Object.entries(cost.results).map(([k,q])=>[k,q.medianCPU]))
  return {pilot,reports,usage,names,timing,frames:cost.frames}
}
if(import.meta.main){
  const fit=scratch('pilot-frozen')
  const table=compact(source('pilot')),detector=guard(source('guard'))
  const training=reconstruct(fit,table)
  console.log('Choices',Object.fromEntries(Object.entries(training.mapping).map(([k,q])=>[k,q.action])))
  if(process.argv[2]==='freeze'){
    save(file('pilot'),fit)
    save(file('returns'),table)
    save(file('guard'),detector)
    save('models/sextant.json',panels(fit).fresh.players.Sextant)
    save('models/sextantgru.json',panels(fit).fresh.players.Recurrent)
  }else{
    const live=Object.fromEntries(Object.keys(panels(fit)).map(k=>[k,scratch('check-'+k)]))
    const away=scratch('away'),extra=scratch('away-gru'),cost=scratch('cost')
    const record=overview(fit,table,detector,live,away,extra,cost)
    for(const [k,p] of Object.entries(live))save(file(k),p)
    save(file('away'),away)
    save(file('away-gru'),extra)
    save(file('cost'),cost)
    save('dashboard/s7-sextant.json',record)
    console.log(record.usage,record.reports.full.changes)
  }
}
