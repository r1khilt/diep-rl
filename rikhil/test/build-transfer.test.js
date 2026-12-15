import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {check,match} from '../season7/polar/bench.js'
import {table} from '../season7/polar/paired.js'
import {panels as rapid} from '../season7/sundial/rapid.js'
import {panels as gear} from '../season7/ballast/elite.js'

test('Rapid 5 replicates across the alternate roster in both seats',()=>{
  const c=rapid.changed,q=read('season7/sundial/changed.json')
  const {Haven2,Rapid5,Rapid7}=check(c,q)
  assert.equal(new Set(Rapid5.map(r=>r.tank)).size,48)
  assert.equal(q.usage.jobs,28224)
  const r=table(Rapid5,Haven2,c.seed,false)
  assert.deepEqual(r.grid,[[157,27,205],[15,37,152],[131,65,8619]])
  assert.ok(r.delta.lo>.009&&r.delta.hi<.017)
  assert.equal(Rapid7.filter(g=>g.result===-1).length,402)
  for(const seat of [0,1]){
    const i=Rapid5.findIndex((g,j)=>g.seat===seat&&g.result>Haven2[j].result)
    assert.ok(i>=0)
    assert.deepEqual(match(c,Rapid5[i],'Rapid5'),q.records.Rapid5[i])
  }
})

test('Ungated Trim isolates steering at each of three build speeds',()=>{
  const c=gear.crossoverelite,q=read('season7/ballast/crossoverelite.json')
  const games=check(c,q)
  assert.equal(q.usage.jobs,18816)
  assert.equal(Object.values(c.bench).filter(w=>w.build.tank===42).length,4)
  for(const k of [4,5,6]){
    const a='Trim'+k,b='Speed'+k,{trim,...rest}=c.players[a]
    assert.deepEqual(rest,c.players[b])
    assert.equal(trim.gate,undefined)
    const {after,base,delta}=table(games[a],games[b],c.seed,false)
    assert.ok(after.l>base.l&&after.d<base.d)
    assert.ok(k===4?delta.lo>0:k===5?delta.lo<0&&delta.hi>0:delta.hi<0)
  }
})

test('Rapid corrections have different tradeoffs at the two speeds on mutated opponents',()=>{
  const c=rapid.intense,q=read('season7/sundial/intense.json')
  const {Rapid5,Five,Rapid7,Variable}=check(c,q)
  assert.equal(q.usage.jobs,26880)
  assert.equal(new Set(Five.map(r=>r.tank)).size,16)
  const slow=table(Rapid5,Five,c.seed,false),fast=table(Rapid7,Variable,c.seed,false)
  assert.deepEqual(slow.grid,[[237,0,39],[18,95,121],[45,3,6162]])
  assert.ok(slow.delta.lo>0&&fast.delta.lo<0&&fast.delta.hi>0)
  for(const r of [slow,fast])assert.ok(r.after.l>r.base.l&&r.after.d<r.base.d)
})
