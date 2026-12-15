import test from 'node:test'
import assert from 'node:assert/strict'
import {matrix,robust,chooseActor,uniform,inspect} from '../season7/estuary/solver.js'
import {initial,prototypes,fresh,threats} from '../season7/estuary/field.js'
import {first,load,spec,schedule} from '../season7/estuary/run.js'
import {focus,responseSpec} from '../season7/estuary/response.js'
import {digest} from '../season7/matched.js'
import {build} from '../season7/builds.js'
import {createAgent} from '../season4/agents.js'

test('rectangular game approaches maximin with a threat floor',()=>{
 const A=[[.5,-.5,.1],[-.5,.5,.1]]
 const x=robust(A,uniform(3))
 assert.ok(x.gap<.002)
 assert.ok(Math.abs(x.weights[0]-.5)<.002)
 assert.ok(x.threat.every(p=>p>=.65/3-1e-8))
})
test('fixed prior recovers its best single response',()=>{
 const x=robust([[.25,-.25],[-.3,.2]],[.9,.1],1)
 assert.ok(x.weights[0]>.99)
})
test('reject malformed games and random draws',()=>{
 assert.throws(()=>robust([[1]],[1]))
 assert.throws(()=>robust([[0]],[.3]))
 assert.throws(()=>chooseActor([.5,.5],1))
 assert.equal(chooseActor([0,.3,.7],0),1)
 assert.equal(chooseActor([0,.3,.7],.3),2)
})
test('each player has a legal equipped build and registered controller',()=>{
 for(const w of Object.values({...initial,...prototypes,...fresh,...threats})){
  assert.deepEqual(build(w.build.tank,w.build.stats),w.build)
  assert.equal(typeof createAgent(w,4000),'function')
 }
})
test('fresh variants are disjoint from training',()=>{
 const trained=new Set(Object.values({...initial,...prototypes,...threats}).map(q=>digest(q)))
 for(const w of Object.values(fresh))assert.ok(!trained.has(digest(w)))
})
test('first round pairs both seats at each start and reconstructs every edge',()=>{
 const data=load('first')
 assert.deepEqual(data.config,spec(...first))
 const jobs=schedule(data.config)
 for(let i=0;i<jobs.length;i+=2)assert.deepEqual({...jobs[i],seat:1},jobs[i+1])
 assert.equal(jobs.reduce((n,q)=>n+q.ids.length,0),1092)
 const {A}=matrix(data)
 for(const [i,row] of A.entries())for(const [j,v] of row.entries())assert.ok(v===-A[j][i])
 assert.ok(inspect(data).raw.exploitability<1e-8)
})
test('response screen diversifies beyond initial equilibrium support',()=>{
 const data=load('first')
 assert.equal(new Set(focus(data)).size,8)
 const [actors,bench]=responseSpec(data)
 assert.equal(Object.keys(actors).length,12)
 assert.equal(Object.keys(bench).length,10)
})
test('reject reserved seed violations',()=>{
 assert.throws(()=>spec(initial,initial,2069999999,['center'],1))
 assert.throws(()=>schedule(spec(initial,initial,2079999999,['center'],1)))
})
