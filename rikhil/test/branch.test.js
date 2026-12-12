import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { recordEpisode, restoreEpisode } from '../sim/branch.js'

test('JSON checkpoints reproduce FFA after queued inputs, then fork independently',()=>{
  const rec=recordEpisode({seed:95,side:7000,shapes:100,players:2,inputTicks:2,viewTicks:2,jitterTicks:2})
  const step=t=>[{dx:t%3-1,aimX:1,fire:true},{dy:1,aimY:-1,fire:true}]
  for(let i=0;i<75;i++) rec.step(step(i))
  const saved=JSON.parse(JSON.stringify(rec.checkpoint()))
  const a=restoreEpisode(saved),b=restoreEpisode(saved)
  assert.equal(a.tick,75)
  assert.deepEqual(a.frames,rec.observe())
  for(let i=75;i<110;i++){
    const expected=rec.step(step(i))
    assert.deepEqual(a.sim.step(step(i)),expected)
    b.sim.step([{dx:-1},{dy:-1}])
  }
  assert.notDeepEqual(a.sim.audit(),b.sim.audit())
  assert.equal(saved.actions.length,75)
  saved.actions[1][0].dx=-1
  assert.throws(()=>restoreEpisode(saved),/diverged/)
})

const load=file=>JSON.parse(readFileSync(new URL('../'+file+'.json',import.meta.url)))
test('search keeps the same seeds, seats and opponents across all candidates within a stage',()=>{
  const seen=new Set()
  for (const {stages,choice} of [load('dashboard/search'),load('dashboard/openings')]) {
    for(const {games,ranks} of stages){
      const panel=id=>games.filter(g=>g.id===id).map(g=>[g.seed,g.seat,g.opponent,g.delay])
      for(const {id} of ranks) assert.deepEqual(panel(id),panel(0))
      const seeds=new Set(games.map(g=>g.seed))
      for(const seed of seeds) {
        assert.ok(!seen.has(seed))
        seen.add(seed)
        assert.deepEqual(panel(0).filter(g=>g[0]===seed).map(g=>g[1]),[0,1])
      }
    }
    assert.deepEqual(stages.at(-1).ranks.map(r=>r.id).sort((a,b)=>a-b),[0,choice])
  }
  const verify=load('dashboard/verification')
  assert.equal(verify.length,48)
  for(const {options} of verify) assert.ok(!seen.has(options.seed))
  const selected=load('dashboard/openings').promote ? 'models/opening' :
    load('dashboard/search').promote ? 'models/challenger' : 'dashboard/relay'
  assert.deepEqual(load('dashboard/candidate'),load(selected))
  const {base,alternative,pivot}=load('dashboard/branch')
  assert.equal(base.path[0][0],pivot)
  assert.deepEqual(base.path[0],alternative.path[0])
})
