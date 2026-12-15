import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {digest} from '../season7/matched.js'
import {schedule,verify} from '../season7/gust/shard.js'
import {behavior,collect,intervention,selector} from '../season7/gust/game.js'
import {FEATURES} from '../season7/memory/observe.js'
import {check,match,plan} from '../season7/polar/bench.js'
import {config,validate,roots,reserve,other,heavy} from '../season7/rollout/data.js'
import {audit,methods,path} from '../season7/rollout/archive.js'
import {select,equip} from '../season7/rollout/index.js'
import {panels} from '../season7/rollout/recipe.js'
import {input} from '../season7/briar/index.js'
import {names,playable} from '../season7/rollout/playable.js'

test('Single-deviation schedules cover both seats with no layout reuse',()=>{
  assert.deepEqual(validate(),{rollpilot:792,rollfirst:34848,rollhard:104544,rolllate:79200})
  const keys=new Set()
  for(const p of Object.values(panels)){
    const list=plan(p)
    for(let i=0;i<list.length;i+=2){
      const q=list[i]
      assert.deepEqual(list[i+1],{...q,seat:1})
      assert.ok(q.seat===0&&q.seed>=2008300000&&q.seed<2008490000&&!keys.has(q.seed))
      keys.add(q.seed)
    }
  }
  const actors=[roots,reserve,other,heavy].flatMap(q=>Object.values(q).map(digest))
  assert.equal(actors.length,new Set(actors).size)
  const cfg=config('rollpilot')
  for(const q of [{fork:0},{fork:13},{group:10},{exploreAnchor:true},{adapter:'quasar'},{seed:2007739999}])
    assert.throws(()=>schedule({...cfg,...q}))
})

test('Every counterfactual has the same past, one unique action, and then the pilot',()=>{
  const cfg=config('rollpilot'),seen=new Set()
  for(const task of schedule(cfg)){
    const at=intervention(cfg,task)
    seen.add(at)
    const choices=new Set()
    for(let i=0;i<cfg.group;i++){
      const next=selector(cfg,task,i)
      choices.add(next(at))
      for(let j=0;j<16;j++)if(j!==at)assert.equal(next(j),0)
      const prior=behavior(task,i,true),unchanged=selector({exploreAnchor:true},task,i)
      for(let j=0;j<16;j++)assert.equal(unchanged(j),prior(j))
    }
    assert.equal(choices.size,11)
  }
  assert.equal(seen.size,6)
})

test('Verifier inspects the whole shared camera prefix',()=>{
  const cfg=config('rollpilot'),q=schedule(cfg)[0]
  const group=collect(cfg,q)
  const at=intervention(cfg,q)
  assert.ok(at>1)
  assert.equal(group.length,11)
  const p={hash:digest(cfg),done:false,records:[[q.seed,q.seat,group]],
    usage:{jobs:11,ticks:group.reduce((t,g)=>t+g.ticks,0)}}
  assert.equal(verify(cfg,p,true).active,1)
  for(const [index,column] of [[1,2],[at,3],[at,1],[1,1]]){
    const altered=structuredClone(p),v=altered.records[0][2][1].rows[index]
    v[column]=column===3?v[column].slice(4):(v[column]+1)%11
    assert.throws(()=>verify(cfg,altered,true))
  }
  const early={...cfg,limit:170},first=collect(early,q)
  assert.equal(first.length,1)
  assert.equal(first[0].changes,0)
  const r={hash:digest(early),done:false,records:[[q.seed,q.seat,first]],usage:{jobs:1,ticks:first[0].ticks}}
  assert.equal(verify(early,r,true).active,0)
})

test('The same 702 games train all seven models with Python and JavaScript parity',()=>{
  const record=read(path('rollpilot'))
  const {checks,worst,counts,models}=audit('rollpilot',record)
  assert.deepEqual(counts,{jobs:702,ticks:582997,decisions:5622,active:63,informative:23})
  assert.equal(checks,658)
  assert.ok(worst<2e-5)
  assert.deepEqual(Object.keys(models),Object.keys(methods))
  record.fits.Layers[0].net.depth=false
  assert.throws(()=>audit('rollpilot',record))
})

test('A single learned intervention cannot trigger twice',()=>{
  const joint=audit('rollpilot').models.Joint
  const cfg=structuredClone(joint)
  for(const net of cfg.nets)net.weights['policy.bias'][2]=1000
  const x=new Int8Array(FEATURES)
  for(const name of ['first','once']){
    const choose=select(name,cfg)
    assert.equal(choose(x,140,0),2)
    assert.equal(choose(x,236,1),0)
    assert.equal(choose(x,332,2),0)
  }
  assert.throws(()=>select('once',{...cfg,stride:94}))
  assert.throws(()=>select('fixed',null))
  assert.throws(()=>select('pressure',cfg))
  const w=panels.pilot.players.Joint
  assert.throws(()=>createAgent(equip(w,'once',cfg),3000))
})

test('The fixed switch reads the recorded gap and gun features, independently of trap count',()=>{
  const choose=select('balance',null)
  const s={t:48,dt:1,d:400,nx:1,ny:0,x:0,y:0,ux:0,uy:0,vx:1,vy:0,shots:[],edge:700,age:0,
    gapped:0,full:10,turn:0,mean:2,matches:3,peak:1,left:1,right:0,blocked:3,gun:false,escort:false,count:3}
  const a={dx:1,dy:0,aimX:.5,aimY:0}
  const readAct=patch=>choose(input({...s,...patch},a,1,0,-1),s.t,0)
  assert.equal(readAct({}),10)
  assert.equal(readAct({gun:true,blocked:0}),9)
  assert.equal(readAct({gun:true,peak:2}),0)
})

test('Replaying both seats uses only the published controller',()=>{
  for(const k of ['pilot','single','shift','repeat','switch']){
    const spec=panels[k],q=read('season7/rollout/'+k+'.json')
    const g=check(spec,q),id=k==='pilot'?'Flat':k==='switch'?'Late':'Joint'
    const base=g.Strand??g.Base
    const ix=g[id].findIndex((r,i)=>r.result!==base[i].result)
    assert.ok(ix>=0)
    for(const i of [ix&~1,ix|1])assert.deepEqual(match(spec,g[id][i],id),q.records[id][i])
  }
})

test('Duel CLI assembles all seven policies from the portable file alone',()=>{
  const {players}=panels.pilot
  assert.equal(names.length,7)
  assert.throws(()=>playable('constructor',read))
  for(const id of names)assert.deepEqual(playable(id,read),players[id.slice(7)])
  const q=read('season7/rollout/cost.json')
  assert.equal(q.frames,7631)
  assert.equal(q.rounds,5)
  assert.deepEqual(Object.keys(q.results),Object.keys(players))
  for(const {cpu,p95,p99} of Object.values(q.results)){
    assert.ok(cpu.length===5&&cpu.every(x=>x>0))
    assert.ok(p99>=p95&&p95>0)
  }
})
