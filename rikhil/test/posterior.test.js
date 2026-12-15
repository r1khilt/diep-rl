import test from 'node:test'
import assert from 'node:assert/strict'
import {posterior} from '../season7/posterior/index.js'

const frame=t=>({t,x:0,y:t,rx:50,ry:0,ux:0,uy:0})
const geo={x:50,y:0,h:2,line:0,scale:2}
const probs=[8,9,10].map(index=>Float64Array.from({length:17},(_,i)=>i===index?.84:.01))
test('updates at maturity using absolute transverse displacement including camera motion',()=>{
  const pool=posterior()
  pool.observe(frame(0))
  pool.push(frame(0),geo,probs)
  pool.observe(frame(1))
  assert.equal(pool.sample().updates,0)
  pool.observe(frame(2))
  assert.equal(pool.sample().updates,1)
  assert.ok(pool.sample().weights[1]>.5)
  assert.ok(Math.abs(pool.mix(probs).reduce((a,b)=>a+b)-1)<1e-10)
})
test('occlusion and skipped frames cancel pending labels',()=>{
  for(const missing of [undefined,frame(2)]){
    const pool=posterior()
    pool.observe(frame(0))
    pool.push(frame(0),geo,probs)
    pool.observe(missing)
    pool.observe(frame(2))
    assert.equal(pool.sample().updates,0)
  }
})
test('fixed prior never adapts even with repeated evidence',()=>{
  const pool=posterior(0)
  for(let t=0;t<20;t++){
    pool.observe(frame(t))
    pool.push(frame(t),geo,probs)
  }
  assert.equal(pool.sample().updates,18)
  assert.deepEqual(pool.sample().weights,[1/3,1/3,1/3])
})

import {readFileSync} from 'node:fs'
import {paired} from '../season7/posterior/report.js'
test('archived games, ticks and paired comparison reconcile',()=>{
  const {games,ticks,players}=JSON.parse(readFileSync(new URL('../season7/posterior/evidence.json',import.meta.url)))
  const groups=Object.values(players)
  assert.equal(groups.length,5)
  for(const {records,counts,ticks} of groups){
    assert.equal(records.length,96)
    assert.ok(records.every(([v,t])=>[-1,0,1].includes(v)&&t>0&&t<=1500))
    assert.deepEqual(counts,[1,0,-1].map(value=>records.filter(([v])=>v===value).length))
    assert.equal(ticks,records.reduce((sum,[,t])=>sum+t,0))
  }
  assert.equal(games,480)
  assert.equal(ticks,groups.reduce((sum,g)=>sum+g.ticks,0))
  assert.equal(paired(players.adaptive.records,players.fixed.records).mean,4/96)
})

import {design} from '../season7/posterior/recipe.js'
import {schedule,unpack,audit} from '../season7/posterior/scale.js'
import {combine} from '../season7/posterior/combine.js'
import {digest} from '../season7/matched.js'

test('shards reserve 3840 fresh starts with distinct variants and balanced conditions',()=>{
  const seeds=new Set()
  for(let i=1;i<=6;i++){
    const q=design(i),starts=schedule(q)
    assert.equal(new Set(Object.values(q.bench).map(digest)).size,16)
    assert.equal(starts.length,640)
    for(const {seed} of starts){
      assert.ok(seed>1410000047&&seed<1420000000)
      seeds.add(seed)
    }
  }
  assert.equal(seeds.size,3840)
})
test('reject malformed, partial and mismatched studies and unpack paired results',()=>{
  const q=design(0)
  const row=[...Array(10).fill(41),...Array(7).fill(0)]
  const data={hash:digest(q),rows:schedule(q).map(()=>row),usage:{jobs:160,ticks:1600},complete:true}
  assert.equal(combine([[q,data]],true).all.Adaptive.d,32)
  assert.throws(()=>unpack([43,...row.slice(1)],240))
  assert.throws(()=>audit(q,{...data,hash:'wrong'}))
  assert.throws(()=>audit(q,{...data,usage:{jobs:160,ticks:1601}}))
  data.complete=false
  data.rows[0]=null
  data.usage={jobs:150,ticks:1500}
  audit(q,data)
  assert.throws(()=>combine([[q,data]],true))
})
