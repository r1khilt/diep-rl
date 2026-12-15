import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {checkConfig,contestant,generation,play,advance} from '../season7/gyre/league.js'
import {config,path,stages,verify} from '../season7/gyre/neap.js'

test('Full-rate training retains Vortex on the deployed build, including its two-tick response',()=>{
  const c=config('neap',1),{Vortex}=c.bench
  assert.deepEqual(Vortex,read('models/vortex.json'))
  assert.equal(digest(contestant(c,c.preload[0])),digest(Vortex))
  assert.equal(contestant(c,null),Vortex)
  const w=contestant(c,c.preload[1])
  const experts=x=>x.pilot.ballast.pilot.prismarc.experts
  assert.notDeepEqual(experts(w).Gyreregular,experts(Vortex).Gyreregular)
  assert.deepEqual(experts(w).Gyrehalf,experts(Vortex).Gyrehalf)
  assert.equal(w.pilot.trim,Vortex.pilot.trim)
  assert.equal(w.build.stats[4],5)
  assert.throws(()=>checkConfig({...c,kind:'gaps'}))
  assert.throws(()=>checkConfig({...c,conditions:['sampled']}))
  assert.throws(()=>checkConfig({...c,loadout:'Unknown'}))
})
test('The matched budget has nonoverlapping layouts and independent static and residual restarts',()=>{
  const seen=new Set()
  let total=0
  for(const stage of Object.keys(stages))for(let i=0;i<stages[stage].count;i++){
    const c=config(stage,i)
    assert.equal(c.dynamic,!!(i%2))
    const jobs=checkConfig(c)
    if(stage==='neap')total+=jobs
    for(let j=0;j<c.generations*(c.first+c.deep);j++){
      assert.ok(!seen.has(c.seed+j))
      seen.add(c.seed+j)
    }
    const first=generation(c,0)
    assert.equal(first.first[0].enemy,'Vortex')
    assert.equal(first.deep[0].enemy,'Vortex')
    if(!c.dynamic)assert.ok(first.genes.every(g=>!g?.net))
  }
  assert.equal(total,318720)
})
test('Neap smoke runs replay the current pilot and the archived policies in both seats',()=>{
  for(const i of [0,1]){
    const c=config('neapcheck',i),q=read(path('neapcheck',i))
    verify('neapcheck',i,q)
    const first=generation(c,0)
    const state=advance(c,first,q.history[0])
    assert.equal(state.recent.length,1)
    for(const seat of [0,1])for(const j of [0,2]){
      const result=play(c,{...first.first[0],seat},first.genes[j])
      assert.deepEqual(result,q.history[0].first[j][seat])
    }
    assert.deepEqual(contestant(c,state.recent[0]).build,c.bench.Vortex.build)
    q.history[0].signature='changed'
    assert.throws(()=>verify('neapcheck',i,q))
  }
})
