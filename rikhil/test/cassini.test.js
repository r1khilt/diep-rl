import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {accel} from '../season7/builds.js'
import {plan,match,check} from '../season7/polar/bench.js'
import {streams} from '../season7/polar/cost.js'
import {focus} from '../season7/zenith/recipe.js'
import {advance,transit} from '../season7/cassini/flight.js'
import {hazards} from '../season7/cassini/planner.js'
import {assess,audit} from '../season7/cassini/measure.js'
import {crew,panels} from '../season7/cassini/recipe.js'

const a={fire:true,dx:1,dy:1,aimX:.2,aimY:.1}
const frame=(t,other={})=>({t,x:0,y:0,ux:0,uy:0,half:true,...other})

test('Cassini projects only the already transmitted keys and respects map bounds',()=>{
  const cmds=[{t:0,dx:1,dy:0},{t:3,dx:-1,dy:0}]
  assert.deepEqual(advance(frame(2),500,cmds,5,3),{x:0,y:0,u:0,v:0})
  assert.deepEqual(advance(frame(2),500,cmds,5,4),{x:accel(0),y:0,u:accel(0),v:0})
  assert.deepEqual(advance(frame(5),500,cmds,5,3),advance(frame(5),500,cmds.slice(0,1),5,3))
  const start=frame(4,{x:499,y:-499,ux:4,uy:-4})
  const q=advance(start,500,[],1,8)
  assert.equal(q.x,500)
  assert.equal(q.y,-500)
  assert.ok(q.u>0&&q.u===-q.v)
})

test('Only a later observation at the exact forecast deadline updates the online correction',()=>{
  assert.throws(()=>transit(Infinity))
  const path=transit(3000),s=frame(0,{ux:3}),first=path.observe(s,7)
  assert.equal(first.horizon,8)
  assert.equal(first.forecast.x,first.measured.x)
  assert.throws(()=>path.observe(s,7))
  assert.throws(()=>path.remember(frame(1),a))
  assert.equal(path.remember(s,a),a)
  assert.throws(()=>path.remember(s,a))
  assert.equal(path.observe(frame(2,{ux:3}),7).updates,0)
  path.remember(frame(2),a)
  // The label for tick eight is skipped. Tick ten matches the second prediction.
  assert.equal(path.observe(frame(10,{x:80,ux:3}),7).updates,1)
  path.remember(frame(10),a)
  assert.throws(()=>path.observe(frame(12),0))
  assert.throws(()=>path.observe(frame(12),17))
  for(let t=12;t<1500;t+=2){
    const state=frame(t,{x:170*Math.sin(.04*t),ux:3,uy:2})
    const q=path.observe(state,7)
    assert.ok(Number.isFinite(q.forecast.y))
    assert.ok(Math.abs(q.adjusted.x-q.raw.x)<=8.000001)
    assert.ok(Math.abs(q.forecast.y-q.measured.y)<=8.000001)
    assert.ok(path.usage().pending<=4&&path.usage().history<=12)
    path.remember(state,a)
  }
  assert.ok(path.usage().updates>700)
})

test('Cover counts only after the forecast crossing and cannot erase an earlier collision',()=>{
  const at={x:0,y:0,u:0,v:0},state={delay:8,here:at}
  const shot={r:14,x:Array(31).fill(0),y:Array(31).fill(0),events:[{j:9,amount:1}]}
  const rows=hazards(state,[shot],at,{space:4})
  assert.deepEqual(rows[0].map(x=>x.t),[1])
  assert.equal(hazards(state,[{...shot,events:[{j:5,amount:1}]}],at,{space:4}).length,0)
  const clear=hazards(state,[{...shot,x:Array(31).fill(450)}],at,{space:4})
  assert.deepEqual(clear,[])
})

