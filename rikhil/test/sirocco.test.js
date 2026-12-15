import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {plan,match,check} from '../season7/polar/bench.js'
import {table} from '../season7/polar/paired.js'
import {choose,observe} from '../season7/compassaim/index.js'
import {createGust} from '../season7/gust/index.js'
import {arms,panels,Haven,HavenTiming,Haven2} from '../season7/sirocco/recipe.js'
import {effects,factorial,summary} from '../season7/sirocco/analyze.js'
import {summary as transfer} from '../season7/sirocco/away.js'
import {verify} from '../season7/sirocco/sample.js'
import {combined,report} from '../season7/sirocco/release.js'

const packet=k=>read('season7/sirocco/'+k+'.json')
const base={fire:true,dx:1,dy:0,aimX:.65,aimY:0}
const body={color:15,radius:34,sides:1,x:450,y:0}
function frame(t,g){
  const entities=[body]
  if(g===0)entities.push({...body,x:385,radius:14})
  if(g)for(const sign of [-1,1])entities.push({...body,radius:10,
    x:450-55*Math.cos(g*Math.PI/12),y:sign*55*Math.sin(g*Math.PI/12)})
  return {tick:t,alive:true,gridX:0,gridY:0,healthFraction:1,entities}
}
test('The eight arms differ only by the three declared components',()=>{
  const {Windrose,Align,Compass,Rudder}=arms
  for(const [i,q] of Object.values(arms).entries()){
    const expected={...Windrose}
    if(i&1)expected.compassAim=Compass.compassAim
    if(i&2)expected.gust=Align.gust
    if(i&4)expected.rudder=Rudder.rudder
    assert.equal(digest(q),digest(expected))
  }
  assert.deepEqual(Haven,{...arms.Sirocco,gust:{...Align.gust,keepMirror:true}})
  assert.deepEqual(HavenTiming,{...Haven,compassAim:{...Compass.compassAim,keepHalf:true}})
  assert.deepEqual(Haven2,{...HavenTiming,rudder:{...Rudder.rudder,sampled:{keep:true}}})
})

test('Factor effects use arithmetic score contrasts on the complete cube',()=>{
  const points=Array.from({length:8},(_,i)=>{
    const [a,b,c]=[1,2,4].map(k=>+(!!(k&i)))
    return 4+2*a-3*b+5*c+7*a*b-11*a*b*c
  })
  assert.deepEqual(effects(points),{Compass:2+7/2-11/4,Align:-3+7/2-11/4,
    'Compass × Align':7-11/2,Rudder:5-11/4,'Compass × Rudder':-11/2,
    'Align × Rudder':-11/2,'Compass × Align × Rudder':-11})
  assert.throws(()=>effects(points.slice(0,7)))
  assert.throws(()=>factorial(panels.quick,packet('quick'),g=>g.seat===0,80))
  const study=summary('quick',packet('quick'))
  assert.equal(study.contrast['Compass × Align'].starts,128)
  assert.ok(study.contrast['Compass × Align'].hi<0)
  assert.ok(study.all.Sirocco.whole.delta.lo>0)
})

test('Compass distinguishes repeated half rate from jitter using only the observed prefix',()=>{
  const model={keepHalf:true,weights:[[1]],margin:0}
  const act=ticks=>{
    const step=observe(3000)
    return ticks.map(t=>choose(model,step(frame(t),[base,base,base])))
  }
  assert.deepEqual(act([11,13,15,17,18,20]),[0,0,0,0,1,1])
  assert.deepEqual(act([1,2,3,4]),[0,1,1,1])
  assert.deepEqual(act([90,92,95]),[0,0,1])
})

test('A recognized fan defers for the entire game, including periods of lost sight',()=>{
  const make=guard=>createGust({constant:1,keepMirror:guard},3000,()=>base)
  const guarded=make(true),plain=make(false)
  for(let i=0;i<55;i++){
    const f=frame(i*2+i%2,i<3?i:undefined)
    const a=guarded(f)
    assert.equal(a,guarded(f))
    assert.equal(a,base)
    plain(f)
  }
  assert.deepEqual(guarded.sample(),{visits:0,changes:0})
  assert.ok(plain.sample().visits>0)
})

