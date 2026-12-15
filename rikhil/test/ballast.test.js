import test from 'node:test'
import assert from 'node:assert/strict'
import {createAgent} from '../season4/agents.js'
import {read} from '../season6/common.js'
import {build,z,types} from '../season7/builds.js'
import {flight,createBallast} from '../season7/ballast/index.js'
import {allocation,player,sweep,panels,scores} from '../season7/ballast/recipe.js'
import {check,plan,match} from '../season7/polar/bench.js'
import {paired} from '../season7/polar/paired.js'

test('All Ballast allocations spend 33 legal points, with exactly one frozen reference',()=>{
  const type=types[42]
  assert.equal(type.maxHealth,50)
  assert.ok(type.barrels.every(b=>b.bullet.speed===1))
  assert.deepEqual(allocation(7),sweep.Windrose.build)
  assert.deepEqual(allocation(0).stats,[0,7,7,7,0,7,5,0])
  for(let level=0;level<8;level++){
    const p=allocation(level)
    assert.deepEqual(p,build(42,p.stats))
    assert.equal(p.stats[4],level)
    const val=(body,hp)=>(body+5)*(138+20*hp)
    for(let i=0;i<8;i++){
      const hp=12-level-i
      if(hp>=0&&hp<=7)assert.ok(val(p.stats[5],p.stats[6])>=val(i,hp))
    }
    if(level!==7)assert.deepEqual(sweep['Plain'+level],player(p))
  }
  for(const args of [[8],[-1],[1.5],[7,7,1],[0,8,0]])assert.throws(()=>allocation(...args))
  assert.throws(()=>createAgent(player(build(2)),3000))
  assert.throws(()=>createAgent(player(allocation(0),{lead:NaN}),3000))
  assert.throws(()=>createAgent(player(allocation(0),{},sweep.Plain0),3000))
})

test('The flight estimate inverts travel monotonically and does nothing at nominal speed',()=>{
  for(const d of [20,53,90,150,350,530,725]){
    let prev=Infinity
    for(let speed=0;speed<=7;speed++){
      const t=flight(d,speed)
      assert.ok(t<=prev&&t>=0)
      const travel=z*((20+3*speed)*t+295*(1-.9**t))
      assert.ok(Math.abs(travel-Math.max(0,d-53))<.002)
      prev=t
    }
  }
  const answer={aimX:.55,aimY:0,dx:0,dy:1,fire:true}
  const base=()=>answer
  assert.equal(createBallast(sweep.Plain0,3000,()=>base),base)
  assert.equal(createBallast(player(allocation(7),{lead:1}),3000,()=>base),base)
  const pilot=createBallast(player(allocation(0),{lead:1}),3000,()=>base)
  const frame=(tick,x,y)=>({tick,alive:true,gridX:0,gridY:0,entities:[{color:15,radius:34,sides:1,x,y}]})
  assert.equal(pilot(frame(0,405,0)),answer)
  const correction=pilot(frame(1,405,4))
  assert.ok(correction.aimY>0)
  assert.equal(correction,pilot(frame(1,420,-10)))
  assert.equal(pilot(frame(50,400,0)),answer)
  assert.equal(answer.aimY,0)
})

test('Independent study cells play both seats and retain the server build through replay',()=>{
  const seen=new Set()
  for(const [id,c] of Object.entries(panels)){
    for(const g of plan(c))if(g.seat===0){
      assert.ok(g.seed>=1780000000&&g.seed<1790000000&&!seen.has(g.seed))
      seen.add(g.seed)
    }
    if(!['smoke','screen','scout'].includes(id))continue
    const q=read('season7/ballast/'+id+'.json')
    check(c,q)
    if(id==='smoke')for(const name of Object.keys(c.players))for(const seat of [0,1])
      assert.deepEqual(match(c,plan(c)[seat],name),q.records[name][seat])
  }
})

test('The heavy build gains on the six-opponent screen but gives up wins against the broad field',()=>{
  for(const k of ['screen','scout']){
    const c=panels[k],q=read('season7/ballast/'+k+'.json'),first=k==='screen'
    const v=paired(c,q,'Plain0','Windrose',false).whole
    assert.deepEqual([v.after.w,v.after.l,v.after.d],first?[76,9,59]:[1155,59,322])
    assert.ok(first?v.delta.lo>0:v.delta.hi<0)
    const ranking=scores(c,q)
    assert.equal(ranking[0].name,first?'Plain0':'Plain6')
    assert.ok(v.base.l>v.after.l)
  }
})

test('Eight speed levels retain the same pilot across the concentrated and general panels',()=>{
  const seen=new Set()
  for(const id of ['overall','durable']){
    const c=panels[id],p=read('season7/ballast/'+id+'.json')
    const jobs=plan(c),rank=scores(c,p)
    assert.equal(p.usage.jobs,id==='overall'?53760:21504)
    assert.equal(p.usage.ticks,id==='overall'?27410395:18723712)
    assert.equal(rank[0].name,id==='overall'?'Windrose':'Plain0')
    assert.equal(rank.length,8)
    assert.equal(rank.find(r=>r.name==='Plain0').d,id==='overall'?1276:1115)
    for(const q of jobs)if(q.seat===0){
      assert.ok(!seen.has(q.seed))
      seen.add(q.seed)
    }
    for(const [k,w] of Object.entries(c.players))if(k!=='Windrose'){
      assert.deepEqual(w.ballast.pilot,c.players.Windrose)
      assert.equal(w.build.stats[4],Number(k.slice(-1)))
    }
    for(const seat of [0,1])assert.deepEqual(match(c,jobs[seat],'Plain5'),p.records.Plain5[seat])
  }
})
