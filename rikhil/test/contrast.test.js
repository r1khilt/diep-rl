import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {warm,width,scale} from '../season7/parallax/index.js'
import {spec} from '../season7/contrast/config.js'
import {center,choose,createContrast,compile,horizon} from '../season7/contrast/index.js'
import {schedule,group,checkPrefix,signature} from '../season7/contrast/shard.js'
import {analyze,plan,bundled} from '../season7/contrast/evaluate.js'

const sample=read('season7/contrast/paired.json')
const frame=tick=>({tick,alive:true,gridX:5,gridY:0,stats:[],entities:[
  {color:15,sides:1,radius:34,x:395,y:0},
  {color:15,sides:1,radius:14,x:315,y:0},
  ...[-30,30].map(y=>({color:15,sides:1,radius:10,x:360,y}))]})
const noHUD=f=>({...f,get healthFraction(){throw Error('Health leak')},
  get seed(){throw Error('Seed leak')},get enemy(){throw Error('Enemy leak')},get result(){throw Error('Outcome leak')}})

test('Centering removes common difficulty and leaves paired differences intact',()=>{
  const y=[-1,2,4,2,-2],score=center(y)
  assert.ok(Math.abs(score.reduce((s,v)=>s+v,0))<1e-12)
  const shifted=center(y.map(x=>x+40))
  score.forEach((v,k)=>{
    assert.ok(Math.abs(shifted[k]-v)<1e-12)
    assert.equal(v-score[0],y[k]-y[0])
  })
  assert.equal(choose(score),2)
  assert.equal(choose(score,5),0)
  assert.equal(choose([1,1,0,1,1]),0)
})

test('No peeking and exactly sixteen ticks of intervention per forty-eight ticks',()=>{
  const base={dx:1,dy:-1,aimX:.4,aimY:0,fire:true}
  let calls=0
  const bot=createContrast({...spec.pilot,contrast:{collect:true}},3000,()=>base,(...args)=>{
    assert.equal(args.length,1)
    assert.ok(args[0] instanceof Int8Array)
    assert.equal(args[0].length,width)
    assert.equal(args[0][0],scale)
    calls++
    return 1
  })
  for(let t=0;t<warm+horizon*2;t++){
    const f=noHUD(frame(t)),a=bot(f)
    assert.equal(bot(f),a)
    if(t<warm||(t-warm)%horizon>=16)assert.equal(a,base)
    else{
      assert.notEqual(a.aimY,base.aimY)
      assert.deepEqual([a.dx,a.dy,a.fire],[base.dx,base.dy,base.fire])
    }
  }
  assert.equal(calls,2)
  assert.equal(bot.sample().changed,32)
})

test('The replay checker rejects either changed camera or earlier command and allows only the fork',()=>{
  const f=[frame(0),frame(0)],commands=[{dx:1},{dx:-1}],saved={f,commands}
  checkPrefix(saved,structuredClone(f),structuredClone(commands),0,false)
  for(const seat of [0,1]){
    const altered=structuredClone(f)
    altered[seat].entities[1].x++
    assert.throws(()=>checkPrefix(saved,altered,commands,0,true),/prefix/)
    const next=structuredClone(commands)
    next[seat].dx=0
    assert.throws(()=>checkPrefix(saved,f,next,0,false),/prefix/)
    if(!seat)checkPrefix(saved,f,next,0,true)
    else assert.throws(()=>checkPrefix(saved,f,next,0,true),/prefix/)
  }
})

test('Packed pilot reconstructs all accounting and a complete five-way simulation',()=>{
  const {rows,n,start,usage}=sample
  assert.equal(sample.hash,signature(spec))
  const scheduleRows=schedule(spec,start,n)
  const sum=k=>rows.reduce((s,r)=>s+r[k],0)
  assert.equal(sum('ticks'),usage.ticks)
  assert.equal(sum('games'),usage.jobs)
  assert.equal(sum('verified'),usage.verified)
  assert.equal(rows.filter(r=>r.x).length,usage.matched)
  const i=rows.findIndex(r=>r.x)
  const q=scheduleRows[i],g=group(spec,q)
  assert.deepEqual({...q,...g},rows[i])
  assert.equal(g.verified,(g.at+1)*4)
  assert.equal(g.games,5)
  assert.equal(g.outcomes.length,5)
})

test('Opponent and seat balance persists across shards and evaluation seeds are disjoint',()=>{
  const jobs=schedule(spec,6000,60)
  assert.deepEqual(jobs,[...schedule(spec,6000,13),...schedule(spec,6013,47)])
  for(const k of Object.keys({...spec.train,...spec.held}))for(const mode of spec.modes)
    assert.deepEqual(jobs.filter(g=>g.enemy===k&&g.condition===mode).map(g=>g.seat),[0,1])
  assert.throws(()=>schedule(spec,1999999,2))
  assert.throws(()=>plan(971999999,1))
  assert.throws(()=>plan(973999990,1))
  assert.equal(new Set(plan(972000000,1).map(g=>g.seed)).size,30)
})

test('Saved conditional scores are centered and the offline head sees only its signed inputs',()=>{
  const {contrast,...base}=read('season7/contrast/local.json')
  assert.deepEqual(base,spec.pilot)
  const value=compile(contrast.model)
  for(const {x} of sample.rows)if(x){
    const v=value(Int8Array.from(x))
    assert.equal(v.length,5)
    assert.ok(Math.abs(v.reduce((s,q)=>s+q,0))<1e-5)
    const before=choose(v,contrast.margin)
    assert.equal(before,choose(value(x),contrast.margin))
  }
  const f=frame(0),act=createContrast({...base,contrast},3000,()=>({fire:true,dx:0,dy:1,aimX:.6,aimY:0}))
  for(let t=0;t<=warm+16;t++)assert.ok(act(noHUD({...f,tick:t})).fire)
  assert.equal(typeof createAgent({...base,contrast},3000),'function')
})

test('Saved scoring checks constant selection, intervention counts and paired uncertainty',()=>{
  const q=read('season7/contrast/results.json')
  assert.deepEqual(bundled().training,q.training)
  assert.deepEqual(analyze(q),q.reports)
  const {Contrast,Fixed}=q.reports
  assert.equal(q.training.splits.fit.n+q.training.splits.fresh.n+q.training.splits.held.n,sample.usage.matched)
  assert.equal(q.training.usage.verified,sample.usage.verified)
  assert.equal(Contrast.interventions,Contrast.decisions-Contrast.counts[0])
  assert.equal(Fixed.interventions,Fixed.decisions)
  assert.equal(Contrast.vsPilot.points.starts,30)
  assert.equal(Contrast.vsFixed.points.starts,30)
  assert.ok(q.training.parity<2e-6)
  q.training.bestNonzero=2
  assert.throws(()=>analyze(q))
})
