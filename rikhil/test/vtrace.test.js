import test from 'node:test'
import assert from 'node:assert/strict'
import {duel} from '../season6/duel.js'
import {read} from '../season6/common.js'
import {job} from '../season7/league.js'
import {createVTrace,policyLayout,movements,aims,inputs} from '../season7/vtrace/index.js'
import {trace,trajectory,logProbability,update} from '../season7/vtrace/learn.js'
import {rng} from '../sim/engine.js'
import {init,workspace,forward,optimizer,choose} from '../season4/net.js'

const seed=457100010
const Bolt=read('models/sieve.json')
const model=vtrace=>({build:Bolt.build,vtrace:{core:Bolt.striker,...vtrace}})
const cfg={damage:.5,draw:.025,lambda:1,gamma:.98,stride:32,rho:1,pg:1,batch:32,entropy:.01,value:.5,rate:.003,maxNorm:.5}
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' vs '+y)

test('V-trace identity options retain all commands from the frozen controller',()=>{
  const play=(w,mode)=>duel(job(w,Bolt,seed,0,mode,90))
  for(const mode of ['lag','standard','physics'])assert.deepEqual(play(model({constant:0}),mode),play(Bolt,mode))
  assert.equal(createVTrace(model({}),3000).pull,undefined)
  assert.throws(()=>createVTrace(model({weights:[1,2]}),3000),/Invalid/)
})
test('The gate excludes drones and missing frames and ignores duplicate frames',()=>{
  const act=createVTrace(model({collect:true,constant:8}),3000)
  const f={alive:true,healthFraction:1,gridX:0,gridY:0,tick:0,
    entities:[{color:15,x:400,y:0,sides:1,radius:34},{color:15,x:310,y:0,sides:1,radius:10},{color:15,x:250,y:50,sides:1,radius:10}]}
  assert.deepEqual(act(null),{})
  const a=act(f),report=act.pull()
  assert.equal(report.obs.length,inputs)
  assert.ok(report.obs.every(Number.isFinite))
  assert.deepEqual(act(f),a)
  assert.equal(act.pull(),undefined)
  act({...f,tick:40,entities:[...f.entities,{color:15,x:78,y:50,sides:3,radius:14}]})
  assert.equal(act.pull(),undefined)
  act({...f,tick:141})
  assert.equal(act.pull().code,8)
})
test('Joint behavior probabilities and seeded decisions reproduce from recorded input',()=>{
  const L=policyLayout(8),w=workspace(L),theta=init(L,rng(seed))
  const actor=model({hidden:8,collect:true,weights:theta,explore:seed,stride:12})
  const play=()=>duel(job(actor,Bolt,seed,1,'standard',80))
  const a=play()
  assert.deepEqual(a,play())
  assert.ok(a.decisions.length>=3)
  for(const d of a.decisions){
    forward(L,theta,d.obs,0,w)
    close(d.logp,logProbability(L,w,d.code))
    assert.ok(d.code>=0&&d.code<aims.length*movements.length)
  }
})
test('On-policy V-trace with full traces yields the complete discounted return',()=>{
  const seq=[{reward:.2,discount:.9,logp:-1},{reward:1,discount:0,logp:-.3}]
  const [first,last]=trace(seq,[.4,.8],[-1,-.3],cfg)
  close(last.value,1);close(last.advantage,.2)
  close(first.value,1.1);close(first.advantage,.7)
})
test('V-trace contracts the off-policy link and clips large importance ratios',()=>{
  const seq=[{reward:0,discount:.8,logp:Math.log(.5)},{reward:1,discount:0,logp:Math.log(.1)}]
  const [a,b]=trace(seq,[0,.3],[Math.log(.25),Math.log(.9)],{...cfg,lambda:.5})
  close(b.ratio,9);close(b.value,1)
  close(a.ratio,.5);close(a.value,.5*.8*.3+.8*.25*.7);close(a.advantage,.4)
})
test('Offline health rewards use actual durations and never enter policy features',()=>{
  const choice={code:2,logp:-2,obs:Array(inputs).fill(0)}
  const row={result:1,hp:[99,0],decisions:[{...choice,t:0,hp:[198,198]},{...choice,t:64,hp:[99,198]}]}
  const [a,b]=trajectory(row,[Bolt,Bolt],cfg)
  close(a.reward,-.25);close(a.discount,.98**2)
  close(b.reward,1.5);close(b.discount,0)
  assert.equal(a.hp,undefined)
})
test('Repeated positive off-policy examples raise the joint action probability',()=>{
  const L=policyLayout(12),w=workspace(L),theta=init(L,rng(seed)),adam=optimizer(L)
  const x=Array(inputs).fill(.5),random=rng(seed)
  forward(L,theta,x,0,w)
  const action=choose(L,w,random),seq=[{...action,obs:x,reward:1,discount:0}]
  for(let i=0;i<12;i++)update(L,theta,adam,Array(32).fill(seq),cfg,random)
  forward(L,theta,x,0,w)
  assert.ok(logProbability(L,w,action.code)>action.logp+.1)
})
test('The center of the fine-tuning grid is exactly the original Cross action',()=>{
  const fixed=model({constant:21}),refined=model({refine:true,constant:0})
  for(const mode of ['lag','standard','physics']){
    const game=p=>duel({...job(p,Bolt,seed,0,mode,150),stride:7})
    assert.deepEqual(game(refined),game(fixed))
  }
})
test('Saved local checkpoint reproduces its frozen teammate outside the fan gate',()=>{
  const p=read('season7/vtrace/local.json'),frozen={build:p.build,striker:p.vtrace.core}
  const play=w=>duel({...job(w,read('models/snow.json'),seed,0,'standard',100),stride:5})
  assert.deepEqual(play(p),play(frozen))
})
test('The compact confirmation reproduces each paired difference and interval',async()=>{
  const {interval}=await import('../season7/stats.js')
  const {seed,n,metrics,results,modes,names}=read('season7/vtrace/confirmation.json')
  const rows=id=>results[id].map((result,i)=>({
    seed:seed+Math.floor(i/2),seat:i%2,condition:modes[Math.floor(i/2)%modes.length],
    enemy:names[Math.floor(i/(2*modes.length))%names.length],result
  }))
  for(const id of Object.keys(results)){
    const games=rows(id)
    assert.equal(games.length,n*modes.length*names.length*2)
    assert.equal(games.filter(g=>g.result===1).length,metrics[id].w)
    assert.equal(games.filter(g=>g.result===-1).length,metrics[id].l)
    for(const [other,expected] of Object.entries(metrics[id].versus)){
      assert.deepEqual(interval(games,rows(other),4000,seed),expected)
    }
  }
})
