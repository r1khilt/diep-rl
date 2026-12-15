import {test} from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {game} from '../season7/lagoon/game.js'
import {createAgent} from '../season4/agents.js'
import {response} from '../season7/meridian/azimuth/response.js'
import {load,peers} from '../season7/meridian/azimuth/bench.js'
import {plan} from '../season7/meridian/azimuth/fields.js'
import {players} from '../season7/meridian/azimuth/confirm.js'
import {report,hash} from '../season7/meridian/azimuth/report.js'
import {playable,createAzimuth} from '../season7/meridian/azimuth/playable.js'

test('Azimuth delayed fit accepts only the exact visible target instant',()=>{
 const r=response(2)
 const row={x:0,y:0,nx:1,ny:0,scale:150,z:[1,1],base:0}
 assert.equal(r.predict({...row,end:30}),0)
 r.see(29,0,80)
 assert.equal(r.stats().count,0)
 r.see(31,0,80)
 assert.equal(r.stats().count,0)
 r.predict({...row,end:62})
 r.see(62,0,80)
 assert.equal(r.stats().count,1)
 assert.ok(r.predict({...row,end:94})>0)
 assert.equal(response(2).predict({...row,end:94}),0)
})
test('Azimuth runtime matches each frozen build and rejects malformed deployments',()=>{
 for(const k of ['Azimuth','Four','Raw','Still','Linear']){
  const v=playable(k==='Azimuth'?k:'Azimuth'+k,read)
  assert.equal(hash(v.pilot&&v.azimuth?v.pilot:v),hash(players[k][0]))
  if(v.azimuth)assert.equal(typeof createAzimuth(v,3000,createAgent),'function')
 }
 const v=playable('Azimuth',read)
 assert.throws(()=>playable('Other',read))
 assert.throws(()=>createAzimuth({...v,azimuth:'AzimuthFour'},3000,createAgent))
 assert.throws(()=>createAzimuth({...v,build:{tank:42,stats:[]}},3000,createAgent))
 assert.throws(()=>createAzimuth({...v,pilot:v},3000,createAgent))
 assert.throws(()=>createAzimuth(v,NaN,createAgent))
})
test('Azimuth recorded counts and disjoint retest starts',()=>{
 const {metrics,ledger}=report()
 assert.deepEqual(ledger,load('ledger'));assert.deepEqual(metrics,load('report'))
 const seen=new Set()
 for(const name of Object.keys(ledger.stages)){
  const rows=load(name)
  if(name in metrics){
    assert.deepEqual(rows.map(q=>q[0]),plan(name))
    for(const [t] of rows)assert.ok(!seen.has(t.seed))
  }
  for(const [t,g] of rows){
    seen.add(t.seed)
    assert.ok(t.seed>=2007000000&&t.seed<2007300000)
    for(const [score,ticks] of Object.values(g)){
      assert.ok([-1,0,1].includes(score)&&ticks>0&&ticks<=1500)
    }
  }
 }
})
test('Azimuth deployment replays both seats and consumes only delivered observations',()=>{
 const keys=new Set(['alive','tick','gridX','gridY','entities','tank','stats','healthFraction','points','score','level'])
 const pair=load('repeat').slice(0,2)
 for(const [t,g] of pair){
  const v=playable('Azimuth',read)
  const actual=game(v.pilot,peers[t.enemy],t,(base,side)=>{
    const deployed=createAzimuth(v,side,()=>base)
    const act=f=>{
      const q=new Proxy(f,{get(o,k){
       if(typeof k==='string')assert.ok(keys.has(k),k)
       return o[k]
      }})
      const a=deployed(q)
      assert.deepEqual(deployed(q),a)
      return a
    }
    act.usage=deployed.usage
    return act
  })
  assert.deepEqual(actual,g.Azimuth)
 }
})
