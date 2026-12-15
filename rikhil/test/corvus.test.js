import assert from 'node:assert/strict'
import test from 'node:test'
import {createAgent} from '../season4/agents.js'
import {read} from '../season6/common.js'
import {playable} from '../season7/corvus/playable.js'
import {panel,report} from '../season7/corvus/recipe.js'
import {check,match,plan} from '../season7/polar/bench.js'
import {duelWorker} from '../sim/episode.js'

test('Corvus keeps the deployed Juno build and rejects altered configurations',()=>{
  const c=playable('Corvus',read)
  assert.deepEqual(c.build,{tank:42,stats:[0,7,7,7,2,6,4,0]})
  assert.deepEqual(c.build,c.pilot.build)
  assert.throws(()=>playable('Unknown',read))
  assert.throws(()=>createAgent({...c,build:{...c.build,tank:14}},3000))
  assert.throws(()=>createAgent({...c,corvus:{...c.corvus,extra:true}},3000))
  assert.throws(()=>createAgent({...c,corvus:{...c.corvus,drive:NaN}},3000))
})

test('Corvus changes movement alone, preserves repeats and retires after a camera gap',()=>{
  const c=playable('Corvus',read),tempo=read('models/tempo.json')
  const sim=duelWorker()({seed:1902980000,side:3000},'center',[c.build,tempo.build])
  const rival=createAgent(tempo,3000),corvus=createAgent(c,3000),juno=createAgent(c.pilot,3000)
  let frames=sim.observe(),changed=0
  for(let i=0;i<90;i++){
    if(i===55){frames=sim.step([{},rival(frames[1])]);continue}
    const f=frames[0],a=juno(f),b=corvus(f)
    assert.deepEqual(corvus(f),b)
    const {dx,dy,...unchanged}=b
    assert.deepEqual({...unchanged,dx:a.dx,dy:a.dy},a)
    if(i>55)assert.deepEqual(b,a)
    if(dx!==a.dx||dy!==a.dy)changed++
    frames=sim.step([b,rival(frames[1])])
  }
  assert.ok(changed>0)
})

test('Corvus records use fresh disjoint starts, match both seats and replay exactly',async()=>{
  const seeds=new Set()
  for(const key of ['tempo','league','variants','timing','legacy','classic']){
    const spec=await panel(key),data=read('season7/corvus/'+key+'.json')
    const rows=check(spec,data),jobs=plan(spec)
    for(let j=0;j<jobs.length;j+=2){
      const g=jobs[j]
      assert.deepEqual([g.seat,jobs[j+1].seat],[0,1])
      assert.deepEqual({...g,seat:1},jobs[j+1])
      assert.ok(g.seed>=2089980000&&g.seed<2089987000&&!seeds.has(g.seed))
      seeds.add(g.seed)
    }
    const {all}=report(spec,data)
    if(key==='tempo'){
      assert.ok(all.Corvus.mean>.5&&all.gain.lo>0)
      const i=rows.Corvus.findIndex((g,j)=>g.result>0&&rows.Juno[j].result<0)
      assert.ok(i>=0)
      for(const id of ['Juno','Corvus'])for(const j of [i&~1,i|1])
        assert.deepEqual(match(spec,jobs[j],id),data.records[id][j])
    }
    if(key==='league'||key==='classic'){
      assert.equal(Object.keys(spec.bench).length,48)
      // The two 48-opponent schedules cover very different sets of classes.
      const tanks=new Set(Object.values(spec.bench).map(p=>p.build.tank))
      assert.equal(tanks.has(14),key==='classic')
      assert.equal(tanks.size,key==='league'?9:48)
      for(const [i,g] of jobs.entries()){
        if(g.tank!==14)assert.deepEqual(data.records.Corvus[i],data.records.Juno[i])
      }
    }
  }
})
