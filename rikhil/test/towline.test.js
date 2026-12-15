import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {createAgent} from '../season4/agents.js'
import {match,check,plan} from '../season7/polar/bench.js'
import {config,designs,outside,rivals} from '../season7/towline/plan.js'
import {control,width} from '../season7/towline/tactics.js'
import {fixed,panels} from '../season7/towline/panel.js'
import {collect,tasks,verify,replay} from '../season7/towline/tree.js'

const load=stage=>read('season7/towline/'+stage+'-0.json')
test('A steering intervention requires a visible Factory, an escort and a fresh decision',()=>{
  const base={fire:true,aimX:.2,aimY:.3,dx:-1,dy:0}
  const frame=(tick,entities)=>({tick,entities,alive:true,healthFraction:1,gridX:0,gridY:0})
  const box={sides:4,color:15,x:350,y:30,radius:31}
  const escort={sides:1,color:15,x:175,y:0,radius:17}
  let offers=0,calls=0
  const act=control(()=>{calls++;return base},3500,5,(x,j)=>{
    assert.equal(x.length,width)
    assert.equal(j,offers++)
    return 1
  })
  for(let i=0;i<18;i++)assert.equal(act(frame(i,[escort])),base)
  const q=frame(18,[box,escort])
  const command=act(q)
  assert.equal(act(q),command)
  assert.equal(command.dx,1)
  assert.equal(offers,1)
  assert.equal(calls,19)
  for(let i=19;i<=190;i++)act(frame(i,[box,escort]))
  assert.equal(offers,2)
  assert.equal(act(frame(191,[box,escort])),base)
  assert.throws(()=>createAgent(fixed(panels.trial.players.Keep,16),3500))
})
test('Towline never splits a seat pair across workers or reuses a layout across stages',()=>{
  const created=new Set()
  for(const c of Object.values(panels))for(const row of plan(c))if(!row.seat){
    assert.ok(!created.has(row.seed))
    created.add(row.seed)
  }
  const seen=new Set(Object.values(rivals).map(digest))
  for(const weights of Object.values(outside))assert.ok(!seen.has(digest(weights)))
  for(const [name,{parts}] of Object.entries(designs)){
    const c=config(name,0)
    let covered=0
    for(let j=0;j<parts;j++){
      const jobs=tasks(config(name,j))
      for(let i=0;i<jobs.length;i+=2){
        const task=jobs[i]
        assert.equal(task.seat,0)
        assert.deepEqual(jobs[i+1],{...task,seat:1})
        assert.ok(!created.has(task.seed))
        created.add(task.seed)
        covered++
      }
    }
    assert.equal(covered,c.n*c.conditions.length*Object.keys(c.bench).length*Object.keys(c.players).length)
  }
})
test('Replaying the exact prefix at each decision reproduces the deployed actor',()=>{
  for(const [stage,count,informed] of [['smoke',36,3],['pilot',2422,64]]){
    const c=config(stage,0),q=load(stage)
    const stats=verify(c,q)
    assert.equal(stats.jobs,count)
    assert.equal(stats.informed,informed)
    for(const seat of [0,1]){
      const {task,branches,start}=q.rows.find(r=>r.task.seat===seat&&r.branches[1]?.second)
      for(const [i,j] of [[0,0],[1,2]]){
        const {history,row}=replay(c,task,i,j)
        assert.deepEqual(history[0],start)
        if(branches[i].second)assert.deepEqual(history[1],branches[i].second)
        assert.deepEqual(row,branches[i].ends[j])
        const pilot=c.players[task.player]
        const actor=i||j?fixed(pilot,c.actions[i],c.actions[j],c.span):pilot
        const g=match({...c,players:{Actor:actor}},{...task,condition:task.mode},'Actor')
        assert.deepEqual(row.slice(0,2),g.slice(0,2))
      }
    }
  }
})
test('Truncated branches, altered features and inconsistent prefixes are rejected',()=>{
  const c=config('smoke',0),q=load('smoke')
  for(const mutate of [
    v=>v.rows[0].branches[1].ends.pop(),v=>v.rows[0].branches.pop(),
    v=>v.rows[0].start[1]='wrong',v=>v.usage.jobs++,v=>v.hash='other',v=>v.rows.reverse(),
    v=>v.rows[0].branches[1].second[0]=v.rows[0].start[0]
  ]){
    const b=structuredClone(q)
    mutate(b)
    assert.throws(()=>verify(c,b))
  }
  assert.throws(()=>collect(c,q.rows[0].task,(_,task,i,j)=>({
    history:[[25,'start'],[107,j?'changed':'first']],row:[0,240,0]
  })))
})
test('The initial screen and transfer panels use the registered fixed choices',()=>{
  for(const k of ['trial','two','cross']){
    const c=panels[k],q=read('season7/towline/'+k+'.json'),g=check(c,q)
    const i=g.Screen.findIndex((r,i)=>r.result!==g.Keep[i].result)
    assert.ok(i>=0)
    assert.deepEqual(match(c,g.Screen[i],'Screen'),q.records.Screen[i])
  }
})
