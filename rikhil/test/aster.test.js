import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {plan,check,match} from '../season7/polar/bench.js'
import {z} from '../season7/builds.js'
import {trajectory,padding} from '../season7/aster/trajectory.js'
import {panels,roster} from '../season7/aster/recipe.js'
import {playable} from '../season7/aster/playable.js'
import {validate} from '../season7/aster/measure.js'
import {panels as selene} from '../season7/selene/scale.js'

test('Aster updates only after the destination frame, never twice or across a missing label',()=>{
  const s=t=>({t,x:0,y:t*2,ux:0,uy:2,half:true,c:{offset:6,points:7}})
  const m=trajectory(650,'rim'),a={dx:0,dy:1,aimX:0,aimY:.6,fire:true}
  const first=m.observe(s(100),a)
  assert.equal(m.observe(s(100),a),first)
  for(const t of [102,104])m.observe(s(t),a)
  assert.deepEqual(m.metrics(),{})
  m.observe(s(108),a)
  assert.equal(m.metrics()[6].n,1)
  m.observe(s(110),a)
  assert.equal(m.metrics()[6].n,2)
  assert.ok(m.metrics()[6].corrected<1e-10)
  assert.throws(()=>m.observe(s(0),a))
  assert.throws(()=>trajectory(620,'invalid'))
  assert.throws(()=>trajectory(-10))
})

test('The drawing boundary and the physical boundary lead to distinct estimates near the wall',()=>{
  assert.equal(padding,200*z)
  const a={dx:1,dy:0,aimX:.7,aimY:0,fire:true}
  const s={t:100,x:655,y:0,ux:4,uy:0,c:{points:8,offset:6},half:true}
  const nominal=trajectory(650),actual=trajectory(650,'rim'),aim=trajectory(650,'aim')
  assert.ok(nominal.observe(s,a).ux<0)
  assert.equal(actual.observe(s,a).ux,4)
  assert.equal(actual.targetEdge,650)
  assert.equal(aim.targetEdge,650+padding)
  const outside={...s,t:102,x:650+padding-2}
  assert.ok(Math.abs(actual.observe(outside,a).ux-2/6)<1e-8)
})

test('Deployment uses a fixed build, rejects malformed configurations and replays matched seat pairs',()=>{
  const seen=new Set()
  assert.deepEqual(roster.Aster,playable('Aster',read))
  assert.throws(()=>playable('AsterUndefined',read))
  for(const c of Object.values(panels))for(const r of plan(c))if(!r.seat){
    assert.ok(r.seed>=2007300000&&r.seed<2007450000&&!seen.has(r.seed))
    seen.add(r.seed)
  }
  const a=roster.Aster
  for(const variant of [{...a,pilot:a},{...a,build:roster.AsterFive.build},
    {...a,aster:{mode:'bad'}},{...a,aster:{mode:'learned',enemy:'Vortex'}}])
    assert.throws(()=>createAgent(variant,3000))
  for(const [k,id] of [['first','Aster'],['both','AsterFive'],['edge','AsterAim'],['pair','AsterMap']]){
    const c=panels[k],q=read('season7/aster/'+k+'.json'),g=check(c,q)
    const base=id==='AsterFive'?'Vega':'VegaWide'
    const index=g[id].findIndex((r,i)=>r.ticks!==g[base][i].ticks)
    assert.ok(index>=0)
    for(const i of [index&~1,index|1])assert.deepEqual(match(c,g[id][i],id),q.records[id][i])
  }
})

test('Both wall corrections use identical conditions and legal builds in the split experiment',()=>{
  const spec=panels.edge
  const g=check(spec,read('season7/aster/edge.json'))
  assert.equal(g.AsterAim.length,192)
  assert.equal(g.AsterMap.length,192)
  assert.ok(g.AsterAim.some((r,i)=>r.result!==g.AsterMap[i].result))
  for(const p of Object.values(spec.players))assert.deepEqual(p.build,spec.players.VegaWide.build)
  const q=read('season7/aster/cost.json')
  assert.equal(q.frames,q.streams.reduce((n,s)=>n+s.n,0))
  for(const v of Object.values(q.results)){
    assert.equal(v.cpu.length,q.rounds)
    assert.ok(v.medianCPU>0&&v.p99>=v.p95&&v.p95>=v.medianWall)
  }
})

test('Aster errors use the same destinations for all controls on both frozen pilots',()=>{
  const seen=new Set()
  for(const k of ['projections','separate']){
    const q=read('season7/aster/'+k+'.json')
    const sums=validate(q,k)
    for(const r of q.rows){
      assert.ok(!seen.has(r.seed))
      seen.add(r.seed)
    }
    assert.ok(sums.rim.n>1000)
    assert.ok(sums.rim.corrected<sums.rim.linear)
    assert.ok(sums.rim.square<sums.rim.baseSquare)
    assert.equal(sums.free.n,sums.rim.n)
    q.rows[0].frames++
    assert.throws(()=>validate(q,k))
  }
})

test('The wider Aster panels keep both seats, fixed builds and exact control outputs',()=>{
  for(const k of ['wall','map','neutral','follow']){
    const q=read('season7/aster/'+k+'.json'),g=check(panels[k],q)
    if(k==='neutral'){
      for(const [a,b] of [['VegaWide','AsterAim'],['VegaWide','AsterMap'],['Vega','AsterAimFive'],['Vega','AsterMapFive']])
        assert.deepEqual(q.records[a],q.records[b])
    }else{
      assert.equal(new Set(g.AsterMap.map(a=>a.enemy)).size,48)
      for(const id of ['AsterMap','AsterMapFive']){
        const base=id.endsWith('Five')?'Vega':'VegaWide'
        const i=g[id].findIndex((r,j)=>r.result!==g[base][j].result)
        assert.ok(i>=0)
        assert.deepEqual(match(panels[k],g[id][i],id),q.records[id][i])
      }
    }
  }
})

test('The scaled Selene mirror comparison keeps both physical seats on all evolving mirrors',()=>{
  const g=check(selene.rivals,read('season7/selene/largerivals.json'))
  assert.equal(g.Layer.length,3360)
  assert.equal(g.Lumen.length,g.Layer.length)
  assert.equal(new Set(g.Selene.map(q=>q.enemy)).size,14)
  const broader=check(selene.field,read('season7/selene/largefield.json'))
  assert.equal(broader.Layer.length,3840)
  assert.equal(new Set(broader.Layer.map(q=>q.enemy)).size,48)
  const seen=new Set()
  for(const spec of Object.values(selene))for(const r of plan(spec)){
    const k=r.seed*2+r.seat
    assert.ok(!seen.has(k))
    seen.add(k)
  }
})
