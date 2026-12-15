import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {config} from '../season7/towline/plan.js'
import {actions,compile,controller,policy} from '../season7/towline/policy.js'
import {inspect,load} from '../season7/towline/fit.js'
import {dataset,inputs,tests} from '../season7/towline/data.js'
import {comparison,actor,follow} from '../season7/towline/score.js'
import {header,token,width} from '../season7/towline/tactics.js'
import {replay} from '../season7/towline/tree.js'
import {game} from '../season7/lagoon/game.js'
import {fixed} from '../season7/towline/panel.js'
import {compact} from '../season7/studies.js'

const small=load('small')
const {Towline:p}=small.models

test('Towline checks opponents, inputs and every exported Python prediction',()=>{
  assert.equal(small.probes,308)
  assert.ok(small.worst<1e-6)
  const data=inputs('small')
  assert.deepEqual(data.actions,actions)
  assert.deepEqual(data.usage,{jobs:11239,ticks:3458806,starts:324,informed:309,secondCount:1859})
  assert.equal(data.samples.length,324)
  const byEnemy=new Map()
  for(const [j,{task}] of dataset('small').rows.entries()){
    const fold=data.samples[j][0]
    if(byEnemy.has(task.enemy))assert.equal(byEnemy.get(task.enemy),fold)
    byEnemy.set(task.enemy,fold)
  }
  assert.equal(new Set(byEnemy.values()).size,3)
  for(const stage of tests)assert.throws(()=>inputs(stage))
  const fit=read('season7/towline/fit-small.json')
  fit.models.both.early.nets[0].probes[0][0]+=.1
  assert.throws(()=>inspect(fit))
})

test('The JS attention mask excludes missing units and preserves permutations',()=>{
  const model=compile(p.early[0],p.mode)
  const x=new Int8Array(width)
  const empty=model([x])
  assert.ok(empty.every(Number.isFinite))
  x[header+2]=95
  assert.deepEqual(model([x]),empty)
  x[header]=63
  x[header+token]=63
  x[header+token+1]=52
  const y=Int8Array.from(x)
  y.set(x.slice(header,header+token),header+token)
  y.set(x.slice(header+token,header+2*token),header)
  const a=model([x]),b=model([y])
  assert.ok(a.every((v,i)=>Math.abs(v-b[i])<1e-12))
  assert.notDeepEqual(a,empty)
  y[header]=-63
  assert.throws(()=>model([y]))
  assert.throws(()=>model([y.slice(1)]))
  assert.throws(()=>model([]))
  assert.throws(()=>controller(p)(x,1))
  assert.throws(()=>policy({...p,mode:'flat'}))
  assert.throws(()=>policy({...p,margin:-1}))
  const v=config('newstarts',0).players.Vortex
  assert.throws(()=>createAgent({...fixed(v,1),towline:{fixed:[1,1],model:p,span:82}},3000))
})

test('Evaluation visits only the chosen branch, with no opportunity to see an alternative',()=>{
  const poison=()=>{throw Error('read forbidden branch')}
  const data=dataset('newstarts')
  const source=data.rows.find(r=>r.branches[2]?.second)
  const row={start:source.start,branches:Array.from({length:6},(_,i)=>i===2?
    {second:source.branches[2].second,ends:new Proxy(source.branches[2].ends,{get:(a,k)=>k==='3'?a[k]:poison()})}:
    {get second(){return poison()}})}
  let calls=0
  const g=follow(row,(x,second)=>{
    assert.equal(x.length,width)
    assert.equal(!!second,calls++===1)
    return second?3:2
  })
  assert.equal(calls,2)
  assert.deepEqual(g.row,source.branches[2].ends[3])
  assert.throws(()=>follow(source,()=>42))
})

test('Held panels match independent complete simulations in both seats',()=>{
  for(const stage of ['newstarts','newactors']){
    const c=config(stage,0),{games,spec,step,usage,decisions}=comparison(stage)
    const q=compact(spec,games,step)
    assert.equal(q.n,3)
    assert.equal(usage.jobs,stage==='newstarts'?5622:3633)
    const wins=rows=>rows.filter(g=>g.result===1).length
    assert.deepEqual([wins(games.Keep),wins(games.Towline),wins(games.Flat)],
      stage==='newstarts'?[103,102,113]:[71,72,74])
    for(const id of ['Flat','Towline','Early','Late','Direct','Clone'])for(const seat of [0,1]){
      const idx=decisions[id].findIndex(d=>d.task.seat===seat&&(d.i||d.j)&&d.changes)
      assert.ok(idx>=0,id+' in '+stage)
      const {task,i,j,changes}=decisions[id][idx],base=c.players[task.player]
      const active=id==='Early'||id==='Late'?fixed(base,c.actions[i],c.actions[j],c.span):actor(id,base,small.models)
      const {row}=replay(c,task,i,j),g=games[id][idx]
      assert.deepEqual(row,[g.result,g.ticks,changes])
      assert.deepEqual(game(active,c.bench[task.enemy],task),row)
    }
  }
})
