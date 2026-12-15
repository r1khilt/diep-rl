import {test} from 'node:test'
import assert from 'node:assert/strict'
import {rng} from '../sim/engine.js'
import {duel} from '../season6/duel.js'
import {read} from '../season6/common.js'
import {job,opponents} from '../season7/league.js'
import {createAgent} from '../season4/agents.js'
import {tracker,correct,FEATURES,WIDTH,DIM} from '../season7/memory/observe.js'
import {sample,compile} from '../season7/memory/network.js'
const seed=605010000,base=read('models/sieve.json')
function memory(){
  const r=rng(seed),hidden=8,weights={}
  const arr=n=>Array.from({length:n},()=>.25*(2*r()-1))
  for(const [key,input,output] of [['stem',FEATURES,8],['ff',8,8],['query',8,8],['kv',DIM,16],
      ['mix',8,8],['policy',8,11],['critic',8,1]]){
    weights[key+'.weight']=arr(input*output)
    if(key!=='mix')weights[key+'.bias']=arr(output)
  }
  for(const k of ['ih','hh']){
    weights['gru.weight_'+k+'_l0']=arr(24*8)
    weights['gru.bias_'+k+'_l0']=arr(24)
  }
  weights.depth_query=arr(8)
  return {hidden,weights,attention:true,recurrent:true,depth:true,stride:16}
}
const f={tick:101,alive:true,gridX:20,gridY:22,healthFraction:.84,
  entities:[{color:15,x:280,y:66,radius:34,sides:1},{color:2,x:79,y:8,radius:14,sides:1},
    {color:15,x:160,y:20,radius:11,sides:3}]}
const p={dx:1,dy:-1,aimX:.6,aimY:.1,fire:true}
test('Attention ignores padding and order and remains finite on empty screens',()=>{
 const spec=memory(),first=tracker(42,3000)(f,p,0,true).obs
 const second=first.slice()
 second.set(first.slice(FEATURES,FEATURES+DIM),FEATURES+DIM)
 second.set(first.slice(FEATURES+DIM,FEATURES+2*DIM),FEATURES)
 const a=compile(spec)(first),b=compile(spec)(second)
 // Reordering the softmax sum can change the last float32 bit.
 assert.ok(a.logits.every((v,i)=>Math.abs(v-b.logits[i])<1e-6))
 assert.ok(a.hidden.every((v,i)=>Math.abs(v-b.hidden[i])<1e-6))
 assert.ok(Math.abs(a.value-b.value)<1e-6)
 second[FEATURES+2*DIM+1]=315
 assert.deepEqual(b,compile(spec)(second))
 assert.ok(compile(spec)(new Float32Array(WIDTH)).logits.every(Number.isFinite))
 assert.throws(()=>compile({...spec,hidden:7}))
})
test('Memory keeps one state per match with no repeated-frame updates or absolute time',()=>{
 const spec={...base,memory:{...memory(),explore:39}}
 const a=createAgent(spec,3000),b=createAgent(spec,3000)
 for(let j=0;j<60;j+=2){
   const g={...f,tick:f.tick+j}
   const u=a(g),v=b({...g,tick:g.tick+9917})
   assert.deepEqual(u,v)
   assert.deepEqual(a.pull(),b.pull())
   assert.deepEqual(a(g),u)
   assert.equal(a.pull(),undefined)
 }
})
test('A zero correction reproduces the frozen pilot and never leaks samples at deployment',()=>{
 const m=memory()
 m.weights['policy.bias'][0]=1000
 const actor={...base,memory:m}
 const run=w=>duel(job(w,opponents.Factory,seed,1,'lag',175))
 assert.deepEqual(run(base),run(actor))
 assert.equal(createAgent(actor,3000).pull,undefined)
 assert.strictEqual(correct(p,0,{known:true}),p)
 for(let i=0;i<11;i++){
   const c=correct(p,i,{known:true,nx:.8,ny:.6,vx:8,vy:-5})
   assert.ok([-1,0,1].includes(c.dx)&&[-1,0,1].includes(c.dy)&&Number.isFinite(c.aimX+c.aimY))
   assert.equal(c.fire,true)
 }
})
test('Training samples have finite behavior probabilities and the decision clock respects stride',()=>{
 const actor={...base,memory:{...memory(),explore:44}}
 const run=()=>duel(job(actor,opponents.Tempo,seed,0,'standard',97))
 const a=run(),b=run()
 assert.deepEqual(a,b)
 for(const [i,d] of a.decisions.entries()){
   assert.equal(d.x.length,WIDTH)
   assert.equal(d.t,i*16)
   assert.ok(d.x.every(Number.isFinite)&&Number.isFinite(d.value)&&Number.isFinite(d.logp))
 }
 assert.equal(sample([1000,1001,-500]).code,1)
})

test('All ablations draw identical opponents, seats and starts independent of model or updates',async()=>{
 const {schedule}=await import('../season7/memory/schedule.js')
 const spec=read('season7/recipes/memory.json'),a=schedule(spec),b=schedule(spec)
 a.draw(3,memory())
 const x=a.draw(2,{legacy:true}),y=b.draw(2,memory())
 const summarize=({jobs})=>jobs.map(({seed,seat,condition,limit,policies})=>[seed,seat,condition,limit,policies[0].memory.explore,policies[1]])
 assert.deepEqual(summarize(x),summarize(y))
 for(let k=0;k<x.jobs.length;k+=2){
   const [p,q]=x.jobs.slice(k,k+2)
   assert.equal(p.seed,q.seed)
   assert.equal(p.condition,q.condition)
   assert.equal(p.seat,0)
   assert.equal(q.seat,1)
   assert.notEqual(p.policies[0].memory.explore,q.policies[0].memory.explore)
 }
 assert.equal(x.jobs.length,spec.batch)
})
