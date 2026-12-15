import {test} from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {duel} from '../season6/duel.js'
import {duelWorker} from '../sim/episode.js'
import {build} from '../season7/builds.js'
import {silhouette,observer} from '../season7/guidance.js'
import {policyLayout} from '../season7/tactics.js'
import {interval} from '../season7/stats.js'
import {opponents} from '../season7/league.js'
test('One pixel separates the body and a large shot in Overlord view',()=>{
  assert.equal(silhouette({radius:31,sides:1},1/.9),'body')
  assert.equal(silhouette({radius:30,sides:1},1/.9),'large')
  assert.equal(silhouette({radius:28,sides:4},1/.9),'box')
  const o=observer({heavy:{h:true}}, {},1/.9)
  assert.equal(o({entities:[{radius:30,x:4,y:0,color:15,sides:1}]},0).h,true)
})
test('The arrival stress case reproduces a teamless first volley only when requested',()=>{
 const make=duelWorker()
 for(const [layout,color] of [['arrival',15],['spread',2]]){
   const sim=make({side:5500,seed:59001100},layout,[opponents.Overlord.build,opponents.Spike.build])
   const f=sim.step([{},{}])[0]
   assert.deepEqual(f.entities.filter(x=>x.sides===3).map(x=>x.color),[color,color,color,color])
 }
})
test('Confidence intervals keep paired seats together and reject unmatched games',()=>{
 const rows=[1,-1,1,-1].map((result,k)=>({result,seed:k>>1,seat:k%2,condition:'standard'}))
 assert.deepEqual(interval(rows,null,50),{mean:.5,lo:.5,hi:.5,starts:2})
 assert.equal(interval(rows,rows,100).hi,0)
 assert.throws(()=>interval(rows,rows.slice(1)))
})
test('Saved league entrants are legal, use relative time and work from the rounded frame',()=>{
 for(const id of ['pioneer','talon','snow','sieve','lake']){
  const p=read('models/'+id+'.json')
  assert.deepEqual(build(p.build.tank,p.build.stats),p.build)
  assert.equal(p.brain?.explore,undefined)
  const sim=duelWorker()({side:3000,seed:59002111},'center',[p.build,opponents.Annihilator.build])
  const a=createAgent(p,3000),b=createAgent(p,3000)
  let f=sim.observe()
  for(let i=0;i<24&&f[0].alive;i++){
   const x=a(f[0])
   assert.deepEqual(x,b({...f[0],tick:1000+i}))
   assert.deepEqual(a(f[0]),x)
   f=sim.step([x,{fire:true,dy:1}])
  }
 }
})
test('The second PPO observation and both action heads agree with the rollout',()=>{
 const l=policyLayout(32,2)
 const p={...opponents.Overlord,guide:{},brain:{version:2,hidden:32,explore:0,weights:Array(l.size).fill(0)}}
 const d=duel({policies:[p,opponents.Spike],limit:70,seed:59011032})
 assert.ok(d.decisions.length>0)
 for(const x of d.decisions) {
  assert.equal(x.x.length,68)
  assert.ok(x.x.every(Number.isFinite))
  assert.ok(x.code>=0&&x.code<120)
  assert.ok(Math.abs(x.logp+Math.log(120))<1e-6)
 }
})
