import test from 'node:test'
import assert from 'node:assert/strict'
import {rng} from '../sim/engine.js'
import {duel} from '../season6/duel.js'
import {job} from '../season7/league.js'
import {read} from '../season6/common.js'
import {width} from '../season7/contact/index.js'
import {recipe} from '../season7/contact/config.js'
import {signature} from '../season7/contact/shard.js'
import {features,predict,choose,validate} from '../season7/response/index.js'
import {defaults,solve,basis,sampleWeights,crossfit,ensemble,estimate,fold} from '../season7/response/fit.js'
import {packet,schedule,analyze} from '../season7/response/evaluate.js'

const seed=1240900000,pilot=read('season7/response/local.json'),c=recipe('pilot')
const vec=v=>Array.from({length:width},(_,i)=>i===0?1:i===1?v:0)
const member=bias=>({basis:[],arms:bias.map(v=>vec(0).map((x,j)=>j===0?v:0))})
const model=(a,b=a)=>({risk:1,margin:.01,members:[member(a),member(b)]})
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8)
const example=(i,seat)=>({seed:seed+i,seat,code:1+(i+seat)%3,x:vec((i%9-4)/4),trial:seat?1:-1,base:0})
const rows=Array.from({length:80},(_,i)=>[example(i,0),example(i,1)]).flat()
const opts={...defaults,seed,members:4,hidden:5}

test('Paired bootstrap draws whole starts and random projections are deterministic',()=>{
  const a=sampleWeights(rows,rng(seed))
  assert.deepEqual(a,sampleWeights(rows,rng(seed)))
  assert.equal([...a.values()].reduce((s,v)=>s+v,0),80)
  assert.ok([...a.values()].some(v=>v===0))
  const p=basis(rng(seed),3)
  assert.deepEqual(p,basis(rng(seed),3))
  const u=features(vec(-1),[[1,2,3,1,1,1,1]])
  const v=features(vec(0),[[1,2,3,1,1,1,1]])
  const w=features(vec(1),[[1,2,3,1,1,1,1]])
  assert.ok(Math.abs(u[width]+w[width]-2*v[width])>.1)
})

test('Lower triangle solver and conservative selection penalize model disagreement',()=>{
  const [u,v]=solve([[4,0],[2,3]],[6,5])
  near(u,1);near(v,1)
  const m=validate(model([.5,.1,-.1],[0,.1,.05]))
  const forecast=predict(m,vec(.2))
  near(forecast.mean[1],.25)
  near(forecast.sd[1],.5/Math.sqrt(2))
  assert.equal(choose(forecast,m),2)
  assert.equal(choose(forecast,{risk:0,margin:0}),1)
  assert.equal(choose(forecast,{risk:1,margin:.15}),0)
  assert.throws(()=>validate({...m,members:[m.members[0]]}))
  assert.throws(()=>validate({...m,risk:-1}))
  assert.throws(()=>predict(m,[0]))
})

test('Cross-fitting excludes the complete held block and both seats even if outcomes change',()=>{
  const original=crossfit({seed},rows,opts)
  const edited=rows.map(q=>[1,4].includes(fold({seed},q.seed))?{...q,trial:-q.trial}:q)
  const alt=crossfit({seed},edited,opts)
  assert.equal(original.length,128)
  let differs=false
  for(const [i,item] of original.entries()){
    const k=fold({seed},item.row.seed)
    assert.notEqual(k,4)
    if(k===1)assert.deepEqual(item.forecast,alt[i].forecast)
    else if(Math.abs(item.forecast.mean[1]-alt[i].forecast.mean[1])>.0001)differs=true
  }
  assert.ok(differs)
})

test('Doubly robust estimator recovers the fixed action gain under balanced logging',()=>{
  const items=rows.slice(0,150).map(({seed,seat},i)=>({
    row:{seed,seat,x:vec(0),code:1+i%3,trial:i%3===0?1:-1,base:0},
    forecast:{mean:[0,.2,-.2,-.2]}
  }))
  const stats=estimate(items,()=>1,seed)
  near(stats.dr.mean,.5)
  near(stats.ips,.5)
  near(stats.direct,.2)
  assert.equal(stats.matches,50)
  assert.equal(estimate(items,()=>0,seed).dr.mean,0)
})

test('Fitted responses are reproducible, bounded and can express nonlinear gains',()=>{
  const data=Array.from({length:240},(_,i)=>[0,1].map(seat=>{
    const r=example(i,seat)
    r.trial=Math.abs(r.x[1])>.6?1:-1
    return r
  })).flat()
  const params={...opts,penalty:.05,hidden:36,members:6}
  const a=ensemble(data,params)
  assert.deepEqual(a,ensemble(data,params))
  for(const v of [-1,1]){
    const f=predict(a,vec(v)),middle=predict(a,vec(0))
    assert.ok(f.mean.every(x=>Math.abs(x)<=1))
    assert.ok(f.mean[1]>middle.mean[1])
  }
})

test('Matched executor exactly reproduces each frozen Contact option',()=>{
  const {response,...base}=pilot
  for(const code of [0,1,2,3]){
    const fixed=model([1,2,3].map(k=>k===code?.5:0))
    const opts={start:response.start,collect:true}
    const run=w=>duel(job(w,c.train.Tidal,1240910000,0,'standard',240))
    const a=run({...base,response:{...opts,model:fixed}})
    const b=run({...base,contact:{...opts,code}})
    assert.equal(a.sample.code,code)
    assert.ok(a.sample.x)
    assert.deepEqual(a,b)
  }
})

test('Fresh comparisons reject mismatched controls, divergent equal actions or reused training seeds',()=>{
  const result={hash:signature(c),model:pilot,ridge:read('season7/contact/local.json').contact,fixed:2}
  const spec=packet(c,result,1249800000,1)
  const plan=schedule(spec)
  assert.equal(new Set(plan.map(q=>q.seed)).size,32)
  assert.throws(()=>schedule({...spec,seed:seed}))
  const base=plan.flatMap(g=>[0,1].map(seat=>({...g,seat,result:0,ticks:81,hp:[178,178],timeout:true})))
  const copy=()=>base.map(g=>({...g,sample:{at:null,code:0,frames:81,changed:0}}))
  const records={Intercept:base,Fixed:copy(),Ridge:copy(),Response:copy(),Greedy:copy()}
  const stats=analyze(spec,records)
  assert.equal(stats.Response.vsFixed.mean,0)
  records.Response[1].hp=[180,170]
  assert.throws(()=>analyze(spec,records))
})
