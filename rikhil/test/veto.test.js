import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {duel} from '../season6/duel.js'
import {duelWorker} from '../sim/episode.js'
import {createAgent} from '../season4/agents.js'
import {job} from '../season7/league.js'
import {features,predict,width} from '../season7/veto/index.js'
import {fit,gain} from '../season7/veto/learn.js'
import {instrument} from '../season7/veto/view.js'

const ribbon=read('season7/swell/ribbon.json')
const {ripple,swell,...base}=ribbon
const policy=q=>({...base,veto:{ripple,swell,...q}})
const seed=942900000
const config={seed,pilot:policy({}),ridge:.5,trees:32,threshold:.02,shrink:.01,risk:.25,penalty:1.4}

test('Paired regression learns signs from outcomes and observed features only',()=>{
  const rows=Array.from({length:200},(_,i)=>{
    const x=Array(width).fill(0)
    x[0]=1;x[3]=i%2?1:-1
    return {seed:seed+(i>>1),x,keep:0,veto:x[3]}
  })
  const best=fit(config,rows)
  assert.ok(predict(best.veto.model,rows[0].x,.35)<-.5)
  assert.ok(predict(best.veto.model,rows[1].x,.35)>.4)
  assert.equal(gain(rows[0],1.4),-.7)
  assert.equal(gain(rows[1],1.4),.5)
  assert.deepEqual(fit(config,rows.map(r=>({...r,seat:1,enemy:'hidden',mode:'other',hp:[1,55],t:1}))),best)
  assert.throws(()=>fit(config,[{x:[],keep:0,veto:1}]),/Malformed/)
})

test('Declining every veto preserves Ribbon in all cadence regimes',()=>{
  for(const [i,mode] of ['standard','arrival','lag'].entries()){
    const run=w=>duel({...job(w,base,seed+i,0,mode,365),stride:17})
    assert.deepEqual(run(policy({constant:false})),run(ribbon))
  }
})

test('Counterfactual pairs reach the identical observed decision and differ only in intervention',()=>{
  for(const [i,mode] of ['standard','arrival','lag'].entries()){
    const run=constant=>duel(job(policy({target:0,collect:true,constant}),base,seed+i,0,mode,1200))
    const a=run(false),b=run(true)
    assert.equal(a.decisions?.length,1,mode)
    assert.equal(b.decisions?.length,1)
    const d=a.decisions[0]
    assert.equal(d.x.length,width)
    assert.ok(d.x.every(Number.isFinite))
    assert.equal(d.kind,['full','stable','jitter'][i])
    assert.deepEqual(b.decisions[0],{...d,veto:true})
    assert.equal(d.veto,false)
  }
})

test('One veto keeps the pilot aim, borrows Summit movement only briefly and ignores duplicate frames',()=>{
  const sim=duelWorker()({seed,side:3000},'center',[base.build,base.build])
  const w=policy({constant:true,collect:true,limit:1,duration:10})
  const a=createAgent(w,3000),b=createAgent(w,3000),rival=createAgent(base,3000)
  const view=instrument(w,3000,createAgent(base,3000))
  let [f,g]=sim.observe(),start=-Infinity,changes=0,decisions=0
  for(let i=0;i<420&&f.alive&&g.alive;i++){
    const q=view(f),x=a(f),copy={...structuredClone(f),tick:f.tick+5512}
    assert.deepEqual(b(copy),x)
    const event=a.pull()
    assert.deepEqual(b.pull(),event)
    assert.deepEqual(b(copy),x)
    assert.equal(b.pull(),undefined)
    if(event){
      decisions++;start=q.t
      assert.equal(event.veto,true)
      assert.equal(features(q,f,Infinity,0).length,width)
    }
    assert.equal(x.aimX,q.action.aimX)
    assert.equal(x.aimY,q.action.aimY)
    if(q.t>=start+10)assert.deepEqual(x,q.action)
    if(x.dx!==q.action.dx||x.dy!==q.action.dy){
      changes++
      assert.equal(x.dx,q.base.dx)
      assert.equal(x.dy,q.base.dy)
    }
    ;[f,g]=sim.step([x,rival(g)])
  }
  assert.equal(decisions,1)
  assert.ok(changes>0&&changes<=10)
})

test('A sampled-only checkpoint cannot change ordinary or irregular camera games',()=>{
  for(const [i,mode] of ['standard','lag'].entries()){
    const run=w=>duel({...job(w,base,seed+i+100,0,mode,275),stride:33})
    assert.deepEqual(run(policy({constant:true,enabled:['stable'],collect:true})),run(ribbon))
  }
})

test('The saved paired labels refit the local checkpoint and reproduce the complete comparison',async()=>{
  const {analyze}=await import('../season7/veto/report.js')
  const local=read('season7/veto/local.json')
  const training=read('season7/veto/labels.json')
  const results=read('season7/veto/outcomes.json')
  const {model,risk,threshold,...params}=local.veto
  const c={...config,seed:results.seed,pilot:policy(params),risk,threshold,ridge:10,shrink:.035}
  assert.deepEqual(fit(c,training),local)
  assert.equal(training.length+results.skipped,results.done*2)
  assert.ok(training.every(q=>q.seed<results.hold&&q.seed>=results.seed))
  assert.equal(results.usage.jobs,480)
  const q=analyze(results).all
  assert.deepEqual(q.Learned.delta.table,[[49,7,9],[6,15,5],[14,5,10]])
  assert.equal(q.Learned.active,111)
  assert.equal(q.Learned.delta.points.mean,.0375)
  assert.equal(q.vsForced.points.mean,-.025)
  const game=results.games[0]
  const r=duel(job(local,base,results.hold,0,game[0],1500))
  assert.equal(game[1],'Summit')
  assert.equal(r.result,game[3][0])
})

test('Fresh native panels are disjoint and their two-seat records reconstruct the full comparison',async()=>{
  const {analyze}=await import('../season7/swell/report.js')
  const {expand}=await import('../season7/ripple/report.js')
  const seen=new Set()
  for(const file of ['native-results','native-large']){
    const data=read('season7/veto/'+file+'.json')
    const r=analyze(data,'Learned').native
    assert.equal(data.limit,2250)
    assert.equal(data.usage.jobs,3*2*data.n*data.tasks.length)
    for(const q of data.tasks)for(let i=0;i<data.n;i++){
      assert.ok(!seen.has(q.seed+i))
      seen.add(q.seed+i)
    }
    const scores=id=>expand(data,id).reduce((a,v)=>a+(v.result+1)/2,0)
    assert.equal(r.Ribbon.comparison.points.starts,data.n*4)
    assert.equal(r.Ribbon.comparison.points.mean,(scores('Learned')-scores('Ribbon'))/(8*data.n))
  }
  assert.equal(seen.size,120)
})
