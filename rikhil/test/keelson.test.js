import test from 'node:test'
import assert from 'node:assert/strict'
import {game} from '../season7/keelson/game.js'
import {createKeelson,choose} from '../season7/keelson/index.js'
import {load,stages,tasks} from '../season7/keelson/run.js'
import {fit} from '../season7/keelson/fit.js'
import {plans} from '../season7/keelson/confirm.js'
import {report} from '../season7/keelson/report.js'
const model=load('local')

test('Refitting paired labels gives identical policy and cross-validation',()=>{
  const trained=fit(load('train').rows)
  assert.deepEqual(trained.model,model)
  assert.deepEqual(trained.diagnostics,load('diagnostics'))
})

test('All matched arms have common decision vectors and disjoint starts across panels',()=>{
  const used=new Set(load('probe').map(([t])=>t.seed))
  for(const [name,spec] of Object.entries({...stages,...plans})){
    const rows=load(name).rows
    assert.deepEqual(rows.map(r=>r[0]),tasks(...spec))
    for(const [task,games,rerun] of rows){
      if(!task.seat){
        assert.ok(task.seed>=2144500000&&task.seed<2145000000&&!used.has(task.seed))
        used.add(task.seed)
      }
      const sample=games[0][4]
      assert.equal(sample.changed,0)
      for(const g of games){
        assert.deepEqual(g[4].vector,sample.vector)
        assert.equal(g[4].at,sample.at)
      }
      if(name in plans){
        const selected=sample.vector?choose(model,sample.vector):0
        assert.equal(games[1][4].choice,selected)
        assert.equal(rerun,selected!==0)
        if(!rerun)assert.deepEqual(games[0],games[1])
      }
    }
  }
  assert.deepEqual(report(),{ledger:load('ledger'),metrics:load('report')})
})

test('Selected branch and hold branch exactly replay with identical pilot commands until decision',()=>{
  const rows=load('repeat').rows
  for(const rerun of [true,false]){
    const row=rows.find(q=>q[2]===rerun)
    if(!row)continue
    const [task,results]=row
    const trace=[]
    for(const [i,p] of [{fixed:0},model].entries()){
      const actions=[]
      const result=game(plans.repeat[3][task.enemy],task,(pilot,side)=>{
        const act=createKeelson(p,side,pilot)
        const capture=f=>{
          const a=act(f)
          if(f.alive&&act.sample().at===null)actions.push([a.dx,a.dy,a.aimX,a.aimY,a.fire])
          return a
        }
        capture.sample=act.sample
        return capture
      })
      assert.deepEqual(result,results[i])
      trace.push(actions)
    }
    assert.deepEqual(trace[0],trace[1])
    assert.ok(trace[0].length>0)
  }
})

test('A missed delivery permanently disables the correction, including on duplicate frames',()=>{
  const a={dx:1,dy:0,aimX:.1,aimY:.1,fire:true}
  let calls=0
  const act=createKeelson({fixed:1},3000,()=>{calls++;return a})
  for(const tick of [0,2,2,600]){
    assert.equal(act({alive:true,tick,entities:[],healthFraction:1}),a)
  }
  assert.equal(calls,3)
  assert.deepEqual(act.sample(),{at:null,vector:null,choice:0,changed:0})
})
