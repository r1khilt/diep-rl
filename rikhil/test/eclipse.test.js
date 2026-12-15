import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {digest} from '../season7/matched.js'
import {schedule,verify} from '../season7/gust/shard.js'
import {collect,intervention,play} from '../season7/gust/game.js'
import {FEATURES} from '../season7/memory/observe.js'
import {check,encode,match,plan} from '../season7/polar/bench.js'
import {streams} from '../season7/polar/cost.js'
import {config,develop,hold,transfer,validate,pilot} from '../season7/eclipse/data.js'
import {audit,methods,path} from '../season7/eclipse/archive.js'
import {distribution,expected,exposure,equip,stride,createEclipse} from '../season7/eclipse/index.js'
import {panels} from '../season7/eclipse/recipe.js'
import {playable,names} from '../season7/eclipse/playable.js'

test('Eclipse splits training lines, related variants and fresh layouts before fitting',()=>{
  assert.deepEqual(validate(),{eclipsesmoke:132,eclipsepilot:1056,eclipsefirst:34848,
    eclipsestride:121968,eclipselong:100320})
  const cfg=config('eclipsepilot')
  const actors=[config('eclipsefirst').bench,hold,transfer].flatMap(v=>Object.values(v).map(digest))
  assert.equal(new Set(actors).size,52)
  assert.deepEqual([develop,hold,transfer].map(q=>Object.keys(q).length),[6,7,21])
  for(const patch of [{fork:0},{fork:13},{fork:undefined},{exploreAnchor:true},{stride:96},
    {group:10},{bench:{Foe:pilot}},{adapter:'briar'},{seed:2009799999}])
    assert.throws(()=>schedule({...cfg,...patch}))
  const used=new Set()
  for(const spec of Object.values(panels)){
    const rows=plan(spec)
    for(let i=0;i<rows.length;i+=2){
      const q=rows[i]
      assert.ok(q.seed>=2009851000&&q.seed<2009990000&&q.seat===0&&!used.has(q.seed))
      assert.deepEqual(rows[i+1],{...q,seat:1})
      used.add(q.seed)
    }
  }
})

test('A delayed fork shares all earlier frames, changes one decision and reverts',()=>{
  const cfg=config('eclipsepilot'),q=schedule(cfg)[0]
  const at=intervention(cfg,q),group=collect(cfg,q)
  assert.equal(at,1)
  assert.equal(group.length,11)
  assert.equal(new Set(group.map(g=>g.rows[at][1])).size,11)
  for(const g of group)for(const [i,[tick,code]] of g.rows.entries()){
    if(i!==at)assert.equal(code,0)
    if(i)assert.ok(tick>=g.rows[i-1][0]+stride)
  }
  const packet={hash:digest(cfg),done:false,records:[[q.seed,q.seat,group]],
    usage:{jobs:11,ticks:group.reduce((t,g)=>t+g.ticks,0)}}
  assert.equal(verify(cfg,packet,true).active,1)
  for(const [i,j] of [[0,1],[at,2],[at,3]]){
    const bad=structuredClone(packet)
    const r=bad.records[0][2][1].rows[i]
    r[j]=j===3?r[j].slice(4):r[j]+1
    assert.throws(()=>verify(cfg,bad,true))
  }
})

test('Visible motion changes the danger forecast after the queued commands',()=>{
  const s={x:0,y:0},q={r:33,steps:2,sides:1,x:255,y:0,u:-10,v:0}
  const motion={delay:4,adjusted:{x:0,y:0,u:0,v:0}}
  const risk=(patch={},m=motion)=>exposure({...s,shots:[{...q,...patch}]},m)
  const near=risk()
  assert.ok(near[4]>.5&&near[4]>near[7])
  assert.equal(near[1],near[7])
  assert.ok(risk({},{...motion,adjusted:{...motion.adjusted,y:350}})[4]<near[4])
  for(const patch of [{steps:0},{u:10},{r:14}])assert.ok(risk(patch).every(x=>x===0))
})

test('Stable outcome logits, margins, risk aversion and replica disagreement affect the choice',()=>{
  assert.equal(expected(1000,-1000),1)
  assert.equal(expected(-1000,1000,2),-2)
  assert.equal(expected(0,0),0)
  assert.throws(()=>expected(Infinity,0))
  const one=panels.first.players.Flat.eclipse.pairs[0][0]
  const head=(a,b)=>{
    const net=structuredClone(one)
    net.weights['policy.weight'].fill(0)
    net.weights['policy.bias'].fill(0)
    net.weights['policy.bias'][1]=a
    net.weights['policy.bias'][2]=b
    return net
  }
  const x=new Int8Array(FEATURES)
  // The first option has 73% win / 27% loss. The second draws 45%
  // of the time but loses only 9%, so a higher loss penalty flips them.
  const pairs=[[head(5,0),head(4,-1.6)]]
  const choose=(cfg={})=>distribution({pairs,...cfg})(x)
  assert.equal(choose(),1)
  assert.equal(choose({penalty:3}),2)
  assert.equal(choose({margin:1}),0)
  const split=[[head(8,0),head(-1,0)],[head(0,0),head(0,0)]]
  assert.equal(choose({pairs:split}),1)
  assert.equal(choose({pairs:split,pessimism:1}),0)
})

