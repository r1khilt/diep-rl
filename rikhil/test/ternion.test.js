import test from 'node:test'
import assert from 'node:assert/strict'
import {createTernion} from '../season7/ternion/index.js'
import {createLearned} from '../season7/ternion/decision.js'
import {fit} from '../season7/ternion/fit.js'
import {report} from '../season7/ternion/report.js'
import {load,primary,feeds,Lumen,schedule} from '../season7/ternion/setup.js'
import {plans,compare} from '../season7/ternion/confirm.js'
import {jobs,arms,plan,sample} from '../season7/ternion/collect.js'
import {jobs as screen} from '../season7/ternion/study.js'
import {extra} from '../season7/ternion/extra.js'
import {game} from '../season7/lagoon/game.js'
const model=load('local')
const canonical=v=>JSON.parse(JSON.stringify(v))
test('Ternion training labels, paired decisions, policy and uncertainty replay',()=>{
  const train=load('train')
  assert.deepEqual(train.options,arms())
  assert.deepEqual(train.rows.map(q=>q.task),jobs)
  for(const [i,q] of train.rows.entries()){
    assert.deepEqual(plan(i,train.options),{depth:q.depth,prefix:q.prefix})
    if(q.point){
      assert.equal(q.point.vector.length,17)
      assert.ok(q.point.vector.every(Number.isFinite))
      assert.equal(q.results.length,train.options.length)
    }else assert.equal(q.results.length,1)
  }
  const trained=fit(train)
  assert.deepEqual(trained.model,model)
  assert.deepEqual(trained.diagnostics,load('fit'))
  assert.deepEqual(report(),{ledger:load('ledger'),metrics:load('report')})
  const i=train.rows.findIndex(q=>q.depth>0&&q.prefix&&q.point)
  assert.ok(i>=0)
  assert.deepEqual(canonical(sample(jobs[i],i,train.options)),train.rows[i])
})
test('Local paired schedules, fresh policy results and disjoint seed ranges',()=>{
  const seen=new Set()
  function check(tasks){
    for(const q of tasks)if(!q.seat){
      assert.ok(q.seed>=1797900000&&q.seed<1797950000&&!seen.has(q.seed))
      seen.add(q.seed)
    }
  }
  check(schedule(1797900000,1,feeds,primary))
  check(screen);check(extra);check(jobs)
  for(const [k,spec] of Object.entries(plans)){
    const tasks=schedule(...spec),rows=load(k)
    check(tasks)
    assert.deepEqual(tasks,rows.map(r=>r[0]))
    for(const [,g] of rows){
      assert.equal(g[0][3],g[1][3])
      assert.equal(g[0][3],g[2][3])
    }
    if(k==='transfer')assert.deepEqual(compare(tasks[0],spec[3],model),rows[0][1])
    if(k==='stable')for(const [,g] of rows)assert.deepEqual(g,[g[0],g[0],g[0]])
  }
})
test('Ternion uses only delivered frames and past commands, ignores duplicate deliveries',()=>{
  const task=screen[0],inputs=[]
  let side
  game(Lumen,primary[task.enemy],task,(base,r)=>{
    side=r
    return f=>{
      const a=base(f)
      if(f?.alive)inputs.push([f,a])
      return a
    }
  })
  const fields=new Set(['alive','entities','tick','gridX','gridY','healthFraction'])
  function replay(make,n){
    let i=0
    const act=make(()=>inputs[i++][1]),out=[]
    for(const [frame] of inputs.slice(0,n)){
      const f=new Proxy(frame,{get(o,k){
        assert.ok(fields.has(k),String(k))
        return o[k]
      }})
      const a=act(f)
      assert.equal(act(f),a)
      out.push(a)
    }
    assert.equal(i,n)
    assert.ok(act.sample().start!==null)
    return out
  }
  for(const init of [a=>createTernion({fixed:8},side,a),a=>createLearned(model,side,a)]){
    const n=Math.floor(inputs.length*.7)
    assert.deepEqual(replay(init,n),replay(init,inputs.length).slice(0,n))
  }
})
