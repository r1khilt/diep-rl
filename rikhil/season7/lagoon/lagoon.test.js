import test from 'node:test'
import assert from 'node:assert/strict'
import {createLagoon,persistence} from './index.js'
import {load,design,tasks,play} from './run.js'
import {rank,freeze} from './select.js'
import {builds} from './build.js'
import {league} from './league.js'
import {createHash} from 'node:crypto'
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')

test('Builds preserve both stat allocations and all underlying pilot weights',()=>{
  for(const [i,id] of ['Zero','One','Two'].entries()){
    const p=builds[id]
    assert.deepEqual(p.build,p.pilot.build)
    assert.equal(p.build.stats[4],i)
    assert.equal(p.build.stats.reduce((s,v)=>s+v,0),33)
    assert.deepEqual(p.pilot.ballast,builds.Vortex.pilot.ballast)
    assert.equal(p.pilot.luff,builds.Vortex.pilot.luff)
    assert.equal(p.pilot.trim,builds.Vortex.pilot.trim)
  }
  assert.deepEqual(rank(load('screen')),load('rank'))
  assert.deepEqual(freeze(load('adapt')),load('local'))
})
test('Motion persistence updates only after both observations, skipping missing labels',()=>{
  const model=persistence()
  const q={nx:1,ny:0,velocity:5,mid:10,end:20}
  model.record({...q})
  model.observe(10,0,0)
  model.observe(19,0,-45)
  assert.deepEqual(model.read(),{updates:0,factor:.4})
  model.observe(20,0,-50)
  assert.equal(model.read().updates,1)
  assert.ok(model.read().factor<0)
  model.record({...q,mid:35,end:45})
  model.observe(40,0,0)
  model.observe(45,0,25)
  assert.equal(model.read().updates,1)
})
test('Repeat delivery is idempotent and learning resets between duels',()=>{
  const cmd={fire:true,aimX:1,aimY:0,dx:1,dy:0}
  let n=0
  const setup=()=>createLagoon(load('local').selected,4000,()=>{n++;return cmd})
  const act=setup()
  for(let tick=0;tick<100;tick++){
    const f={alive:true,tick,healthFraction:1,gridX:0,gridY:0,
      entities:[{x:550,y:3*tick-120,radius:34,sides:1,color:15}]}
    const a=act(f)
    assert.equal(act(f),a)
    if(tick<48)assert.equal(a,cmd)
  }
  assert.equal(n,100)
  assert.ok(act.learning().updates>0)
  assert.equal(setup().learning().updates,0)
})
test('Disjoint schedules, league actor hashes, ledger and matched first-seat replays',()=>{
  const ledger=load('ledger'),used=new Set()
  let ticks=0,games=0
  for(const stage of ['screen','adapt','repeat','league']){
    const [seed,n,modes,bench,players]=stage==='league'?league():design(stage)
    const data=load(stage)
    assert.equal(hash(data),ledger.stages[stage].digest)
    assert.deepEqual(data.ids,Object.keys(players))
    if(stage==='league')for(const [id,w] of Object.entries(bench))
      assert.equal(hash(w),load('lines')[id].sha256)
    const schedule=tasks(seed,n,modes,bench)
    assert.deepEqual(data.rows.map(r=>r[0]),schedule)
    for(const [q,results] of data.rows){
      assert.ok(q.seed>=2145500000&&q.seed<2146000000)
      if(!q.seat){
        assert.ok(!used.has(q.seed));used.add(q.seed)
      }
      for(const g of results){
        games++;ticks+=g[1]
        assert.ok(g[1]>0&&g[1]<=1500)
      }
    }
    const [q,results]=data.rows.find(([t])=>bench[t.enemy].build.tank===52)
    assert.deepEqual(Object.values(players).map(w=>play(q,bench,w)),results)
  }
  assert.equal(ledger.ticks,ticks)
  assert.equal(ledger.games,games)
})
