import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {digest} from '../season7/matched.js'
import {plan,check,match} from '../season7/polar/bench.js'
import {schedule} from '../season7/gust/shard.js'
import {collect,behavior} from '../season7/gust/game.js'
import {validate,training,fresh,config} from '../season7/quasar/data.js'
import {audit,path} from '../season7/quasar/archive.js'
import {panels} from '../season7/quasar/recipe.js'
import {actions,equip} from '../season7/quasar/index.js'
import {playable} from '../season7/quasar/playable.js'

test('Quasar training, transfer, alternate conditions and both seats stay disjoint',()=>{
  const counts=validate()
  assert.deepEqual(counts,{quasarsmoke:32,quasarsmall:240,quasar:17280,quasarplus:80640,quasarfast:54000})
  const seen=new Set(Object.values(training).map(digest))
  assert.equal(seen.size,12)
  assert.equal(Object.keys(fresh).length,12)
  for(const p of Object.values(fresh))assert.ok(!seen.has(digest(p)))
  const ids=new Set()
  for(const c of Object.values(panels))for(const r of plan(c)){
    assert.ok(!ids.has(r.seed*2+r.seat)&&r.seed>=1792770000&&r.seed<1792799500)
    ids.add(r.seed*2+r.seat)
  }
  for(const change of [{stride:96},{seed:1792770000},{exploreAnchor:false}])
    assert.throws(()=>schedule({...config('quasar'),...change}))
})

test('Every architecture uses one collection and replays the Python decisions in JS',()=>{
  const data=read(path('quasarsmall'))
  const {counts,checks,worst}=audit('quasarsmall',data)
  assert.deepEqual(counts,{jobs:240,ticks:310434,decisions:1619,active:40,informative:16})
  assert.equal(checks,900)
  assert.ok(worst<1e-5)
  data.fits.Deep[1].manifest='different'
  assert.throws(()=>audit('quasarsmall',data))
  const {Strand,Double}=panels.pilot.players
  for(const rule of [{constant:-1},{constant:11},{minimum:8},{warm:29},{stride:31},{stop:19},{other:1}])
    assert.throws(()=>createAgent(equip(Strand,rule),3000))
  assert.throws(()=>createAgent(equip(Double,{constant:0}),3000))
  const probe=createAgent(Double,3000)
  for(const tick of [3,4,7,10,14,29]){
    const f={tick,healthFraction:1,alive:true,gridX:0,gridY:0,entities:[]}
    const expected=probe(f)
    assert.deepEqual(probe(f),expected)
  }
  assert.equal(probe.sample().visits,0)
})

test('Exploration shares the start, uses unique first actions and preserves the pilot branch',()=>{
  const c=config('quasarsmall'),r=schedule(c)[0]
  const codes=actions.map((_,i)=>behavior(r,i+1,true)(0))
  assert.equal(new Set(codes).size,actions.length)
  const group=collect(c,r)
  assert.equal(group.length,c.group)
  for(const [i,g] of group.entries()){
    const [t,choice,phi,features]=g.rows[0]
    assert.equal(choice,i?codes[i-1]:0)
    assert.deepEqual([t,phi,features],[group[0].rows[0][0],group[0].rows[0][2],group[0].rows[0][3]])
    if(!i)assert.equal(g.changes,0)
    for(let j=1;j<g.rows.length;j++)assert.ok(g.rows[j][0]>=g.rows[j-1][0]+c.stride)
  }
})

test('An exported controller reproduces changed outcomes and the opposite seat',()=>{
  for(const id of ['Flat','Deep','Double','Monte','Actor','Advantage'])
    assert.deepEqual(playable('Quasar'+(id==='Monte'?'':id),read),panels.pilot.players[id])
  assert.deepEqual(playable('QuasarPress',read),panels.tactics.players.Press)
  assert.throws(()=>playable('Undefined',read))
  assert.throws(()=>playable('Quasar',k=>k.includes('fit.json')?{fits:{Monte:[]}}:read(k)))
  for(const [k,id] of [['tactics','Press'],['pilot','Monte']]){
    const c=panels[k],data=read('season7/quasar/'+k+'.json')
    const rows=check(c,data),i=rows[id].findIndex((q,j)=>q.result!==rows.Strand[j].result)
    assert.ok(i>=0)
    for(const j of [i&~1,i|1])assert.deepEqual(match(c,rows[id][j],id),data.records[id][j])
  }
})
