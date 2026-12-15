// A complete record of all terminal choices, plus the observable history
// for every development start. Simulation health margins are excluded.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {estimate} from '../polar/score.js'
import {digest} from '../matched.js'
import {packet} from './recipe.js'
import {source,representation,familyNames} from './data.js'
import {actions} from './options.js'
import {compile,modes,best} from './network.js'
import {schedule} from './shard.js'

const path=id=>'season7/sextant/scale-'+id+'.json'
export function summarize(c){
  const {stage,usage,sources,rows}=c
  assert.ok(stage==='dev'||stage==='train')
  const result={stage,usage,sources,input:digest(representation(stage,c)),rows:rows.map(r=>[
      r.family?familyNames.indexOf(r.family):-1,r.outcomes.map(g=>g[0]),r.outcomes.map(g=>g[1])])}
  if(stage==='dev')result.history=rows.map(r=>r.history??null)
  return result
}
export function verify(r,stage,expected){
  assert.equal(r.stage,stage)
  assert.equal(r.input,expected)
  const c=packet(stage)
  const jobs=schedule({...c,parts:1})
  assert.equal(r.rows.length,jobs.length)
  assert.equal(r.sources.length,c.parts)
  if(stage==='dev')assert.equal(r.history.length,jobs.length)
  const usage=r.sources.map(()=>({jobs:0,ticks:0}))
  const owner=new Map()
  for(const [i,s] of r.sources.entries()){
    const config=packet(stage,i)
    assert.equal(s.config,digest(config))
    assert.match(s.data,/^[a-f0-9]{64}$/)
    for(const {seed,seat} of schedule(config)){
      const key=seed*2+seat
      assert.ok(!owner.has(key))
      owner.set(key,i)
    }
  }
  assert.equal(owner.size,jobs.length)
  let active=0
  for(const [i,[family,returns,ticks]] of r.rows.entries()){
    const {seed,seat}=jobs[i],u=usage[owner.get(seed*2+seat)]
    assert.ok(Number.isInteger(family)&&family>=-1&&family<4)
    if(family>=0)active++
    assert.equal(returns.length,family<0?1:actions.length)
    assert.equal(ticks.length,returns.length)
    assert.ok(returns.every(z=>[-1,0,1].includes(z)))
    assert.ok(ticks.every(n=>Number.isInteger(n)&&n>0&&n<=c.limit))
    u.jobs+=ticks.length
    u.ticks+=ticks.reduce((a,b)=>a+b,0)
    if(stage==='dev'){
      const h=r.history[i]
      if(family<0)assert.equal(h,null)
      else{
        assert.ok(h.length>=4&&h.length<=8)
        const check=(x,n)=>assert.ok(x.length===n&&x.every(v=>Number.isInteger(v)&&Math.abs(v)<=120))
        for(const [v,tokens] of h){
          check(v,18)
          assert.ok(tokens.length<=10)
          for(const t of tokens)check(t,10)
        }
        assert.deepEqual(h.at(-1)[0].slice(0,4),familyNames.map((_,j)=>j===family?60:0))
      }
    }
  }
  for(const [i,{jobs,ticks}] of r.sources.entries())assert.deepEqual(usage[i],{jobs,ticks})
  for(const k of ['jobs','ticks'])assert.equal(r.usage[k],usage.reduce((s,v)=>s+v[k],0))
  return {jobs,active}
}
export function reconstructScale(fit,train,dev,prior=read('season7/sextant/pilot.json')){
  const {actors,out:{setup,evidence,selected,fixtures}}=fit
  assert.equal(setup.label,'scale')
  assert.deepEqual(setup.modes,modes)
  assert.equal(setup.seeds.length,3)
  const sample=verify(train,'train',setup.sha256[0])
  const {jobs}=verify(dev,'dev',setup.sha256[1])
  assert.equal(sample.jobs.length,setup.train)
  assert.equal(sample.active,setup.eligible)
  assert.equal(jobs.length,setup.dev)
  assert.deepEqual(setup.example.map(i=>dev.history[i]),fixtures)
  const stats=familyNames.map(()=>({n:0,score:actions.map(()=>0)}))
  for(const [f,returns] of train.rows)if(f>=0){
    const row=stats[f]
    row.n++
    for(const [j,z] of returns.entries())row.score[j]+=(z+1)/2
  }
  for(const [j,{n,score}] of stats.entries()){
    const avg=score.reduce((s,v)=>s+v,0)/score.length
    for(const [k,x] of score.entries())assert.ok(Math.abs((x-avg)/n-actors.family.table[j][k])<2e-7)
  }
  const c=packet('dev')
  function apply(forward){
    return jobs.map(({rival,mode,seed,seat},i)=>{
      const [,scores,lengths]=dev.rows[i]
      const code=dev.history[i]?best(forward(dev.history[i],scores)):0
      return {enemy:rival,condition:mode,seed,seat,tank:c.bench[rival].build.tank,
        result:scores[code],ticks:lengths[code],code}
    })
  }
  const games={Equinox:apply(()=>[1]),OldTable:apply(compile(prior.actors.family)),OldGRU:apply(compile(prior.actors.full))}
  for(const name of modes){
    const a=actors[name],e=evidence[name]
    assert.equal(name,a.mode)
    if(name!=='family')assert.equal(a.nets.length,setup.seeds.length)
    assert.equal(digest(a),e.hash)
    const forward=compile(a)
    for(const [i,h] of fixtures.entries()){
      const preds=forward(h)
      for(const [j,q] of preds.entries())assert.ok(Math.abs(q-e.trace[i][j])<2e-6)
    }
    const matches=games[name]=apply(forward)
    assert.equal(matches.reduce((s,g)=>s+(g.result+1)/2,0)/jobs.length,e.score)
  }
  assert.equal(selected,modes.reduce((a,b)=>evidence[b].score>evidence[a].score?b:a))
  const hindsight=apply((h,s)=>s).reduce((s,g)=>s+(g.result+1)/2,0)/jobs.length
  const summary={}
  for(const [id,rows] of Object.entries(games)){
    const {mean,w,l,d}=estimate(rows,null,true,c.seed,1)
    const compared=estimate(games[selected],rows,true,c.seed)
    const disagreed=rows.filter((g,i)=>g.code!==games[selected][i].code).length
    summary[id]={mean,w,l,d,compared,disagreed}
  }
  return {selected,hindsight,summary,learned:stats.map((q,j)=>({pattern:familyNames[j],n:q.n,choice:actions[best(q.score)]})),
    train:train.usage,dev:dev.usage}
}
export function dashboard(fit,train,dev,latency){
  const stats=reconstructScale(fit,train,dev)
  assert.equal(latency.input,digest(dev.history))
  assert.equal(latency.n,dev.history.filter(Boolean).length)
  for(const [id,r] of Object.entries(latency.records)){
    assert.equal(r.hash,id==='OldGRU'?digest(read('season7/sextant/pilot.json').actors.full):fit.out.evidence[id].hash)
    assert.equal(r.cpu.length,latency.rounds)
    assert.ok(r.cpu.every(v=>Number.isFinite(v)&&v>0))
    assert.equal(r.medianCPU,r.cpu.toSorted((a,b)=>a-b)[Math.floor(r.cpu.length/2)])
    assert.ok(r.p95>=r.medianWall&&r.medianWall>=0)
  }
  return {...stats,latency}
}
if(import.meta.main){
  const write=process.argv[2]==='archive'
  const fit=write?read('runs/s7/sextant-scale-frozen.json'):read('season7/sextant/scale.json')
  const [train,dev]=['train','dev'].map(k=>write?summarize(source(k)):read(path(k)))
  const result=write?reconstructScale(fit,train,dev):dashboard(fit,train,dev,read('season7/sextant/latency.json'))
  if(write){
    save('season7/sextant/scale.json',fit)
    save(path('train'),train)
    save(path('dev'),dev)
  }else if(process.argv[2]==='publish'){
    save('dashboard/s7-scale.json',result)
  }
  for(const [k,{mean,compared:c,disagreed}] of Object.entries(result.summary))
    console.log(k,...[mean,c.mean,c.lo,c.hi].map(v=>(100*v).toFixed(3)),disagreed)
}
