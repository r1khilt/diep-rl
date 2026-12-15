import {test} from 'node:test'
import assert from 'node:assert/strict'
import {families,opening,Kestrel} from '../season7/wild/field.js'
import {config,groups,mutate,schedule} from '../season7/wild/shards.js'
import {archive,compare} from '../season7/wild/matches.js'
import {build,legal} from '../season7/builds.js'
import {rng} from '../sim/engine.js'
import {createAgent} from '../season4/agents.js'
import {duelWorker} from '../sim/episode.js'
import {duel,options} from '../season6/duel.js'

test('The seven families span exactly the other 47 legal classes',()=>{
  assert.deepEqual(Object.values(families).flat().sort((a,b)=>a-b),legal.filter(id=>id!==42))
  const random=rng(810919000)
  for(let i=0;i<groups.length;i++){
    const c=config(i,'large')
    for(const parent of c.starters){
      let policy=parent
      for(let step=0;step<30;step++){
        policy=mutate(policy,c.family,random)
        assert.deepEqual(build(policy.build.tank,policy.build.stats),policy.build)
        assert.equal(policy.build.tank,parent.build.tank)
        assert.ok(Object.values(policy.wild).every(Number.isFinite))
      }
    }
  }
})
test('Shard seeds are disjoint and schedules use independent start pairs',()=>{
  let end=810999999
  for(let i=0;i<196;i++){
    const c=config(i,'large')
    assert.ok(c.seed>end)
    end=c.seed+c.generations*(c.starts+c.deep)-1
    assert.ok(end<831000000)
    const q=schedule(c.seed,8,rng(c.seed),true)
    assert.equal(new Set(q.map(x=>x.seed)).size,q.length)
    assert.deepEqual(q,schedule(c.seed,8,rng(c.seed),true))
    assert.equal(q[0].enemy,'Kestrel')
  }
  assert.throws(()=>config(196,'large'))
})
test('All classes act on camera frames, tolerate gaps and keep controls in bounds',()=>{
  const make=duelWorker()
  for(const id of legal){
    if(id===42)continue
    const policy=opening(id,id%3),sim=make(options(810920000+id,'lag'),'arena',[policy.build,Kestrel.build])
    const pilot=createAgent(policy,3000),shift=createAgent(policy,3000)
    let [f,g]=sim.observe()
    for(let t=0;t<24;t++){
      if(f&&!f.alive||g&&!g.alive)break
      const before=structuredClone(f),a=pilot(f)
      assert.deepEqual(f,before)
      assert.deepEqual(a,pilot(f))
      if(f){
        const {gridX,gridY,entities,tick,healthFraction,alive}=f
        assert.deepEqual(a,shift({gridX,gridY,entities,tick:tick+1022,healthFraction,alive}))
        assert.ok([a.dx,a.dy].every(v=>Number.isInteger(v)&&Math.abs(v)<=1))
        assert.ok([a.aimX,a.aimY].every(v=>Math.abs(v)<=1))
      }
      ;[f,g]=sim.step([a,{fire:true,aimX:-.55}])
    }
  }
})
test('The same start and both seats are used for each candidate',async()=>{
  const inputs=[opening(54,2),opening(43,2)]
  const schedule=[{enemy:'Kestrel',seed:810930000,mode:'standard'}]
  const ranked=await compare(jobs=>jobs.map(duel),inputs,schedule,140,true)
  for(const q of ranked)assert.deepEqual(q.records.map(r=>[r.seed,r.seat]),[[810930000,0],[810930000,1]])
})
test('Loss bank keeps actual Kestrel losses and balances modes and classes',()=>{
  const make=(id,condition,rate)=>({policy:opening(id),primary:{w:rate,games:10},records:
    [1,1,-1,0].map((result,seat)=>({seed:810940000+seat,seat:seat%2,condition,result,enemy:'Kestrel'}))})
  const bank=[]
  const a=make(54,'standard',6),b=make(54,'lag',1),c=make(43,'standard',2)
  archive(bank,[a,a,b,c],1500,3)
  assert.equal(bank.length,3)
  assert.equal(new Set(bank.map(r=>r.condition+'/'+r.policy.build.tank)).size,3)
  assert.ok(bank.every(q=>q.result===1&&q.limit===1500))
})

