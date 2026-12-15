import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {panels as luff} from '../season7/luff/large.js'
import {panels as sundial} from '../season7/sundial/recipe.js'
import {panels as faster} from '../season7/sundial/speed.js'
import {check,match} from '../season7/polar/bench.js'
import {table} from '../season7/polar/paired.js'
import {digest} from '../season7/matched.js'

const result=(x)=>[x.w,x.l,x.d]
test('The same late neural decision applies on disjoint sets of eight classes',()=>{
  const tanks=new Set()
  for(const [k,after,base] of [['familiar',[3867,127,38],[3759,133,140]],['changed',[3862,152,18],[3854,145,33]]]){
    const c=luff[k],q=read('season7/luff/'+k+'.json')
    const g=check(c,q),r=table(g.Raw,g.Variable,c.seed,false)
    assert.deepEqual(result(r.after),after)
    assert.deepEqual(result(r.base),base)
    const names=new Set(g.Raw.map(q=>q.tank))
    assert.equal(names.size,8)
    for(const t of names){assert.ok(!tanks.has(t));tanks.add(t)}
    assert.deepEqual(c.players.Raw.luff,luff.familiar.players.Raw.luff)
    assert.equal(r.delta.starts,2016)
    for(const seat of [0,1]){
      const i=g.Raw.findIndex((q,i)=>q.seat===seat&&q.result!==g.Variable[i].result)
      assert.ok(i>=0)
      assert.deepEqual(match(c,g.Raw[i],'Raw'),q.records.Raw[i])
    }
  }
})
test('Two complete class trials and a six-class speed test keep different denominators',()=>{
  for(const k of ['classic','other']){
    const c=sundial[k],g=check(c,read('season7/sundial/'+k+'.json'))
    assert.equal(new Set(g.Haven2.map(q=>q.tank)).size,48)
    assert.equal(g.Haven2.length,10752)
    const {delta}=table(g.Sundial,g.Haven2,c.seed,false)
    assert.ok(delta.lo<0&&delta.hi>0)
    assert.deepEqual(c.players.Haven2.build,c.players.Sundial.build)
  }
  const c=faster.fragile,g=check(c,read('season7/sundial/fragile.json'))
  assert.equal(new Set(g.Stout.map(q=>q.tank)).size,6)
  assert.equal(g.Stout.length,4032)
  const {delta,after,base}=table(g.Stout,g.Haven2,c.seed,false)
  assert.deepEqual(result(after),[3784,190,58])
  assert.deepEqual(result(base),[3676,309,47])
  assert.ok(delta.lo>.019)
  const hash=digest(c.players.Stout.ballast.pilot)
  for(const [id,speed] of [['Stout',5],['Six',6],['Swift',7]]){
    const {trim,...base}=c.players[id]
    assert.deepEqual(trim,c.players.Stout.trim)
    // Swift already has the original speed and needs no Ballast wrapper.
    assert.equal(digest(base.ballast?.pilot??base),hash)
    assert.equal(c.players[id].build.stats[4],speed)
  }
})
