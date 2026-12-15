import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {rng} from '../sim/engine.js'
import {createAgent} from '../season4/agents.js'
import {digest} from '../season7/matched.js'
import {collect,play} from '../season7/gust/game.js'
import {schedule,verify} from '../season7/gust/shard.js'
import {check,encode,match,plan} from '../season7/polar/bench.js'
import {config,validate,pilot,hold,variations} from '../season7/vesper/data.js'
import {hand,memory,equip} from '../season7/vesper/index.js'
import {audit,recover,partition,path} from '../season7/vesper/fit.js'
import {predict} from '../season7/vesper/policy.js'
import {panels} from '../season7/vesper/recipe.js'
import {playable} from '../season7/vesper/playable.js'

test('Vesper separates training rivals from holdouts and assigns unique paired starts to each panel',()=>{
  assert.deepEqual(validate(),{vespersmoke:66,vesperpilot:792,vespercore:8448,vesperwide:101376,vesperlong:38016})
  const cfg=config('vesperpilot'),actors=[config('vesperwide').bench,hold,variations].flatMap(b=>Object.values(b).map(digest))
  assert.equal(new Set(actors).size,32)
  for(const patch of [{fork:2},{limit:600},{stride:92},{group:10},{seed:2008599999},{bench:{Press:pilot}},{limit:2251}])
    assert.throws(()=>schedule({...cfg,...patch}))
  const seen=new Set()
  for(const spec of Object.values(panels)){
    const tasks=plan(spec)
    for(let i=0;i<tasks.length;i+=2){
      const q=tasks[i]
      assert.equal(q.seat,0)
      assert.ok(q.seed>=2008660000&&q.seed<2008790000&&!seen.has(q.seed))
      seen.add(q.seed)
      assert.deepEqual(tasks[i+1],{...q,seat:1})
    }
  }
})

test('A single late decision branches all eleven options from the same one-sided camera',()=>{
  const cfg=config('vespersmoke'),tasks=schedule(cfg),records=[]
  for(const q of tasks.slice(0,2)){
    const g=collect(cfg,q)
    assert.equal(g.length,q.seat?11:1)
    if(q.seat){
      assert.equal(new Set(g.map(r=>r.rows[0][1])).size,11)
      assert.ok(g.every(r=>r.visits===1&&r.rows[0][0]>=600))
    }
    records.push([q.seed,q.seat,g])
    const spec={...cfg,players:{Linear:pilot}}
    assert.deepEqual(encode(g[0]),match(spec,q,'Linear'))
  }
  const ticks=records.flatMap(r=>r[2]).reduce((s,g)=>s+g.ticks,0)
  const p={records,done:false,hash:digest(cfg),usage:{jobs:12,ticks}}
  assert.equal(verify(cfg,p,true).informative,1)
  for(const g of records[1][2])g.rows[0][0]=599
  assert.throws(()=>verify(cfg,p,true))
})

test('A camera average is causal and a drop burst cannot trigger the short-gap heuristic',()=>{
  const update=memory(),x=new Int8Array(40)
  x[0]=28;x[2]=48;x[23]=20
  assert.equal(update(x)[29],28)
  x[0]=8
  assert.equal(update(x)[29],28)
  assert.equal(update(x)[29],18)
  assert.equal(hand('camera',x),2)
  x[23]=60
  assert.equal(hand('camera',x),0)
  x[23]=10
  assert.equal(hand('camera',x),0)
  assert.throws(()=>hand('foo',x))
})

test('All 48 Vesper trees rebuild from camera summaries with seat pairs kept together',()=>{
  const stage='vesperpilot',q=read(path(stage)),rows=recover(stage,q)
  const {model,counts}=audit(stage,q)
  assert.deepEqual(counts,{jobs:512,ticks:521405,decisions:484,active:44,informative:30})
  assert.equal(model.trees.length,48)
  const draw=rng(202931)
  for(let i=0;i<24;i++){
    const [structure,estimate]=partition(rows,draw)
    assert.ok(structure.length&&estimate.length)
    assert.ok(estimate.every(r=>!structure.some(t=>t.seed===r.seed)))
  }
  for(const change of [v=>v.hash='0',v=>v.settings.prior++,v=>v.records[0][2]=500,v=>v.records[0][4][1]=3,
    v=>v.records[1]=v.records[0],v=>v.records[0][3]='',v=>v.manifest.shards[0].active++]){
    const bad=structuredClone(q)
    change(bad)
    assert.throws(()=>audit(stage,bad))
  }
})