test('Wild restores the mutation stream at a complete generation boundary',async()=>{
  const {stream,inspect}=await import('../season7/wild/checkpoint.js')
  const c=config(8,'large'),s=stream(c)
  const archived=rng(c.seed)
  for(let i=0;i<251;i++)assert.equal(s.random(),archived())
  const resumed=stream(c,{stream:structuredClone(s.state)})
  for(let i=0;i<100;i++)assert.equal(s.random(),resumed.random())
  const policy=c.starters[0],tank=policy.build.tank
  const q={name:'wild7-fleet-8',shard:8,seed:c.seed,scale:c.scale,family:c.family,generations:c.generations,
    done:false,cursor:c.seed+c.starts+c.deep,bank:[],elite:Array(4).fill(policy),
    history:[{tank,record:{games:72,w:35,l:10,d:27},fitness:.5}],leaders:{[tank]:{policy,fitness:.5}},
    best:policy,usage:{jobs:2112,ticks:1031084,ms:12000}}
  assert.equal(inspect(q,q.name,8,c.scale),q)
  const fork=stream(c,q)
  assert.equal(fork.forkAt,1)
  assert.notEqual(fork.state.seed,c.seed)
  assert.equal(fork.random(),stream(c,q).random())
  const next=stream(c,{...q,stream:structuredClone(fork.state),forkAt:fork.forkAt})
  assert.equal(next.random(),fork.random())
  const {descendant}=await import('../season7/wild/checkpoint.js')
  const {digest}=await import('../season7/matched.js')
  const child={...q,cursor:q.cursor+c.starts+c.deep,stream:{...fork.state},forkAt:1,
    parent:{rounds:1,hash:digest(q),jobs:q.usage.jobs,ticks:q.usage.ticks},
    history:[q.history[0],q.history[0]],usage:{jobs:4224,ticks:2061000,ms:22000}}
  assert.equal(descendant(q,[{data:child}]).data,child)
  const changed={...child.history[0],fitness:.6}
  for(const patch of [{parent:{...child.parent,hash:'bad'}},{stream:undefined},
    {history:[changed,changed]},{parent:{...child.parent,ticks:1}}])
    assert.throws(()=>descendant(q,[{data:{...child,...patch}}]))
  const verify=change=>inspect({...q,...change},q.name,8,c.scale)
  for(const change of [{done:true},{name:'wild7-fleet-2'},{cursor:c.seed},{stream:{seed:c.seed,count:-1}},
    {usage:{...q.usage,jobs:2111}},{elite:[]},{bank:[{seed:q.cursor,policy}]},{best:c.starters[1]}]){
    assert.throws(()=>verify(change))
  }
})

test('Wild continuation plans require a distinct audited prefix per unfinished shard',async()=>{
  const {plan}=await import('../season7/wild/resume-pack.js')
  const source=name=>({partial:true,data:{name,scale:'large',done:false}})
  const p=plan(131,[12,13],source)
  assert.equal(p.jobs.length,2)
  assert.equal(p.jobs[0].args,'12 large runs/s7/wild7-fleet-12-partial.json')
  for(const parts of [[12,12],[],[-1],[196]])assert.throws(()=>plan(131,parts,source))
  assert.throws(()=>plan(131,[12],()=>source('mismatched')))
  assert.throws(()=>plan(131,[12],name=>({...source(name),source:'runs/s7/wild7-fleet-10-partial.json'})))
  assert.throws(()=>plan(131,[12],name=>({...source(name),partial:false})))
})
