import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {createAgent} from '../season4/agents.js'
import {duelWorker} from '../sim/episode.js'
import {legal} from '../season7/builds.js'
import {plan} from '../season7/polar/bench.js'
import {Equinox,roster} from '../season7/equinox/recipe.js'
import {packet,classes} from '../season7/sextant/recipe.js'
import {schedule} from '../season7/sextant/shard.js'
import {collect} from '../season7/sextant/games.js'
import {actions} from '../season7/sextant/options.js'
import {panels,entireField} from '../season7/sextant/panel.js'
import {file,reconstruct,overview} from '../season7/sextant/archive.js'
import {compile,selector,modes} from '../season7/sextant/network.js'
import {verify} from '../season7/sextant/data.js'
import {recipe} from '../season7/sextant/cloud.js'
import {sample} from '../season7/sextant/replays.js'

const fit=read(file('pilot')),table=read(file('returns')),detector=read(file('guard'))
const trials=panels(fit)
const {Sextant,Recurrent}=trials.counter.players

test('Sextant and its recurrent control share the played Equinox pilot',()=>{
  for(const [mode,name,weights,sha] of [
    ['family','sextant',Sextant,'3a3e25d97572059e8b9b17ee6080176402e3a83ed867b8e7a3ce2b8dae84783f'],
    ['full','sextantgru',Recurrent,'c0d61fd0d6e0cf1ce102f1f44e539fddec94c2c3658d907fc4912adb56846461']]){
    const {sextant,...base}=weights
    assert.deepEqual(base,Equinox)
    assert.equal(digest(weights),sha)
    assert.deepEqual(read('models/'+name+'.json'),weights)
    assert.deepEqual(sextant,fit.actors[mode])
    assert.throws(()=>createAgent({...weights,build:roster.Sprayer.build},3000))
  }
  assert.throws(()=>compile({mode:'full',nets:[{}]}))
  assert.throws(()=>compile({mode:'family',table:[]}))
  assert.throws(()=>compile({mode:'other'}))
})
test('full-information returns reconstruct the selected table and every development score',()=>{
  assert.deepEqual(table.usage,{jobs:8892,ticks:3334926})
  const stats=reconstruct(fit,table)
  assert.equal(stats.dev,448)
  assert.equal(stats.base,367/448)
  assert.equal(stats.scores.family,409.5/448)
  assert.equal(stats.scores.full,401/448)
  assert.deepEqual(Object.values(stats.mapping).map(q=>q.action),['Align','Cut','Orbit','Cut'])
  assert.equal(fit.out.selected,'family')
  for(const mode of modes){
    const p=fit.actors[mode],act=selector(p)
    assert.ok(fit.out.evidence[mode].maxError<2e-6)
    for(const h of fit.out.fixtures){
      const reversed=h.map(([x,o])=>[x,o.toReversed()])
      assert.equal(act(h),act(reversed))
      const forward=compile(p)
      for(const [i,z] of forward(reversed).entries())assert.ok(Math.abs(z-forward(h)[i])<1e-9)
    }
  }
  const altered=structuredClone(table)
  altered.rows[0][1][0]=3
  assert.throws(()=>reconstruct(fit,altered))
})
test('each shard has both seats, every condition and no overlap with reserved comparisons',()=>{
  const seen=new Set(),actors=new Set()
  for(const stage of ['train','dev']){
    const c=packet(stage),baseline=schedule({...c,parts:1})
    for(const w of Object.values(c.bench)){
      assert.ok(!actors.has(digest(w)))
      actors.add(digest(w))
    }
    let n=0
    for(let j=0;j<c.parts;j++){
      const rows=schedule(packet(stage,j))
      n+=rows.length
      assert.equal(rows.length*c.parts,baseline.length)
      for(const mode of c.conditions)
        assert.equal(rows.filter(q=>q.mode===mode).length*c.conditions.length,rows.length)
      for(let i=0;i<rows.length;i+=2){
        const q=rows[i]
        assert.equal(q.seat,0)
        assert.deepEqual(rows[i+1],{...q,seat:1})
        assert.ok(!seen.has(q.seed))
        seen.add(q.seed)
      }
    }
    assert.equal(n,baseline.length)
  }
  for(const w of Object.values(trials.fresh.bench))assert.ok(!actors.has(digest(w)))
  assert.ok(!actors.has(digest(trials.counter.bench.Outlier)))
  assert.equal(actors.size,91)
  assert.equal(seen.size,13888)
  for(const q of Object.values(trials))for(const g of plan(q))if(!g.seat){
    assert.ok(!seen.has(g.seed))
    seen.add(g.seed)
  }
  const {plan:p}=recipe('train',[0,1,2],63)
  assert.equal(p.cpu,14)
  assert.equal(p.jobs.length,3)
  assert.ok(p.jobs.every(q=>q.entry==='sextant/shard'))
  assert.throws(()=>recipe('train',[1,1],63))
  assert.throws(()=>recipe('dev',[2],63))
})
test('a fresh counterfactual prefix reaches all seven choices and validates each result',()=>{
  const c={...packet('pilot'),n:1,bench:{AutoGunner:roster.AutoGunner},conditions:['center'],limit:280}
  const rows=schedule(c).map(q=>collect(q,c))
  for(const r of rows){
    assert.equal(r.family,'rapid')
    assert.equal(r.outcomes.length,actions.length)
    assert.equal(r.outcomes[0][4],0)
    assert.ok(r.outcomes[4][4]>0)
  }
  const usage={jobs:14,ticks:rows.flatMap(r=>r.outcomes).reduce((s,q)=>s+q[1],0)}
  const p={done:true,hash:digest(c),rows,usage}
  assert.deepEqual(verify(c,p),usage)
  assert.throws(()=>verify({...c,seed:c.seed+1},p))
  assert.throws(()=>verify(c,{...p,done:false}))
  assert.throws(()=>verify(c,{...p,rows:rows.toReversed()}))
  const changed=structuredClone(p)
  changed.rows[0].history[0][0][0]=200
  assert.throws(()=>verify(c,changed))
  p.rows[0].outcomes[1][0]=7
  assert.throws(()=>verify(c,p))
})
test('an observation only advances the choice once, with no hidden state or absolute clock',()=>{
  const active=createAgent(Recurrent,3000),copy=createAgent(Recurrent,3000)
  const f=duelWorker()({side:3000,seed:1513100000},'center',[Equinox.build,roster.AutoGunner.build])
  const opp=createAgent(roster.AutoGunner,3000)
  let frames=f.observe()
  for(let i=0;i<88;i++){
    const [frame,rival]=frames
    const {alive,entities,healthFraction,tick,gridX,gridY}=frame
    const before=structuredClone(frame)
    const command=active(frame)
    assert.deepEqual(frame,before)
    assert.equal(command,active(frame))
    assert.deepEqual(command,copy({alive,entities,healthFraction,tick:tick+1500,gridX,gridY}))
    assert.ok(Math.abs(command.aimX)<=1&&Math.abs(command.aimY)<=1)
    for(const x of [command.dx,command.dy])assert.ok([-1,0,1].includes(x))
    frames=f.step([command,opp(rival)])
  }
  assert.equal(active.sample().t,16)
  assert.equal(active.sample().choice,6)
  assert.deepEqual(active.sample(),copy.sample())
  assert.ok(active.sample().changes>0)
})
test('Sextant activation audit uses all 43 archived opponents and no out-of-family triggers',()=>{
  assert.deepEqual(Object.keys(detector.observed).sort(),classes.slice().sort())
  assert.deepEqual([detector.hits,detector.target,detector.other,detector.untargeted],[222,224,0,1152])
  assert.equal(detector.usage.jobs,schedule(packet('guard')).length)
  assert.equal(detector.sources[0].config,digest(packet('guard')))
  assert.deepEqual(Object.values(entireField).map(w=>w.build.tank).sort((a,b)=>a-b),legal)
  assert.equal(Object.keys(entireField).length,48)
})

