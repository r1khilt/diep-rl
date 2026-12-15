import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {path,training,held,schedule} from '../season7/solent/game.js'
import {check} from '../season7/solent/evaluate.js'
import {choose,createSolent} from '../season7/solent/index.js'
import {mirror} from '../season7/solent/fit.js'

test('Solent uses camera-only steering, caches repeated frames and retires on broken cadence',()=>{
  let count=0
  const base={dx:-1,dy:0,aimX:.34,aimY:-.2,fire:true}
  const act=createSolent(1,3000,()=>{count++;return base})
  for(let tick=0;tick<=24;tick+=2){
    const f={alive:true,tick,gridX:0,gridY:0,healthFraction:1,entities:[
      {color:15,sides:4,radius:31,x:420,y:0},
      {color:15,sides:1,radius:17,x:300,y:170},
      ...(tick===2?[{color:2,sides:1,radius:14,x:60,y:0}]:[])
    ]}
    const a=act(f)
    assert.equal(a,act(f))
    assert.equal(a.aimX,base.aimX)
    assert.equal(a.aimY,base.aimY)
    assert.equal(a.fire,true)
    if(tick<18)assert.equal(a,base)
    else assert.notEqual(a.dx,base.dx)
  }
  assert.equal(count,13)
  assert.equal(act.stats.x.length,21)
  assert.equal(act.stats.at,18)
  assert.equal(act({alive:true,tick:25}),base)
  assert.equal(act({alive:true,tick:27}),base)
})

test('Solent restores the same observations on reflection twice and abstains on ties',()=>{
  const x=Array.from({length:21},(_,j)=>j)
  assert.deepEqual(mirror(mirror(x)),x)
  const model={margin:.05,forest:[[.05],[0],[-.1]]}
  assert.equal(choose(model,x),0)
  model.forest[1]=[[0,1,.3,0]]
  assert.equal(choose(model,x),2)
})

test('Solent fits paired outcomes from separate training pilots',()=>{
  const rows=read(path('train'))
  assert.equal(digest(rows),read(path('selection')).source)
  assert.deepEqual(rows.map(({seed,seat,enemy,condition})=>({seed,seat,enemy,condition})),schedule(training,2146500000,16))
  const seen=new Set(Object.values(training).map(digest))
  for(const w of Object.values(held))assert.ok(!seen.has(digest(w)))
  const model=read(path('model'))
  assert.equal(model.forest.length,3)
  for(const r of rows){
    assert.equal(r.games.length,4)
    assert.equal(r.games[0][4],0)
    if(r.x){
      assert.equal(r.x.length,21)
      assert.ok(r.x.every(Number.isFinite))
      assert.ok([0,1,2,3].includes(choose(model,r.x)))
    }
  }
})

test('Solent holds out the main roster and preserves Vortex outside its gate',()=>{
  const main=check('main',read(path('main')))
  assert.equal(main.Solent.delta.starts,192)
  assert.ok(main.Solent.selected>0)
  for(const id of ['guard','negative']){
    const out=read(path(id))
    assert.equal(check(id,out).Solent.selected,0)
    for(const {games} of out.rows)assert.deepEqual(games.Solent,games.Vortex)
  }
})

test('Solent diagnostic activates without reusing main starts',()=>{
  const out=read(path('diagnostic')),report=check('diagnostic',out)
  assert.ok(report.Open.changes>0)
  const other=new Set(read(path('main')).rows.map(q=>q.job.seed))
  for(const r of out.rows)assert.ok(!other.has(r.job.seed))
})

test('Solent reproduces both serialized training artifacts',async()=>{
  const {learn}=await import('../season7/solent/fit.js')
  const {model,...selection}=learn(read(path('train')))
  assert.equal(digest(model),digest(read(path('model'))))
  assert.equal(digest(selection),digest(read(path('selection'))))
})
