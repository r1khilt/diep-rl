import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {duelWorker} from '../sim/episode.js'
import {options} from '../season6/duel.js'
import {createAgent} from '../season4/agents.js'
import {plan,match} from '../season7/polar/bench.js'
import {allocate} from '../season7/overtime/build.js'
import {audit,panels,lineup,durability} from '../season7/overtime/recipe.js'
import {playable} from '../season7/overtime/playable.js'

const load=k=>read('season7/overtime/'+k+'.json')
const {Press,Full}=panels.first.players
const {Linear}=panels.first.bench
const record=rows=>[1,0,-1].map(v=>rows.filter(g=>g.result===v).length)

test('Overtime keeps both seats of each layout together and disjoint starts across panels',()=>{
  const seen=new Set()
  for(const spec of Object.values(panels)){
    const tasks=plan(spec)
    for(let i=0;i<tasks.length;i+=2){
      const q=tasks[i]
      assert.ok(!q.seat&&!seen.has(q.seed)&&q.seed>=2029600000&&q.seed<2029690000)
      assert.deepEqual(tasks[i+1],{...q,seat:1})
      seen.add(q.seed)
    }
  }
  for(const p of Object.values(lineup))assert.equal(typeof createAgent(p,3000),'function')
  assert.throws(()=>playable('NoSuchController',read))
})

test('The original cutoff and its explicit reconstruction agree on the complete camera stream',()=>{
  const g=audit(panels.first,load('first'))
  const i=g.Press.findIndex((r,j)=>r.result!==g.Full[j].result)
  const {seed,seat,condition}=g.Press[i]
  assert.equal(condition,'clean')
  const opts=options(seed,'danny'),order=a=>seat?a.toReversed():a
  const sim=duelWorker()(opts,'spread',order([Press.build,Linear.build]))
  const [a,b,c,foe]=[Press,lineup.Control,Full,Linear].map(p=>createAgent(p,opts.side))
  let frames=order(sim.observe()),first
  for(let t=0;t<g.Press[i].ticks;t++){
    const frame=frames[0],base=a(frame),variant=c(frame)
    assert.deepEqual(b(frame),base)
    assert.equal(c(frame),variant)
    if(t<1500)assert.deepEqual(base,variant)
    if(base.dx!==variant.dx||base.dy!==variant.dy)first??=t
    frames=order(sim.step(order([base,foe(frames[1])])))
  }
  assert.ok(first>=1500&&first<3000)
  assert.ok(c.sample().changes>b.sample().changes)
  const q=load('control')
  audit(panels.control,q)
  assert.deepEqual(q.records.Press,q.records.Full)
})

test('Long matches keep all early terminal results and replay the one changed layout',()=>{
  const q=load('first'),spec=panels.first,g=audit(spec,q)
  assert.deepEqual(record(g.Press),[12,7,141])
  assert.deepEqual(record(g.Full),[12,6,142])
  assert.deepEqual(record(g.Press.filter(r=>r.ticks>1500)),[2,7,75])
  const changed=q.records.Press.flatMap((r,j)=>r.some((x,k)=>x!==q.records.Full[j][k])?[j]:[])
  assert.equal(changed.length,1)
  for(const i of [changed[0]&~1,changed[0]|1])for(const id of ['Press','Full'])
    assert.deepEqual(match(spec,g[id][i],id),q.records[id][i])
  const early=g.Press.findIndex(v=>v.ticks<1500)
  q.records.Full[early][4]+=.25
  assert.throws(()=>audit(spec,q))
})

test('The health experiment may only reallocate body, maximum health and regeneration',()=>{
  for(const [id,gear] of Object.entries(durability)){
    assert.deepEqual(gear.build.stats.slice(0,5),Press.build.stats.slice(0,5))
    assert.equal(typeof createAgent(gear,3000),'function')
    if(['Two','Four','Six'].includes(id))assert.deepEqual(playable('Overtime'+id,read),gear)
  }
  const test=durability.Two
  assert.throws(()=>allocate(Press,7,7,7))
  assert.throws(()=>allocate(test,5,4,1))
  assert.throws(()=>createAgent({...test,build:Linear.build},3000))
  assert.throws(()=>createAgent({...test,build:{...test.build,tank:52}},3000))
  assert.throws(()=>createAgent({...test,bonus:true},3000))
})

test('The two regeneration screens reproduce from the archived builds without pooling starts',()=>{
  const forward=audit(panels.regen,load('regen'))
  const reverse=audit(panels.reverse,load('reverse'))
  assert.deepEqual(Object.values(forward).map(record),[[1,0,31],[2,4,26],[4,17,11],[4,20,8],[7,13,12]])
  assert.deepEqual(Object.values(reverse).map(record),[[31,0,1],[27,3,2],[28,1,3],[31,0,1],[30,1,1]])
  assert.equal(forward.Four.filter(r=>r.timeout).length,20)
  const j=forward.Four.findIndex(r=>r.result===1)
  for(const i of [j&~1,j|1])assert.deepEqual(match(panels.regen,forward.Four[i],'Four'),load('regen').records.Four[i])
})

test('The independent long-game comparison changes both early and late outcomes',()=>{
  const packet=load('confirm'),spec=panels.confirm,g=audit(spec,packet)
  assert.deepEqual(Object.values(g).map(record),[[1,7,112],[13,49,58],[21,50,49],[20,49,51]])
  assert.deepEqual(record(g.Four.filter((_,j)=>g.Press[j].ticks>1500)),[13,34,28])
  for(const late of [false,true]){
    const i=g.Press.findIndex((r,j)=>(r.ticks>1500)===late&&r.result<0&&g.Four[j].result>0)
    assert.ok(i>=0)
    for(const j of [i&~1,i|1])assert.deepEqual(match(spec,g.Four[j],'Four'),packet.records.Four[j])
  }
})
