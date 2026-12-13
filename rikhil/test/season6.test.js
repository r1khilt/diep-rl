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

test('Overtime freezes before fresh starts, counts mirrors once and reproduces results',()=>{
  for(const name of ['press','trap']){
    const log=read('dashboard/s6-'+name+'.json')
    const policy=read('models/'+name+'.json')
    assert.equal(log.stage,'Complete')
    assert.equal(log.history.length,48)
    assert.equal(log.usage.jobs,48*120+8*24+256)
    assert.equal(log.selection[log.best].w-log.selection[log.best].l,Math.max(...log.selection.map(v=>v.w-v.l)))
    const first=name==='trap'?11200000:10700000
    const panels=Object.values(log.results)
    assert.equal(panels.length,3)
    for(const [i,{rows,...summary}] of panels.entries()){
      assert.deepEqual(count(rows),summary)
      assert.equal(rows.length,i?64:128)
      for(const [j,r] of rows.entries()){
        assert.equal(r.seed,first+(i?j:j>>1))
        assert.equal(r.seat,i?0:j%2)
        assert.equal(r.limit,1500)
        assert.ok(r.ticks<=1500)
      }
      const sample=rows.find(g=>g.result>0)||rows[0]
      assert.deepEqual(duel({...sample,policies:[i===2?tempo:policy,i===1?policy:tempo]}),sample)
    }
  }
})

test('Rally compares the same 64 starts against Tempo and both mirrors',()=>{
  const {games,vs,mirror,reference,usage}=read('dashboard/s6-rally.json')
  const rally=read('models/rally.json')
  assert.equal(usage.jobs,20*72+5*36+256)
  assert.deepEqual(vs,count(games.filter((g,i)=>i%3!==2)))
  assert.deepEqual(mirror,count(games.filter((g,i)=>i%3===2)))
  assert.equal(reference.length,64)
  for(let i=0;i<64;i++){
    const group=[...games.slice(i*3,i*3+3),reference[i]]
    assert.deepEqual(group.map(g=>g.seat),[0,1,0,0])
    assert.ok(group.every(g=>g.seed===11700000+i&&g.limit===1500))
    if(!i)for(const [j,g] of group.entries()){
      const policies=[j===3?tempo:rally,j===2?rally:tempo]
      assert.deepEqual(duel({...g,policies}),g)
    }
  }
})
