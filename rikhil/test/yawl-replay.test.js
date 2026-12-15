import test from 'node:test'
import assert from 'node:assert/strict'
import {digest} from '../season7/matched.js'
import {createAgent} from '../season4/agents.js'
import {measured} from '../season7/yawl/compare.js'
import {Forecast,panels} from '../season7/yawl/replicate.js'
import {plan,match,check} from '../season7/polar/bench.js'
import {audit} from '../season7/yawl/audit.js'
import {read} from '../season6/common.js'

test('The archived Yawl measurements reconstruct and replay through the main registry in each seat',()=>{
  assert.deepEqual(audit(),read('season7/yawl/audit.json'))
  for(const id of ['fixed','fresh']){
    const {spec,rows}=measured(id)
    const packet=read('season7/yawl/'+id+'.json')
    for(const seat of [0,1])for(const key of ['Auto5','Streamliner']){
      const i=rows.Yawl.findIndex(q=>q.seat===seat&&q.enemy.startsWith(key)&&q.changes)
      assert.ok(i>=0)
      const [r,t,,a,b]=match(spec,rows.Yawl[i],'Yawl')
      assert.deepEqual([r,t,a,b],packet.rows.Yawl[i].slice(0,4))
    }
  }
})
test('The Auto 5 replication reserves separate starts, different opponents and fixed builds',()=>{
  const previous=new Set(['fresh','fixed'].flatMap(id=>Object.values(measured(id).spec.bench).map(digest)))
  const seen=new Set()
  for(const c of Object.values(panels)){
    assert.deepEqual(c.players.Variable.build,c.players.Forecast.build)
    const seenBefore=Object.keys(c.bench).filter(k=>previous.has(digest(c.bench[k])))
    assert.deepEqual(seenBefore,c===panels.repeat?[]:['Streamliner'])
    for(const t of plan(c))if(!t.seat){
      assert.ok(!seen.has(t.seed))
      seen.add(t.seed)
    }
  }
  assert.equal(Object.keys(panels.repeat.bench).length,10)
  assert.equal(Object.keys(panels.field.bench).length,47)
  assert.equal(Forecast.yawl.only,'Auto5')
  for(const yawl of [{},{...Forecast.yawl,drive:NaN},{...Forecast.yawl,only:'other'}])
    assert.throws(()=>createAgent({...Forecast,yawl},3000))
})

test('Auto 5 replication uses ten different controllers and verifies both kinds of reversals',()=>{
  const c=panels.repeat,p=read('season7/yawl/repeat.json')
  const {Variable,Forecast}=check(c,p)
  assert.equal(Variable.length,1960)
  const reversal=value=>Variable.filter((r,i)=>r.result===value&&Forecast[i].result===-value)
  assert.equal(reversal(-1).length,14)
  assert.equal(reversal(1).length,12)
  assert.equal(Variable.filter((r,i)=>!r.result&&Forecast[i].result===1).length,4)
  for(const seat of [0,1]){
    const i=Variable.findIndex((x,i)=>x.seat===seat&&x.result!==Forecast[i].result)
    assert.ok(i>=0)
    assert.deepEqual(match(c,plan(c)[i],'Forecast'),p.records.Forecast[i])
  }
})

test('A false positive against Spread Shot accounts for the only change on the other 47 classes',()=>{
  const c=panels.field,p=read('season7/yawl/field.json')
  const {Variable,Forecast}=check(c,p)
  assert.equal(Variable.length,2632)
  const changed=Variable.flatMap((_,i)=>digest(p.records.Variable[i])===digest(p.records.Forecast[i])?[]:[i])
  assert.equal(changed.length,1)
  const [i]=changed
  assert.deepEqual([Variable[i].enemy,Variable[i].result,Forecast[i].result],['SpreadShot',1,-1])
  assert.deepEqual(match(c,plan(c)[i],'Forecast'),p.records.Forecast[i])
})
