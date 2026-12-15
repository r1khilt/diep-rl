import test from 'node:test'
import assert from 'node:assert/strict'
import {actions,inputs,network,createOracle} from '../season7/oracle/index.js'
import {sample,compare,fit} from '../season7/oracle/learn.js'
import {fitQ,transition,tdTarget,residual} from '../season7/oracle/q.js'
import {layout,workspace,forward,init} from '../season4/net.js'
import {rng} from '../sim/engine.js'
import {duel} from '../season6/duel.js'
import {job,opponents} from '../season7/league.js'
import {build} from '../season7/builds.js'

const kit=build(12,[1,7,7,7,7,1,3,0])
const core={pilot:{gap:460,orbit:.4},guide:{}}
const policy=extra=>({build:kit,oracle:{core,delay:2,stride:12,...extra}})
const seed=499900010
const q={damage:.25,gamma:.97,timeUnit:40,threshold:.02,mc:.3,temperature:.17,sweeps:2,epochs:2}

test('Oracle without learned advantages exactly reproduces its base pilot',()=>{
  for(const condition of ['standard','lag']){
    const play=p=>duel(job(p,opponents.Overlord,seed,1,condition,90))
    assert.deepEqual(play(policy({})),play({build:kit,...core}))
  }
  assert.equal(createOracle(policy({}),3000).pull,undefined)
  assert.throws(()=>createOracle(policy({ensemble:[[1,2,3]]}),3000),/weights/)
})

test('All Oracle options share the reference prefix and yield legal simulator actions',()=>{
  const play=extra=>duel(job(policy({collect:true,...extra}),opponents.Overlord,seed,0,'standard',72))
  const base=play({}),group=sample(base,1,8,rng(seed))[1]
  assert.equal(group.obs.length,inputs)
  assert.equal(group.choices.length,actions.length-1)
  const alternatives=group.choices.map(code=>play({branch:{index:group.i,code}}))
  for(const [i,other] of alternatives.entries()){
    assert.deepEqual(other.decisions[0],base.decisions[0])
    assert.deepEqual(other.decisions[1],{...base.decisions[1],code:group.choices[i]})
  }
  const matched=()=>compare(group,base,alternatives,[policy({}),opponents.Overlord],{health:.1,early:.1,horizon:24})
  assert.ok(matched().target.every(Number.isFinite))
  alternatives[0].decisions[group.i].obs[3]++
  assert.throws(matched,/Divergent replay/)
})

test('Repeated and missing frames do not produce extra option reports',()=>{
  const act=createOracle(policy({collect:true,delay:0}),3000)
  const frame={tick:10,alive:true,healthFraction:1,entities:[{x:200,y:10,radius:31,sides:1,color:15}],gridX:0,gridY:0}
  assert.deepEqual(act(null),{})
  const a=act(frame)
  assert.equal(act.pull().index,0)
  assert.deepEqual(act(frame),a)
  assert.equal(act.pull(),undefined)
  act({...frame,tick:60,entities:[]})
  assert.equal(act.pull(),undefined)
  act({...frame,tick:61})
  assert.equal(act.pull().index,1)
})

test('Double Q selects and evaluates with separate critics and never bootstraps a terminal action',()=>{
  const obs=Array(inputs).fill(0)
  const game={decisions:[{t:0,code:0,hp:[198,198],obs},{t:80,code:2,hp:[99,198],obs}],result:1,hp:[99,0]}
  const tr=transition(game,0,[policy({}),policy({})],q)
  const terminal=transition(game,1,[policy({}),policy({})],q)
  assert.equal(tr.reward,-.125)
  assert.equal(tr.discount,q.gamma**2)
  assert.equal(terminal.reward,.75)
  assert.equal(tr.mc,-.125+q.gamma**2*.75)
  const L=layout(inputs,4,actions.length),w=workspace(L),a=new Float32Array(L.size),b=a.slice()
  a[L.bp+1]=.5
  b[L.bp+2]=.75
  b[L.bp+1]=.125
  b[L.bp+8]=.25
  assert.equal(tdTarget(terminal,L,a,b,w,q),.75)
  assert.equal(tdTarget(tr,L,a,b,w,{...q,mc:0}),-.125+q.gamma**2*.375)
  assert.equal(tdTarget(tr,L,null,null,w,q),tr.mc)
})

test('Deployment removes the value head and preserves distilled log odds',()=>{
  const L=layout(inputs,12,actions.length),R=network(12)
  const w=workspace(L),v=workspace(R),random=rng(seed),theta=init(L,random)
  const obs=Array.from({length:inputs},random)
  forward(L,theta,obs,0,w)
  for(const student of [false,true]){
    forward(R,residual(L,theta,student),obs,0,v)
    for(let i=0;i<R.actions;i++)assert.ok(Math.abs(v.logits[i]-w.logits[i]+(student?w.logits.at(-1):0))<1e-5)
  }
})

test('Paired regression, Double Q and soft imitation learn a known conditional preference',()=>{
  const rows=Array.from({length:192},(_,i)=>{
    const x=i%2?1:-1
    const obs=Array(inputs).fill(0)
    obs[0]=x
    const transitions=[0,x*.65,-x*.65].map((reward,code)=>({reward,code}))
    const target=[x*.65,-x*.65,...Array(6).fill(NaN)]
    return {obs,transitions,target}
  })
  const spec={q:{...q,epochs:9},hidden:12,members:2,epochs:18,rate:.01}
  const {critics,student}=fitQ(rows,spec,rng(seed)),{ensemble}=fit(rows,spec,rng(seed))
  const L=network(spec.hidden),w=workspace(L)
  for(const family of [critics,student,ensemble])for(const net of family){
    for(const r of rows.slice(0,2)){
      forward(L,net,r.obs,0,w)
      assert.ok((w.logits[0]-w.logits[1])*r.obs[0]>.1)
    }
  }
})