test('Expected improvement, loss budget and uncertainty can yield different terminal commitments',()=>{
  const a=Array(20).fill(0),b=a.slice(),x=new Int8Array(40)
  a[0]=.8;a[1]=.2;b[1]=.2
  a[2]=b[2]=.2
  const model={version:1,trees:[a,b]}
  assert.equal(predict({model})(x),1)
  for(const options of [{risk:1},{budget:.05},{penalty:2}])assert.equal(predict({model,...options})(x),2)
  assert.equal(predict({model,margin:.4})(x),0)
  for(const patch of [{constant:11},{rule:'missing'},{rule:null},{model:null},{model,risk:NaN},{model,budget:-1},
    {model,constant:0},{model:{version:1,trees:[[41,0,a,b]]}},{model:{version:1,trees:[a.slice(1)]}}])
    assert.throws(()=>createAgent(equip(pilot,patch),3000))
})

test('The 454-decision forest rebuilds and replays the two withheld pilots in both seats',()=>{
  const {model,counts}=audit('vespercore')
  assert.deepEqual(counts,{jobs:5308,ticks:5238724,decisions:4994,active:454,informative:255})
  assert.deepEqual(model,read('season7/vesper/vespercore-policy.json'))
  const spec=panels.corecheck,q=read('season7/vesper/corecheck.json'),games=check(spec,q)
  for(const [id,name] of [['VesperCore','Vesper'],['VesperCoreSafe','Cautious']]){
    assert.deepEqual(playable(id,read),spec.players[name])
    const i=games[name].findIndex((r,j)=>r.result!==games.Linear[j].result)
    assert.ok(i>=0)
    for(const j of [i&~1,i|1])assert.deepEqual(match(spec,games[name][j],name),q.records[name][j])
  }
  assert.deepEqual([1,0,-1].map(v=>games.Vesper.filter(g=>g.result===v).length),[81,12,3])
})

test('The two forests and the timing rule play both seats on the same twelve new variants',()=>{
  const spec=panels.compare,q=read('season7/vesper/compare.json'),g=check(spec,q)
  const outcomes=rows=>[1,0,-1].map(n=>rows.filter(r=>r.result===n).length)
  assert.deepEqual(outcomes(g.Linear),[466,104,6])
  assert.deepEqual(outcomes(g.Camera),[514,53,9])
  assert.deepEqual(outcomes(g.Vesper),[506,62,8])
  for(const id of ['Vesper','Camera','Pilot']){
    const j=g[id].findIndex((r,i)=>r.result!==g.Linear[i].result)
    assert.ok(j>=0)
    for(const i of [j&~1,j|1])assert.deepEqual(match(spec,g[id][i],id),q.records[id][i])
  }
})

test('Both deployment paths reproduce the changed result from each side',()=>{
  const spec=panels.first,q=read('season7/vesper/first.json'),g=check(spec,q)
  for(const id of ['Vesper','Camera']){
    const first=g[id].findIndex((r,i)=>r.result!==g.Linear[i].result)
    assert.ok(first>=0)
    for(const i of [first&~1,first|1]){
      assert.deepEqual(match(spec,g[id][i],id),q.records[id][i])
      const result=play({...config('vesperpilot'),bench:spec.bench},g[id][i],
        {policy:spec.players[id].vesper,view:'silent'})
      assert.deepEqual(encode(result),q.records[id][i])
    }
  }
})

test('The CLI and arena load the exact pilot models without reading training cases',()=>{
  const runtime=p=>{
    assert.doesNotMatch(p,/^runs\//)
    if(p.startsWith('season7/vesper/'))assert.equal(p,'season7/vesper/vesperpilot-policy.json')
    return read(p)
  }
  for(const [id,k,panel] of [['Vesper','Vesper','first'],['VesperCautious','Cautious','first'],
    ['VesperRisk','Risk','fixed'],['VesperCamera','Camera','fixed']])
    assert.deepEqual(playable(id,runtime),panels[panel].players[k])
  assert.throws(()=>playable('bad',runtime))
  assert.throws(()=>playable('Vesper',p=>p.endsWith('-policy.json')?{version:1,trees:[Array(20).fill(0)]}:read(p)))
  for(const [key,count] of [['fixed',576],['other',720]]){
    const spec=panels[key],q=read('season7/vesper/'+key+'.json'),g=check(spec,q)
    assert.equal(q.usage.jobs,count)
    const index=g.Camera.findIndex((r,i)=>r.result!==g.Linear[i].result)
    assert.ok(index>=0)
    for(const j of [index&~1,index|1])assert.deepEqual(match(spec,g.Camera[j],'Camera'),q.records.Camera[j])
  }
  const {visits,streams,frames,results}=read('season7/vesper/cost.json')
  assert.ok(visits.some(x=>x>=600))
  assert.equal(visits.length,streams.length)
  assert.equal(frames,streams.reduce((a,v)=>a+v.n,0))
  for(const key of ['Vesper','Camera','Linear'])assert.ok(results[key].medianCPU>0)
})