test('Each Cassini start has both seats, its own seed and a validated speed-two pilot',()=>{
  const used=new Set()
  for(const p of Object.values(panels)){
    const tasks=plan(p)
    for(let j=0;j<tasks.length;j+=2){
      const t=tasks[j]
      assert.deepEqual(tasks[j+1],{...t,seat:1})
      assert.equal(t.seat,0)
      assert.ok(t.seed>=2008502000&&t.seed<2008590000&&!used.has(t.seed))
      used.add(t.seed)
    }
  }
  for(const w of Object.values(crew))assert.equal(typeof createAgent(w,3000),'function')
  const q=crew.Cassini
  for(const x of [{...q,pilot:q},{...q,pilot:null},{...q,cassini:'__proto__'},
    {...q,build:focus.HeliosFive.build}])assert.throws(()=>createAgent(x,3000))
})

test('Full-rate and unrelated streams leave the pilot intact and duplicate frames have no effect',()=>{
  const tape=streams(['Strand','Triplet','GunnerTrapper','Factory'],2008593000,focus,focus.HeliosPress,['arena','lag8','burst'])
  let changed=0
  for(const {frames,enemy,side,mode} of tape){
    const p=createAgent(crew.GapsOuter,side),base=createAgent(crew.GapsOuter.pilot,side)
    const same=enemy!=='Strand'||mode==='arena'
    for(const f of frames){
      const r=p(f),s=p.sample(),plain=base(f)
      assert.deepEqual(p(f),r)
      assert.deepEqual(p.sample(),s)
      if(same)assert.deepEqual(r,plain)
      else{
        assert.deepEqual({...r,dx:plain.dx,dy:plain.dy},plain)
        assert.ok([r.dx,r.dy].every(k=>[-1,0,1].includes(k)))
      }
    }
    if(same)assert.equal(p.sample().visits,0)
    changed+=p.sample().changes
  }
  assert.ok(changed>0)
})

test('Forecast receipts reconstruct from camera frames and reject corrupt metadata or errors',()=>{
  const rows=read('season7/cassini/mirrors.json'),original=audit('mirrors',rows)
  assert.equal(original.all.n,12859)
  assert.ok(original.lag10.cassini<original.lag10.aster)
  assert.ok(original.lag3.cassini>original.lag3.aster)
  assert.equal(audit('varied').all.n,13053)
  const {seed,enemy,mode}=rows.rows[0]
  const [tape]=streams([enemy],seed,panels.league.bench,focus.HeliosPress,[mode])
  assert.deepEqual(assess(tape),rows.rows[0])
  for(const mutate of [r=>r.n=r.frames+1,r=>r.seed++,r=>r.sums.replay=-1,r=>r.sums.aster=NaN]){
    const packet=structuredClone(rows)
    mutate(packet.rows[0])
    assert.throws(()=>audit('mirrors',packet))
  }
})

test('Replaying changed decisions in both seats matches the published outcomes',()=>{
  for(const key of ['first','repeat','paired','uneven','control','confirm','league','replication','queue','both']){
    const p=panels[key],data=read('season7/cassini/'+key+'.json'),games=check(p,data)
    const candidate=['uneven','confirm'].includes(key)?'GapsOuter':'Cassini'
    const rows=games[candidate],base=games.HeliosPress??games.Plain
    const i=rows.findIndex((q,j)=>q.result!==base[j].result)
    if(key==='control')assert.deepEqual(data.records.Cassini,data.records.Plain)
    if(['first','repeat','uneven'].includes(key))assert.ok(i>=0)
    const start=Math.max(0,i)&~1
    for(const j of [start,start+1])assert.deepEqual(match(p,rows[j],candidate),data.records[candidate][j])
  }
  const cost=read('season7/cassini/cost.json')
  assert.equal(cost.streams.reduce((a,r)=>a+r.n,0),cost.frames)
  for(const row of Object.values(cost.results))assert.ok(row.medianCPU>0&&row.p95>0&&row.p99>=row.p95)
})
