import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {observer,createTrellis} from '../season7/trellis/index.js'
import {trellis,Hybrid,prior} from '../season7/trellis/recipe.js'
import {compare,studies} from '../season7/trellis/check.js'
import {plan,match} from '../season7/polar/bench.js'
import {createAgent} from '../season4/agents.js'

const body={sides:1,color:15,radius:34,x:380,y:51}
const trap={...body,sides:3,radius:12,x:339}
const frame=(tick,objects=[trap])=>({alive:true,tick,gridX:0,gridY:0,entities:[body,...objects]})
const hint=(dt=2)=>({dt,c:{half:dt===2}})
const get=k=>read('season7/trellis/'+k+'.json')
test('Trellis needs visible nearby triangles and a repeated skipped observation',()=>{
  const watch=observer()
  assert.equal(watch(frame(0),hint(0)),undefined)
  assert.equal(watch(frame(1),hint(1)),undefined)
  assert.equal(watch(frame(3),hint()),undefined)
  assert.equal(watch(frame(5),hint()).signal,'plain')
  for(const alternate of [{self:true},{x:590},{color:2},{radius:9},{sides:1}]){
    const read=observer()
    for(let i=0;i<12;i++)assert.equal(read(frame(i*2,[{...trap,...alternate}]),hint()),undefined)
  }
  const fire=[{...trap,radius:15},{...body,radius:7,x:315}]
  const other=observer()
  other(frame(0,fire),hint())
  assert.equal(other(frame(2,fire),hint()).signal,'gunner')
  const wide=observer()
  const tri=[0,1,2].map(i=>({...trap,x:body.x+41*Math.cos(i*2*Math.PI/3),y:body.y+41*Math.sin(i*2*Math.PI/3)}))
  assert.equal(wide(frame(0,tri),hint()),undefined)
  for(let i=0;i<20;i++)assert.equal(wide(frame(1+i*2),hint()),undefined)
})
test('Retain the original controller for Gunner evidence and ignore duplicate frames',()=>{
  let calls=0
  const a={dx:1,dy:0,fire:true,aimX:.2,aimY:.4},base=()=>{calls++;return a}
  const play=createTrellis(trellis,3000,base)
  const fire=[{...trap,radius:15},{...body,radius:7,x:315}]
  for(let i=0;i<20;i++){
    const f=frame(i*2,fire)
    assert.equal(play(f),a)
    assert.equal(play(f),a)
  }
  assert.equal(calls,20)
  assert.equal(play.sample().changes,0)
  assert.match(play.sample().choice.key,/^gunner-/)
  assert.equal(play.sample().choice.code,'Keep')
  assert.equal(typeof createAgent(Hybrid,3000),'function')
  assert.deepEqual({...prior,trellis},Hybrid)
})
test('Trellis records reproduce the screen, control regressions and confirmation separately',()=>{
  const starts=new Set()
  for(const [key,c] of Object.entries(studies)){
    const packet=get(key),jobs=plan(c)
    for(const q of jobs)if(!q.seat){
      assert.ok(!starts.has(q.seed))
      starts.add(q.seed)
    }
    const result=compare(key,packet)
    if(key==='verify'){
      assert.equal(result.Fast.all.observed.w,1829)
      assert.equal(result.Selective.all.observed.w,1835)
      assert.equal(result.Selective.changed.starts,768)
    }
    if(key==='controls')assert.equal(result.Selective.off,9)
    if(key==='confirm'){
      assert.equal(result.Hybrid.all.starts,3360)
      const i=packet.records.Keep.findIndex((r,i)=>r[0]!==packet.records.Hybrid[i][0])
      assert.ok(i>=0)
      for(const j of [i,i^1])for(const id of ['Keep','Hybrid'])
        assert.deepEqual(match(c,jobs[j],id),packet.records[id][j])
      const bad=structuredClone(packet)
      bad.records.Hybrid.pop()
      assert.throws(()=>compare(key,bad))
    }
  }
})
