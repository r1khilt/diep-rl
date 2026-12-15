import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {plan,check,match} from '../season7/polar/bench.js'
import {streams} from '../season7/polar/cost.js'
import {tasks} from '../season7/polar/away.js'
import {field} from '../season7/strand/study.js'
import {panels,lineup} from '../season7/parhelion/recipe.js'
import {cases,combine} from '../season7/parhelion/away.js'
import {timing,names,playable} from '../season7/parhelion/index.js'

const {Linear,Press}=panels.first.players
const {Both,Move,Aim}=lineup
const record=rows=>[1,0,-1].map(v=>rows.filter(g=>g.result===v).length)
test('Parhelion keeps separate starts for every simulator and comparison',()=>{
  const seen=new Set()
  function reserve(q){
    assert.ok(!seen.has(q.seed)&&q.seed>=2029300000&&q.seed<2029350000)
    seen.add(q.seed)
  }
  for(const spec of Object.values(panels)){
    const list=plan(spec)
    for(let i=0;i<list.length;i+=2){
      reserve(list[i])
      assert.equal(list[i].seat,0)
      assert.deepEqual(list[i+1],{...list[i],seat:1})
    }
  }
  for(const config of Object.values(cases))for(const q of tasks(config))
    if(q.condition==='native'&&q.seat===0)reserve(q)
  for(const s of read('season7/parhelion/cost.json').streams)reserve(s)
})

test('The two-slot release estimate leaves the original posterior intact',()=>{
  const mass=new Float64Array(17).fill(.05)
  const l={mass,half:true,c:{offset:5}}
  const p={timing:'clock',offset:0}
  assert.deepEqual([...timing(l,p)],[0,0,0,1,1,...Array(10).fill(0)])
  for(const h of [2,3,14,15,16])assert.equal(timing({...l,c:{offset:h}},p).reduce((a,b)=>a+b),2)
  assert.deepEqual(timing({...l,half:false},p),mass.slice(2))
  assert.deepEqual(timing(l,{...p,timing:'mass'}),mass.slice(2))
  assert.ok(mass.every(x=>x===.05))
})

test('One speed-seven build plays the entire game and rejects mismatched pilots',()=>{
  for(const id of names){
    const q=playable(id,read)
    assert.deepEqual(q.build,Linear.build)
    assert.deepEqual(q.pilot,Linear)
    assert.equal(typeof createAgent(q,3000),'function')
  }
  assert.throws(()=>playable('NoSuchStrategy',read))
  for(const patch of [{pilot:Press},{pilot:Both},{build:Press.build},{parhelion:'NoSuchStrategy'},
    {pilot:{...Linear,azimuth:'Azimuth'}}])assert.throws(()=>createAgent({...Both,...patch},3000))
  assert.throws(()=>createAgent(Both,NaN))
})

test('Only gaps plus visible Spread Shot evidence allow corrections, with no duplicate-frame updates',()=>{
  const data=streams(['Press','Factory'],2029350100,{Press,Factory:field.Factory},Linear,
    ['arena','sampled','near','burst'],1100)
  let changedAim=0,changedMove=0
  for(const {side,frames,mode,enemy} of data){
    const [pilot,mixed,aim,move]=[Linear,Both,Aim,Move].map(w=>createAgent(w,side))
    for(const f of frames){
      const a=pilot(f),b=mixed(f),m=move(f),t=aim(f)
      assert.equal(b,mixed(f))
      assert.deepEqual([m.aimX,m.aimY],[a.aimX,a.aimY])
      assert.deepEqual([t.dx,t.dy],[a.dx,a.dy])
      if(mode==='arena'||enemy==='Factory')assert.deepEqual(b,a)
    }
    const q=mixed.sample()
    if(mode==='arena')assert.equal(q.gapped,0)
    if(enemy==='Factory')assert.equal(q.recognized,0)
    assert.equal(move.sample().aimed,0)
    assert.equal(aim.sample().steered,0)
    changedAim+=q.aimed
    changedMove+=q.steered
  }
  assert.ok(changedAim>0&&changedMove>0)
})

test('The first two-factor comparison replays changed outcomes in both seats',()=>{
  const spec=panels.first,q=read('season7/parhelion/first.json'),games=check(spec,q)
  assert.deepEqual(Object.values(games).map(record),[[72,18,6],[25,21,50],[47,22,27],[41,18,37],[61,13,22]])
  for(const key of ['Aim','Move','Both']){
    const i=games[key].findIndex((v,j)=>v.result!==games.Linear[j].result)
    assert.ok(i>=0)
    for(const j of [i&~1,i|1])assert.deepEqual(match(spec,games[key][j],key),q.records[key][j])
  }
})

test('Sibling transfer reuses both seats of each layout and counts each camera separately',()=>{
  const ids=['Linear','Both','Press','Move','Aim']
  for(const mode of ['native','settled']){
    const {games}=combine('test',mode,ids)
    assert.deepEqual(ids.map(k=>record(games[k])),[[6,14,12],[14,10,8],[21,11,0],[10,13,9],[9,13,10]])
    const extended=combine('extended',mode,ids).games
    assert.deepEqual(ids.map(k=>record(extended[k])),[[43,15,102],[109,8,43],[124,24,12],[79,27,54],[75,35,50]])
  }
})

test('Home timing and movement sweeps use independent layouts and fixed pilots',()=>{
  const aim=check(panels.aim,read('season7/parhelion/aim.json'))
  const move=check(panels.move,read('season7/parhelion/move.json'))
  assert.deepEqual(record(aim.Both),[36,13,15])
  assert.deepEqual(record(aim.Minus),[45,4,15])
  assert.deepEqual(record(aim.Plus),[2,0,62])
  assert.deepEqual(record(move.Both),[40,12,12])
  assert.deepEqual(record(move.Fast),[45,3,16])
})
