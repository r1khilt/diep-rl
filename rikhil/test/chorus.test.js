import test from 'node:test'
import assert from 'node:assert/strict'
import {createAgent} from '../season4/agents.js'
import {read} from '../season6/common.js'
import {compile} from '../season7/memory/network.js'
import {choice,opening,names,warm,stride,width} from '../season7/chorus/index.js'
import {teachers,student,schedule,train,held,modes} from '../season7/chorus/recipe.js'
import {game} from '../season7/chorus/arena.js'
import {analyze} from '../season7/chorus/report.js'

function force(code){
  const zero=n=>Array(n).fill(0)
  const w={'stem.weight':zero(4*width),'ff.weight':zero(16),'policy.weight':zero(44),
    'policy.bias':zero(11),'critic.weight':zero(4)}
  w['policy.bias'][code]=1
  w['policy.bias'][10]=12
  return {weights:w,hidden:4,stride}
}
function capture(){
  const frames=[]
  const row={seed:930800000,condition:'standard',enemy:'Sparrow',seat:0}
  game(row,teachers[0],220,f=>frames.push(f))
  return frames
}

test('Matched schedules cover the full training grid and disjoint validation starts',()=>{
  const jobs=schedule(930000000,18)
  assert.equal(jobs.length,36)
  for(const enemy of Object.keys(train))for(const condition of modes){
    const pair=jobs.filter(g=>g.enemy===enemy&&g.condition===condition)
    assert.deepEqual(pair.map(g=>g.seat),[0,1])
    assert.equal(pair[0].seed,pair[1].seed)
  }
  const n=Object.keys(train).length+Object.keys(held).length
  for(const independent of [true,false]){
    const evals=schedule(931000000,3,true,independent)
    assert.equal(evals.length,6*n)
    assert.equal(new Set(evals.map(g=>g.seed)).size,independent?3*n:3)
    assert.ok(evals.every(g=>g.seed>jobs.at(-1).seed))
  }
  assert.throws(()=>schedule(929999999,3))
  assert.throws(()=>schedule(939999990,3,true,true))
  assert.throws(()=>schedule(930000000,2,false,true))
})

test('The encoder reads geometry alone and stops at frame 64',()=>{
  const a=opening(3000),b=opening(3000)
  let seen=0
  for(let tick=0;tick<90;tick++){
    const f={tick,gridX:44,gridY:19,entities:[
      {color:15,sides:1,radius:34,x:370+tick,y:10},
      {color:15,sides:1,radius:10,x:290+tick,y:30},
      {color:15,sides:1,radius:14,x:264+tick,y:4}]}
    const x=a(f),y=b({...f,tick:tick+550,enemy:'Helm',seed:1234,seat:1,
      get healthFraction(){throw Error('HUD read')},get hp(){throw Error('HP read')}})
    assert.deepEqual(x,y)
    if(tick>warm||tick%stride){assert.equal(x,undefined);continue}
    seen++
    assert.equal(x.length,width)
    assert.ok(x.every(v=>Number.isFinite(v)&&Math.abs(v)<=2))
    assert.equal(x[0],1)
  }
  assert.equal(seen,9)
})

test('All five forced routes reproduce warmed standalone teachers command for command',()=>{
  assert.deepEqual(teachers[3],read('season7/ripple/helm.json'))
  assert.deepEqual(teachers[0],read('models/summit.json'))
  const frames=capture()
  assert.ok(frames.length>100)
  for(const [code,p] of teachers.entries()){
    const direct=createAgent(p,3000),gate=createAgent(student(force(code),true),3000)
    for(const f of frames){
      const a=gate(f)
      assert.equal(gate(f),a)
      assert.deepEqual(a,direct(f))
    }
    const {selected,changed,steps}=gate.sample()
    assert.equal(selected,code)
    assert.equal(steps,9)
    if(!code)assert.equal(changed,0)
    if(code===3)assert.ok(changed>0)
  }
})

test('Dropped opening frame locks Summit and ignores all subsequent logits',()=>{
  const gate=createAgent(student(force(3),true),3000),direct=createAgent(teachers[0],3000)
  for(const [i,f] of capture().entries())if(i!==30)assert.deepEqual(gate(f),direct(f))
  assert.equal(gate.sample().selected,0)
  assert.equal(gate.sample().changed,0)
  assert.equal(gate.sample().steps,4)
})

test('Unused logits cannot win and a tactic cannot start before the commitment',()=>{
  const net=force(2),p=student(net)
  assert.equal(choice(compile(net)(new Float32Array(width)).logits),2)
  assert.equal(choice(new Float32Array(11)),0)
  p.chorus.ripple={warm}
  assert.throws(()=>createAgent(p,3000),/Invalid Chorus/)
})

test('Paired scoring rejects a mislabeled selection, truncated results, or a changed game count',()=>{
  const panel={seed:930400000,starts:3,limit:1500,independent:true}
  const n=schedule(panel.seed,panel.starts,true,true).length
  const outcomes=Object.fromEntries(names.map((k,i)=>[k,Array.from({length:n},()=>i===3?[1,777,0]:[0,1500,1])]))
  for(const k of ['Chorus','Unbiased','LastFrame'])
    outcomes[k]=Array.from({length:n},()=>[1,777,0,3,457,777,9])
  const training={fixed:'Helm',teachers:Object.fromEntries(names.map(k=>[k,{points:k==='Helm'?1:0.5}]))}
  const data={panel,training,outcomes,usage:{jobs:8*n,ticks:n*4*(1500+777)}}
  const {versus,report}=analyze(data)
  assert.equal(versus.Summit.points.mean,.5)
  assert.equal(versus.Helm.points.mean,0)
  assert.equal(versus.Helm.points.starts,27)
  assert.equal(report.Chorus.command.selected.Helm,n)
  assert.equal(report.Chorus.command.rate,457/777)
  data.usage.jobs++
  assert.throws(()=>analyze(data))
  data.usage.jobs--
  outcomes.Chorus[0][3]=0
  assert.throws(()=>analyze(data))
  outcomes.Chorus[0][3]=3
  outcomes.Unbiased.pop()
  assert.throws(()=>analyze(data))
})

test('Saved pilot and ablations reconstruct the fit digest and the entire scorecard',async()=>{
  const {digest}=await import('../season7/chorus/arena.js')
  const archive=read('season7/chorus/results.json'),local=read('season7/chorus/local.json')
  assert.deepEqual(local,student(local.chorus.network))
  const models={Chorus:local.chorus.network,...archive.ablations}
  assert.equal(archive.panel.fit,digest({...archive.training,models}))
  const {top,report,versus,byRoster}=archive
  assert.deepEqual(analyze(archive),{top,report,versus,byRoster})
  assert.equal(archive.usage.jobs,432)
  assert.equal(archive.training.usage.jobs,360)
  const framesForCheck=capture()
  for(const [id,net] of Object.entries(models)){
    assert.ok(archive.training.diagnostics[id].parity<2e-6)
    const direct=createAgent(student(net,true),3000),compiled=compile(net),encode=opening(3000)
    let selected
    for(const f of framesForCheck){
      direct(f)
      const x=encode(f)
      if(x)selected=choice(compiled(x).logits)
    }
    assert.equal(direct.sample().selected,selected)
  }
})
