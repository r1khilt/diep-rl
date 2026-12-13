import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createDuel,duelStats} from '../sim/episode.js'
import {createAgent} from '../season4/agents.js'
import {duel,options} from '../season6/duel.js'
import {read,count,fixed} from '../season6/common.js'
import {paired} from '../season4/panel.js'

const tempo=read('models/tempo.json')
const data=read('dashboard/s6-eval.json')
test('Series 06 spawns equal completed Penta Shot builds, including off-center starts',()=>{
  for(const layout of ['center','arena']){
    const sim=createDuel({side:3000,seed:8400301},layout)
    for(const f of sim.observe()){
      assert.equal(f.level,45)
      assert.equal(f.tank,14)
      assert.equal(f.healthFraction,1)
      assert.deepEqual(f.stats,duelStats)
    }
    const [a,b]=sim.audit()
    if(layout==='arena')assert.ok(Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-1100)<1)
    else assert.ok(Math.hypot(a.x+b.x,a.y+b.y)<1)
  }
  assert.throws(()=>createDuel({},'bad'))
  assert.throws(()=>options(1,'bad'))
})
test('Tempo uses delivered views, holds repeated inputs and supports arbitrary first ticks',()=>{
  const sim=createDuel({seed:8399,side:3000})
  const a=createAgent(tempo,3000),b=createAgent(tempo,3000)
  assert.deepEqual(a(null),{})
  let frames=sim.observe()
  for(let i=0;i<110;i++){
    const f=frames[0], copy=structuredClone(f)
    const next=a(f)
    assert.deepEqual(next,b({...copy,tick:f.tick+802}))
    assert.deepEqual(f,copy)
    assert.deepEqual(a(f),next)
    assert.ok(Math.max(Math.abs(next.aimX),Math.abs(next.aimY))<=1)
    frames=sim.step([next,{fire:true,aimX:-1}])
    if(!frames.every(f=>f.alive))break
  }
  assert.deepEqual(a({alive:false}),{})
})
test('published Tempo reproduces a knockout, a draw and delayed result from both seats',()=>{
  assert.deepEqual(tempo,read('dashboard/tempo.json'))
  const models={...fixed,Tempo:tempo}
  for(const [opponent,condition,seat] of [['Vanguard','standard',0],['Tempo','standard',1],['Captain2','lag',1],['Captain2','arena',0]]){
    const r=data.records.find(x=>x.opponent===opponent&&x.player==='Tempo'&&x.condition===condition&&x.seat===seat)
    const {panel,player,opponent:name,...expected}=r
    const got=duel({...r,policies:[tempo,models[name]]})
    assert.deepEqual(got,expected)
  }
})
test('Series 06 uses disjoint seed sets for fitting, selection and verification',()=>{
  const seen=new Set()
  const groups=[
    read('dashboard/s6-selection.json').panel,read('dashboard/s6-freeze.json').games,
    ...['league','stress','confirm'].map(k=>data.records.filter(r=>r.panel===k)),
    ...['screen','records'].map(k=>read('dashboard/s6-challenge.json')[k]),
    ...['screen','games'].map(k=>read('dashboard/s6-phase.json')[k])]
  for(const records of groups){
    const seeds=new Set(records.map(g=>g.seed))
    for(const n of seeds){
      assert.ok(!seen.has(n))
      assert.ok(![780,811,880].includes(Math.floor(n/10000)))
      seen.add(n)
    }
    for(let i=0;i<records.length;i+=2){
      const a=records[i],b=records[i+1]
      assert.equal(a.seat,0)
      assert.deepEqual({...a,seat:1,first:b.first,hp:b.hp,hurt:b.hurt,ticks:b.ticks,timeout:b.timeout,result:b.result},b)
    }
  }
  assert.equal(data.records.length,1120)
  const league=name=>data.records.filter(g=>g.panel==='league'&&g.player===name)
  assert.deepEqual(paired(league('Tempo'),league('Vanguard')),data.analysis.net)
  assert.equal(count(league('Tempo')).w,192)
  assert.equal(count(league('Vanguard')).d,187)
  assert.equal(data.promote,true)
})
test('mirror survival curve counts one game per seed, and trace endpoints match the evaluation',()=>{
  const {rows,curve}=read('dashboard/s6-long.json')
  assert.equal(new Set(rows.map(r=>r.seed)).size,rows.length)
  for(const {seconds,kos} of curve)assert.equal(kos,rows.filter(g=>g.result && g.ticks<=25*seconds).length)
  for(const c of read('dashboard/s6-replays.json')){
    const game=data.records.find(g=>g.seed===c.seed&&g.player===c.player&&g.opponent===c.opponent&&g.seat===c.seat)
    assert.equal(c.trace.at(-1)[0],game.ticks)
    assert.deepEqual(c.hp,game.hp)
    assert.equal(c.trace[0][0],0)
  }
})
