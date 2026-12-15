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
