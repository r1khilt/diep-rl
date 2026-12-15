import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {plan,check,match} from '../season7/polar/bench.js'
import {table} from '../season7/polar/paired.js'
import {panels,Vortex,Halo,Plover,halo} from '../season7/plover/recipe.js'
import {cases,combine,path} from '../season7/plover/away.js'
import {createAgent} from '../season4/agents.js'
import {panels as fusion} from '../season7/gannet/fusion.js'
import {panels as tern} from '../season7/tern/panel.js'

const load=k=>read('season7/plover/'+k+'.json')
test('The two cadence changes preserve the same Vortex pilot and reject incompatible options',()=>{
  assert.deepEqual(Vortex,read('models/vortex.json'))
  const restored=structuredClone(Halo)
  restored.pilot.ballast.pilot.haloaim.cadence=true
  assert.deepEqual(restored,Vortex)
  assert.deepEqual(Plover,halo({third:true}))
  assert.throws(()=>createAgent(halo({third:true,cadence:false}),3000),/cadence/)
  assert.throws(()=>createAgent(halo({third:1}),3000),/cadence/)
  const seen=new Set()
  for(const c of Object.values(panels)){
    for(const {seed,seat} of plan(c))if(!seat){
      assert.ok(!seen.has(seed))
      seen.add(seed)
    }
  }
  for(const c of Object.values(cases))for(let j=0;j<c.n*Object.keys(c.bench).length;j++){
    assert.ok(!seen.has(c.seed+j))
    seen.add(c.seed+j)
  }
})
test('The third size isolates Predator and leaves every recorded Hunter finish intact',()=>{
  const c=panels.refine,p=load('refine'),g=check(c,p)
  const q=table(g.Plover,g.Vortex,c.seed,false)
  assert.equal(q.after.w,963)
  assert.equal(q.base.w,926)
  assert.ok(q.delta.lo>0)
  assert.equal(g.Vortex.filter(t=>t.tank===19).length,512)
  for(const [i,t] of g.Vortex.entries())if(t.tank===19)
    assert.deepEqual(p.records.Plover[i],p.records.Vortex[i])
  for(const seat of [0,1]){
    const i=g.Plover.findIndex((t,i)=>t.seat===seat&&t.result>0&&g.Vortex[i].result<0)
    assert.ok(i>=0)
    for(const id of ['Plover','Vortex'])assert.deepEqual(match(c,g[id][i],id),p.records[id][i])
  }
  for(const k of ['safety','guard','simple']){
    const r=load(k)
    check(panels[k],r)
    assert.deepEqual(r.records.Plover??r.records.Halo,r.records.Vortex)
  }
})
test('Both simulators support reopening the correction in two-tick matches',()=>{
  const c=panels.confirm,g=check(c,load('confirm'))
  const q=table(g.Halo,g.Vortex,c.seed,false)
  assert.equal(q.after.w-q.base.w,29)
  assert.ok(q.delta.lo>0)
  const a=combine('repeat','native',['Vortex','Halo'])
  const b=combine('refine','native',['Vortex','Halo','Plover'])
  for(const {spec,games} of [a,b]){
    assert.equal(digest(spec.players.Halo),digest(Halo))
    assert.ok(table(games.Halo,games.Vortex,spec.seed,false).delta.lo>0)
  }
  assert.ok(table(b.games.Plover,b.games.Vortex,b.spec.seed,false).delta.lo>0)
  assert.throws(()=>combine('repeat','native',['Vortex','Vortex']))
  assert.throws(()=>combine('repeat','native',['Vortex','Halo'],id=>{
    const d=read(path('repeat',id))
    if(id==='Halo')for(const row of d.records[id].slice(0,4))row[3]='a'.repeat(16)
    return d
  }))
})
test('Two-tick mirrors depend on the specialist, with a smaller effect on the evolved lines',()=>{
  for(const k of ['challenge','showdown']){
    const c=fusion[k],r=read('season7/gannet/'+k+'.json'),g=check(c,r)
    assert.deepEqual(r.records.Rapid5,r.records.Neural)
    assert.deepEqual(r.records.Vortex,r.records.Core)
    const q=table(g.Vortex,g.Rapid5,c.seed,false)
    assert.equal(q.after.w,k==='challenge'?494:287)
    assert.equal(q.delta.lo>0,k==='showdown')
  }
})
test('Early allows the delayed correction during late movement on a short delay',()=>{
  const c=tern.turning,p=read('season7/tern/turning.json'),g=check(c,p)
  const q=table(g.Early,g.Petrel,c.seed,false)
  assert.equal(g.Early.length,864)
  assert.equal(q.after.w,792)
  assert.ok(q.delta.lo>.15)
  assert.deepEqual(p.records.Tern,p.records.Petrel)
  for(const seat of [0,1]){
    const i=g.Early.findIndex((t,i)=>t.seat===seat&&t.result>0&&g.Petrel[i].result<0)
    assert.ok(i>=0)
    assert.deepEqual(match(c,g.Early[i],'Early'),p.records.Early[i])
  }
})
