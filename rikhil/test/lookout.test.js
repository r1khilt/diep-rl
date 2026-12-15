import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {estimates,replay,tests} from '../season7/lookout/report.js'
import {players,rosters} from '../season7/lookout/panel.js'
import {Beacon,Forecast,hard,plan} from '../season7/beacon/recipe.js'
import {createAgent} from '../season4/agents.js'
import {duelWorker} from '../sim/episode.js'

test('The lookout study reconstructs the common schedules, outcomes and paired changes',()=>{
  const data=read('season7/lookout/results.json')
  for(const k of Object.keys(tests)){
    const records=replay(k,data[k])
    assert.deepEqual(estimates(k,records),data[k].stats)
  }
  const q=data.native.stats.all.Snap,r=data.control.stats.all.Snap
  assert.deepEqual([q.w,q.l,q.d,q.delta.starts],[248,135,1,96])
  assert.ok(q.delta.lo>.17)
  assert.deepEqual([r.changed,r.lengths,r.games],[0,22,448])
  const b=structuredClone(data.native)
  b.rows.Squall.pop()
  assert.throws(()=>replay('native',b))
})
test('Beacon and Forecast change only the prediction horizon, with the same target list',()=>{
  assert.deepEqual(Beacon,read('models/beacon.json'))
  assert.deepEqual(Forecast,read('models/forecast.json'))
  assert.deepEqual(Beacon,{...Forecast,breakwater:{...Forecast.breakwater,future:0}})
  assert.deepEqual(Beacon,{...players.Snap,breakwater:read('season7/breakwater/safe-still.json').breakwater})
  assert.deepEqual(plan('Beacon').bench,hard)
  assert.equal(Object.keys(hard).length,17)
})
test('Full-rate frames preserve Squall and repeated half-rate inputs stay idempotent',()=>{
  const make=duelWorker(),{Flank}=rosters.first
  let changes=0
  for(const stride of [1,2]){
    const sim=make({seed:1150800031,side:3000},'center',[players.Snap.build,Flank.build])
    const pilot=createAgent(players.Squall,3000),agent=createAgent(players.Snap,3000),enemy=createAgent(Flank,3000)
    const shifted=createAgent(players.Snap,3000)
    let [a,b]=sim.observe(),actions
    for(let tick=0;tick<450&&a.alive&&b.alive;tick++){
      if(tick%stride===0){
        const expected=pilot(a),actual=agent(a)
        assert.deepEqual(actual,agent(a))
        assert.deepEqual(actual,shifted({...a,tick:a.tick+271}))
        if(stride===1)assert.deepEqual(expected,actual)
        if(actual.aimX!==expected.aimX||actual.dx!==expected.dx)changes++
        actions=[actual,enemy(b)]
      }
      ;[a,b]=sim.step(actions)
    }
  }
  assert.ok(changes>5)
})
test('A legacy adaptive Factory pilot still uses the generic style selector',async()=>{
  const {createPilot}=await import('../season7/pilot.js')
  const {Forge}=read('season7/recipes/elite.json').bench
  assert.ok(Forge.adapt.volley)
  const make=duelWorker(),sim=make({seed:1150800033,side:3000},'center',[Forge.build,Beacon.build])
  const a=createAgent(Forge,3000),b=createPilot(Forge,3000),other=createAgent(Beacon,3000)
  let [f,g]=sim.observe()
  for(let t=0;t<180&&f.alive&&g.alive;t++){
    const out=a(f)
    assert.deepEqual(out,b(f))
    ;[f,g]=sim.step([out,other(g)])
  }
})