test('Fourteen fits replay their Python probes and deploy from the portable file',()=>{
  const packet=read(path('eclipsepilot'))
  const {checks,worst,counts,models}=audit('eclipsepilot',packet)
  assert.deepEqual(counts,{jobs:726,ticks:596220,decisions:3910,active:63,informative:29})
  assert.equal(checks,598)
  assert.ok(worst<2e-5)
  assert.deepEqual(Object.keys(models),Object.keys(methods))
  for(const name of names)assert.deepEqual(playable(name,read),panels.first.players[name.slice(7)])
  assert.throws(()=>playable('constructor',read))
  const joint=panels.first.players.Joint
  for(const patch of [{stride:93},{constant:1},{rule:'unknown'},{typo:0},{penalty:NaN},{pessimism:-1},
    {pairs:[]},{pairs:[[joint.eclipse.pairs[0][0]]]}])
    assert.throws(()=>createAgent({...joint,eclipse:{...joint.eclipse,...patch}},3000))
  for(const variant of ['Joint','Mean']){
    const q=structuredClone(panels.first.players[variant])
    const net=q.eclipse.nets?.[0]??q.eclipse.pairs[0][0]
    net.stride++
    assert.throws(()=>createAgent(q,3000))
    net.stride--
    net.weights['policy.bias'][1]=NaN
    assert.throws(()=>createAgent(q,3000))
  }
  packet.fits.Layers[0].heads[0].net.weights.depth_query.pop()
  assert.throws(()=>audit('eclipsepilot',packet))
})

test('Repeated frames, invisible targets and unrelated classes never cause extra activations',()=>{
  const bench=panels.safe.bench
  const tape=streams(['Triplet','Factory','SpreadShot','GunnerTrapper','Hybrid'],2009991000,bench,pilot,['arena','burst'])
  let changed=0
  for(const {frames,enemy,side} of tape){
    const base=createAgent(pilot,side),a=createAgent(equip(pilot,{constant:4}),side)
    for(const f of frames){
      const q=a(f),plain=base(f),s=a.sample()
      assert.deepEqual(a(f),q)
      assert.deepEqual(a.sample(),s)
      if(enemy!=='Hybrid')assert.deepEqual(q,plain)
    }
    if(enemy!=='Hybrid')assert.equal(a.sample().visits,0)
    changed+=a.sample().changes
  }
  assert.ok(changed>0)
})

test('Once takes the first nonzero option and First only the first opportunity',()=>{
  const [tape]=streams([Object.keys(develop)[0]],2009800500,develop,pilot,['arena'])
  const samples=['always','first','once'].map(rule=>{
    const a=createEclipse({stride,constant:0,rule},tape.side,createAgent(pilot,tape.side),
      pilot.build.stats,(_,t,i)=>i?4:0)
    for(const f of tape.frames)a(f)
    return a.sample()
  })
  assert.ok(samples[0].visits>=2)
  assert.equal(samples[1].changes,0)
  assert.ok(samples[2].changes>0&&samples[2].changes<=stride&&samples[2].changes<=samples[0].changes)
})

test('Changed outcomes reproduce through both the training adapter and the deployed agent',()=>{
  for(const [k,id] of [['first','Mean'],['fixed','Close'],['actions','Joint']]){
    const spec=panels[k],q=read('season7/eclipse/'+k+'.json'),g=check(spec,q)
    const start=g[id].findIndex((v,i)=>v.result!==g.Press[i].result&&v.condition!=='arenaEight')
    assert.ok(start>=0)
    for(const j of [start&~1,start|1]){
      assert.deepEqual(match(spec,g[id][j],id),q.records[id][j])
      const r=play({...config('eclipsepilot'),bench:spec.bench},g[id][j],
        {policy:spec.players[id].eclipse,view:'silent'})
      assert.deepEqual(encode(r),q.records[id][j])
    }
  }
  const q=read('season7/eclipse/cost.json')
  assert.equal(q.frames,6517)
  assert.equal(q.rounds,5)
  assert.equal(q.streams.length,28)
  for(const id of Object.keys(panels.first.players)){
    const {cpu,p95,p99}=q.results[id]
    assert.ok(cpu.length===5&&cpu.every(x=>x>0)&&p99>=p95&&p95>0)
  }
})
