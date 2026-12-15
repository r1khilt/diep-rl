import test from 'node:test'
import assert from 'node:assert/strict'
import {duel} from '../season6/duel.js'
import {job} from '../season7/league.js'
import {recipe} from '../season7/contact/config.js'
import {context,names,reshape,scores,select,width,window,createContact} from '../season7/contact/index.js'
import {schedule,signature,pair} from '../season7/contact/shard.js'
import {ridge,reward,estimate,fit} from '../season7/contact/fit.js'
import {schedule as confirm,packet,analyze} from '../season7/contact/evaluate.js'
import {bins} from '../season7/intercept/network.js'
const c=recipe('pilot'),seed=1220950000
const x=Array.from({length:width},(_,i)=>i===0?1:0)
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8)
const arm=(bias,err=0)=>({w:x.map(v=>v*bias),se:Array.from({length:width*width},(_,i)=>i?0:err)})
const policy=(risk=0)=>({risk,margin:.01,arms:[arm(.2,.09),arm(.08,.01),arm(-.1,.002)]})
const example=(seed,seat,code,trial,base=0)=>({seed,seat,x,code,trial,base,t:96,ticks:1200,changed:4})

test('Posterior focus preserves the mode, tails reflect and zero keeps the pilot',()=>{
  const p=Float64Array.from({length:bins},(_,i)=>1/(1+Math.abs(i-8)))
  const sum=p.reduce((a,b)=>a+b,0)
  for(let i=0;i<bins;i++)p[i]/=sum
  assert.equal(reshape(p,{g:1},0),p)
  assert.equal(reshape(p,{g:1},2),p)
  const focus=reshape(p,{g:1},1)
  assert.ok(focus[8]>p[8])
  const a=reshape(p,{g:1},3),b=reshape(p,{g:2},3)
  near(a.reduce((s,q)=>s+q,0),1)
  a.forEach((q,i)=>near(q,b[bins-1-i]))
})
test('Decision features are finite, clipped and invariant to signed lateral reflection',()=>{
  const p=Float64Array.from({length:bins},(_,i)=>(i+1)/(17*9))
  const s={x:45,y:-172,d:515,rx:335,ry:-392,get healthFraction(){throw Error('HUD')}}
  const v=Array.from({length:36},(_,i)=>Math.floor(75*Math.sin(i)))
  const a=context(s,{scale:18,base:.15,r:510},v,p,2.3,680)
  const b=context({x:45,y:172,d:515,rx:335,ry:392},{scale:18,base:-.15,r:510},
    v.map((x,i)=>i>3&&i%2?-x:x),p.slice().reverse(),2.3,680)
  assert.equal(a.length,width)
  assert.ok(a.every(q=>Number.isFinite(q)&&Math.abs(q)<=2))
  assert.deepEqual(a,b)
})
test('The conservative value estimate penalizes uncertainty and can abstain',()=>{
  assert.equal(select(policy(),x),1)
  assert.equal(select(policy(.65),x),2)
  assert.equal(select(policy(1),x),0)
  near(scores(policy(.5),x)[1],.05)
  assert.equal(reward({base:-1,trial:1}),1)
  assert.equal(reward({base:1,trial:0}),-.5)
})
test('Paired ridge fit learns the increment and clusters outcomes from the same start',()=>{
  const rows=Array.from({length:120},(_,i)=>example(seed+(i>>1),i%2,1,(i>>1)%2))
  const a=ridge(rows,.001),b=ridge(rows.map((r,i)=>({...r,seed:seed+i})),.001)
  near(a.w[0],30/(120+.00035))
  near(a.w[0],b.w[0])
  assert.ok(a.se[0]>1.9*b.se[0])
})
test('Logged action correction recovers unbiased rewards on a balanced synthetic design',()=>{
  const rows=Array.from({length:60},(_,i)=>example(seed+(i>>1),i%2,1+i%3,i%3===0?1:-1))
  const q=estimate(rows,policy(),seed)
  near(q.dr,.5)
  near(q.ips,.5)
  near(q.directMean,.2)
  assert.equal(q.matched,20)
  assert.equal(estimate(rows,policy(1),seed).dr,0)
})
test('Shards assign identical starts and rivals to both policy variants in both seats',()=>{
  const f=recipe('full'),all=schedule(f,0,48)
  assert.deepEqual(all,[...schedule(f,0,11),...schedule(f,11,37)])
  for(let i=0;i<all.length;i+=2){
    const [a,b]=all.slice(i,i+2)
    assert.equal(a.policies[1],b.policies[1])
    assert.equal(a.policies[0].contact.code,0)
    assert.ok(b.policies[0].contact.code>0)
    assert.deepEqual([a.seed,a.seat,a.condition],[b.seed,b.seat,b.condition])
    assert.equal(a.seat,(i>>1)%2)
  }
  assert.throws(()=>schedule({...f,seed:1228000000},0,1))
  assert.throws(()=>schedule(c,1,c.starts))
})
test('Zero changes reproduce Intercept exactly, including the decision context and terminal HP',()=>{
  const short={...c,seed,limit:370}
  const [a,b]=schedule(short,0,1)
  const original=duel(job(c.pilot,a.policies[1],a.seed,a.seat,a.condition,a.limit))
  const g=duel(a),h=duel(b)
  const {sample,...control}=g
  assert.deepEqual(control,original)
  assert.ok(sample.x&&sample.x.length===width)
  assert.equal(pair(short,a,b,g,h).base,g.result)
  h.sample.x[0]++
  assert.throws(()=>pair(short,a,b,g,h))
})
test('A single intervention expires, preserves the movement and returns the original command',()=>{
  const a={dx:1,dy:0,fire:true,aimX:.48,aimY:0}
  const actor=createContact({...c.pilot,contact:{code:3,collect:true}},3000,()=>a)
  const frame=tick=>{
    const entities=[[34,400,0],[10,360,34],[10,360,-34],[14,340,0]]
      .map(([radius,x,y])=>({radius,x,y,sides:1,color:15}))
    if(tick%16===2)entities.push({radius:14,x:65,y:0,sides:1,color:2})
    return {tick,alive:true,gridX:0,gridY:0,entities,get healthFraction(){throw Error('HUD')}}
  }
  for(let t=0;t<300;t++){
    const f=frame(t),result=actor(f)
    assert.equal(actor(f),result)
    assert.deepEqual([result.dx,result.dy,result.fire],[1,0,true])
    if(t<96||t>=96+window)assert.equal(result,a)
  }
  const q=actor.sample()
  assert.equal(q.at,96)
  assert.ok(q.changed>0&&q.active<=window)
  assert.equal(q.frames,300)
})
test('The trainer rejects duplicated or mismatched starts and confirmation preserves held opponents',()=>{
  const tasks=schedule(c,0,80)
  const rows=tasks.filter((_,i)=>i%2===1).map(({seed,seat,condition,policies})=>{
    const code=policies[0].contact.code
    return {...example(seed,seat,code,code===2?1:-1),mode:condition,enemy:Object.keys(c.train)[(seed-c.seed)%4]}
  })
  const part={start:0,n:80,rows,hash:signature(c),done:true,usage:{jobs:320,ticks:rows.length*1200,ms:1,workers:2}}
  const result=fit(c,[part])
  assert.equal(result.fixed,2)
  assert.equal(result.validation.critic.starts,16)
  assert.throws(()=>fit(c,[part,part]))
  assert.throws(()=>fit(c,[{...part,hash:'bad'}]))
  const spec=packet(c,result,1229900000,1)
  const starts=confirm(spec)
  assert.equal(starts.length,32)
  assert.equal(starts.filter(g=>spec.held.includes(g.enemy)).length,16)
  assert.throws(()=>confirm({...spec,seed:c.seed}))
  const base=starts.flatMap(g=>[0,1].map(seat=>({...g,seat,result:0,ticks:80,timeout:true,hp:[178,178]})))
  const copy=()=>base.map(g=>({...g,sample:{at:null,frames:80,active:0,changed:0,code:0}}))
  const records={Intercept:base,Fixed:copy(),Contact:copy(),Greedy:copy()}
  assert.equal(analyze(spec,records).Contact.inactive,64)
  records.Contact[0].hp=[175,178]
  assert.throws(()=>analyze(spec,records))
})
