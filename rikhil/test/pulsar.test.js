import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {check,match,plan} from '../season7/polar/bench.js'
import {crossing,cost,steer} from '../season7/pulsar/path.js'
import {defaults,equip,parse} from '../season7/pulsar/index.js'
import {panels,hard,others} from '../season7/pulsar/recipe.js'

test('Projected cover is finite, ordered and uses each friendly circle only once',()=>{
  const disk=(x,v=0,r=14)=>({x:Array.from({length:31},(_,i)=>x+v*i),y:Array(31).fill(0),
    r,left:r===14?1:.6,events:[]})
  const home=disk(55),first=disk(0,5,10),last=disk(-10,5)
  crossing([last,first],[home],.75)
  assert.equal(first.left,0)
  assert.equal(last.left,.6)
  assert.equal(home.left,0)
  assert.ok(first.events[0].j<last.events[0].j)
  assert.ok(Math.abs(first.events[0].amount+last.events[0].amount-.75)<1e-10)
  const approach=disk(280,-12),clearance=disk(140)
  const a={dx:1,dy:0,aimX:.35,aimY:-.45,fire:true}
  const s={t:300,x:0,y:0,ux:0,uy:0,edge:600,level:5,delay:2,d:460,nx:1,ny:0,hand:1,heat:0,last:a}
  const before=cost(s,[approach])
  crossing([approach],[clearance],1)
  const after=cost(s,[approach])
  assert.equal(before.length,9)
  assert.ok(after.every((q,i)=>q>=0&&q<=before[i])&&after.some((q,i)=>q<before[i]))
  const v=steer(s,a,defaults,before)
  assert.deepEqual({...v,dx:a.dx,dy:a.dy},a)
  for(const k of ['dx','dy'])assert.ok([-1,0,1].includes(v[k]))
})

test('Pulsar validates parameters and defers without a confirmed rival',()=>{
  const base=panels.early.players.Strand
  for(const p of [{drive:NaN},{level:10},{discount:2},{hold:-1},{start:.5},{period:0},{gap:Infinity},
    {track:1},{irregular:0},{noise:0},null,[]])assert.throws(()=>parse(p))
  assert.throws(()=>createAgent(equip({build:{...base.build,stats:[0,7,7,7,5,4,3,0]}},{}),3000))
  const a=createAgent(base,3000),b=createAgent(equip(base,{start:0}),3000)
  for(const tick of [0,1,2,4,5,6,7,11]){
    const f={tick,alive:true,entities:[],healthFraction:1,gridX:0,gridY:0}
    const c=a(f)
    assert.deepEqual(b(f),c)
    assert.deepEqual(b(f),c)
  }
  assert.equal(b.report().changes,0)
})
test('Both directional controls replay, held-out opponents and paired layouts stay separate',()=>{
  assert.ok(Object.keys(hard).every(k=>!Object.hasOwn(others,k)))
  const seen=new Set()
  for(const c of Object.values(panels))for(const q of plan(c))if(!q.seat){
    assert.ok(q.seed>=1792500000&&q.seed<1792600000&&!seen.has(q.seed))
    seen.add(q.seed)
  }
  for(const [key,id] of [['early','Nudge'],['cover','Uncovered']]){
    const spec=panels[key],saved=read('season7/pulsar/'+key+'.json')
    const g=check(spec,saved)
    const i=g[id].findIndex((q,j)=>q.result!==g.Strand[j].result)
    assert.ok(i>=0)
    for(const j of [i&~1,i|1])assert.deepEqual(match(spec,g[id][j],id),saved.records[id][j])
  }
})