test('all five comparisons reproduce from terminal records including the failed mirror',()=>{
  const get=k=>read(file(k))
  const data=Object.fromEntries(Object.keys(trials).map(k=>[k,get(k)]))
  const results=overview(fit,table,detector,data,get('away'),get('away-gru'),get('cost'))
  assert.deepEqual(results,read('dashboard/s7-sextant.json'))
  assert.deepEqual(results.usage,{jobs:38204,ticks:14834801})
  const {full,native,settled,fresh}=results.reports
  assert.deepEqual(full.Recurrent.classes[42].record,[9,87,0])
  assert.deepEqual(full.Sextant.classes[42].record,[6,90,0])
  assert.deepEqual(full.changes.Recurrent.others,['Gunner','SpreadShot'])
  assert.equal(full.Recurrent.all.delta.starts,2304)
  assert.equal(Object.keys(full.Recurrent.classes).length,48)
  assert.ok(fresh.Recurrent.all.delta.lo>0&&full.Recurrent.all.delta.lo>0)
  assert.ok(native.Recurrent.all.delta.lo<0&&settled.Recurrent.all.delta.lo>0)
  assert.ok(Object.values(results.reports).every(p=>p.gap.delta.lo<=0&&p.gap.delta.hi>=0))
})

test('matched replay examples agree with the archived outcomes and choice timing',()=>{
  const clips=sample(fit,{counter:read(file('counter')),fresh:read(file('fresh'))})
  assert.deepEqual(JSON.parse(JSON.stringify(clips)),read('dashboard/s7-sextant-clips.json'))
  assert.deepEqual(clips.slice(0,3).map(g=>g.at),[16,16,null])
  assert.deepEqual(clips.map(g=>g.option),['Orbit','Pursue','Base','Align','Orbit','Base'])
})
