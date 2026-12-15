import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture,roster} from '../season7/throughput/fixture.js'
import {attach} from '../season7/throughput/view.js'
import {verify} from '../season7/throughput/verify.js'

test('Throughput fixtures use both seats, every ordered matchup and disjoint seeds',()=>{
  const jobs=fixture(1041700000,20,96)
  const name=w=>Object.keys(roster).find(k=>roster[k]===w)
  assert.equal(new Set(jobs.map(g=>g.seed)).size,20)
  assert.equal(new Set(jobs.map(g=>g.policies.map(name).join('/'))).size,20)
  assert.ok(jobs.every(j=>j.policies[0]!==j.policies[1]))
  for(const w of Object.values(roster)){
    assert.equal(jobs.filter(j=>j.policies[0]===w&&j.seat===0).length,2)
    assert.equal(jobs.filter(j=>j.policies[0]===w&&j.seat===1).length,2)
  }
  assert.throws(()=>fixture(1040999999))
  assert.throws(()=>fixture(1049999999,2))
})

test('Silent mode overrides only two instance methods and fails on an unsupported camera',()=>{
  class Camera{
    constructor(){this.view=[]}
    compileCreation(){return 'create'}
    compileUpdate(){return 'update'}
    updateView(){return 'same'}
  }
  const camera=new Camera(),other=new Camera()
  const mock=x=>({server:()=>({clients:[{camera:x}]})})
  attach(mock(camera),'silent')
  assert.equal(camera.updateView(),other.updateView())
  assert.equal(camera.compileCreation(),undefined)
  assert.equal(camera.compileUpdate(),undefined)
  assert.equal(other.compileUpdate(),'update')
  assert.throws(()=>attach(mock({}),'silent'))
  assert.throws(()=>attach(mock(other),'unknown'))
})

test('Offline optimizations preserve stock per-tick traces, including delayed cameras',()=>{
  const tasks=fixture(1041800000,6,96)
  const rows=verify(tasks)
  assert.equal(rows.length,6)
  assert.equal(new Set(rows.map(r=>r.digest)).size,6)
  assert.ok(rows.some(r=>r.condition==='lag')&&rows.some(r=>r.condition==='arrival'))
})
