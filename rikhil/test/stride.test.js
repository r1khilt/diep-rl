import assert from 'node:assert/strict'
import test from 'node:test'
import {split} from '../season7/stride/index.js'
import {panels} from '../season7/stride/recipe.js'
import {read} from '../season6/common.js'
import {match,check} from '../season7/polar/bench.js'

const frame=tick=>({alive:true,tick})
const factory=log=>name=>({tick})=>{
  log.push([name,tick])
  const d=name==='fast'?1:-1
  return {dx:d,dy:-d,aimX:d*tick,aimY:d*2,fire:d>0}
}
test('Stride holds the last delivered answer and falls back permanently after a gap',()=>{
  for(const phase of [0,1]){
    const log=[]
    const act=split({part:'both',phase},'fast','slow',3000,factory(log))
    const a=act(frame(41))
    assert.equal(a,act(frame(41)))
    assert.equal(a.aimX,phase?41:-41)
    assert.equal(act(frame(42)).aimX,phase?-42:-41)
    assert.equal(act(frame(43)).aimX,phase?-42:-43)
    for(const tick of [45,46,47])assert.equal(act(frame(tick)).aimX,tick)
    assert.deepEqual(log.filter(([k])=>k==='slow').map(q=>q[1]),phase?[42]:[41,43])
    assert.deepEqual(log.filter(([k])=>k==='fast').map(q=>q[1]),[41,42,43,45,46,47])
  }
  assert.throws(()=>split({part:'aim',phase:2},'fast','slow',3000,factory([])))
})

test('Movement and aim each have a control that holds the other output fixed',()=>{
  for(const part of ['motion','aim']){
    const act=split({part},'fast','slow',3000,factory([]))
    act(frame(1))
    const a=act(frame(2))
    assert.deepEqual(a,part==='motion'?{dx:-1,dy:1,aimX:2,aimY:2,fire:true}:
      {dx:1,dy:-1,aimX:-1,aimY:-2,fire:false})
  }
})

test('Stride fails on full feeds and leaves two-tick and gap records untouched',()=>{
  const q=read('season7/stride/first.json'),c=panels.first
  const g=check(c,q)
  assert.equal(g.Odd.filter(r=>r.result<0).length,48)
  assert.equal(g.Dual5.filter(r=>r.result<0).length,3)
  for(const [id,seat] of [['Motion',0],['Continuous',1],['Odd',0],['Aim',1]]){
    const i=g[id].findIndex((v,j)=>v.seat===seat&&v.result!==g.Dual5[j].result)
    assert.ok(i>=0)
    assert.deepEqual(match(c,g[id][i],id),q.records[id][i])
  }
  const control=read('season7/stride/control.json')
  check(panels.control,control)
  for(const id of ['Even','Continuous'])assert.deepEqual(control.records[id],control.records.Dual5)
})