test('Mirror check separates the trigger design set from seven fresh policies',()=>{
  const first=panels.shelter,hold=panels.hold
  const prior=new Set(Object.values(first.bench).map(digest))
  assert.equal(Object.keys(hold.bench).length,7)
  for(const actor of Object.values(hold.bench)){
    assert.equal(actor.build.tank,42)
    assert.ok(!prior.has(digest(actor)))
  }
  const g=check(hold,packet('hold'))
  const pair=table(g.Haven,g.Sirocco,hold.seed)
  assert.ok(pair.delta.lo>0)
  const control=table(g.Haven,g.Windrose,hold.seed)
  assert.ok(control.delta.lo<=0&&control.delta.hi>=0)
})

test('Archived Sirocco records replay both seats through the standard agent registry',()=>{
  const all=new Set()
  for(const c of Object.values(panels))for(const q of plan(c))if(q.seat===0){
    assert.ok(!all.has(q.seed))
    all.add(q.seed)
  }
  for(const k of ['smoke','quick','shelter','hold']){
    const c=panels[k],p=packet(k),jobs=plan(c)
    check(c,p)
    for(const id of ['Windrose',k==='smoke'?'Rudder':k==='quick'?'Sirocco':'Haven'])
      for(const q of [0,1])assert.deepEqual(match(c,jobs[q],id),p.records[id][q])
  }
})

test('Independent sibling engine detects the regression and both guarded protocols agree exactly',()=>{
  assert.ok(transfer(packet('away')).native.classes.delta.hi<0)
  const q=packet('sample')
  assert.equal(q.usage.jobs,960)
  assert.equal(verify(q).native.classes.delta.mean,0)
  const row=q.records.Haven2[0]
  row[0]=-row[0]||1
  assert.throws(()=>verify(q))
  assert.throws(()=>verify({...packet('sample'),hash:'modified'}))
})

test('Guarded timing compares seven passes on the same delivered frames',()=>{
  const q=packet('cost')
  assert.equal(q.frames,q.streams.reduce((s,r)=>s+r.n,0))
  assert.equal(q.rounds,7)
  for(const id of ['Windrose','Compass','Align','Rudder','Navigation','Sirocco','Haven','Haven2']){
    const r=q.results[id]
    assert.equal(r.medianCPU,r.cpu.toSorted((a,b)=>a-b)[3])
    assert.ok(r.p99>=r.p95&&r.p95>=r.medianWall&&r.medianWall>0)
  }
})

test('The released actor replays a changed start from each panel in both seats',()=>{
  const saved=read('models/haven2.json')
  assert.deepEqual(saved,Haven2)
  for(const key of ['alternate','steady']){
    const c=panels[key],q=packet(key),games=plan(c)
    const i=q.records.Haven2.findIndex(([v],j)=>v!==q.records.Windrose[j][0])
    assert.ok(i>=0)
    const load={...c,players:{...c.players,Haven2:saved}}
    const first=i-i%2
    for(const j of [first,first+1])for(const id of ['Haven2','Windrose'])
      assert.deepEqual(match(load,games[j],id),q.records[id][j])
  }
})

test('Each setting and each seat count once in the alternate roster comparison',()=>{
  const {spec,games}=combined()
  assert.deepEqual(spec.blocks,[1791300000,1791400000])
  assert.equal(games.Haven2.length,6720)
  const {whole,conditions}=report()
  assert.deepEqual(whole.grid,[[328,7,291],[2,106,34],[50,10,5892]])
  assert.equal(whole.starts,3360)
  assert.ok(whole.delta.lo>.033&&whole.delta.hi<.043)
  for(const key of ['half','near','far','sampled']){
    assert.equal(conditions[key].starts,240)
    assert.equal(conditions[key].tickChanges,0)
    assert.equal(conditions[key].changed,0)
  }
  assert.throws(()=>combined(()=>packet('alternate')))
  assert.throws(()=>combined(k=>{
    const q=packet(k)
    if(k==='steady'){
      const i=plan(panels.steady).findIndex(g=>g.condition==='half')
      q.records.Haven2[i][3]+=0.001
    }
    return q
  }))
})
