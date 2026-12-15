import test from 'node:test'
import assert from 'node:assert/strict'
import {resolve,track,forecast,horizon} from '../season7/ripple/lanes.js'
import {defaults,corridor,slit} from '../season7/ripple/index.js'
import {variants, Summit} from '../season7/ripple/variants.js'
import {createAgent} from '../season4/agents.js'
import {duelWorker} from '../sim/episode.js'
import {duel} from '../season6/duel.js'
import {job} from '../season7/league.js'
import {preset,legal} from '../season7/builds.js'

const seed=909900000
const round=(ally,ax,u,ay=0,r=14)=>({ally,ax,ay,u,v:0,r,left:r===14?1:.6,power:r===14?1:.6})
const target={rx:300,ry:0,ux:0,uy:0,vx:0,vy:0,t:0,group:0,d:300}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b)

test('Capacity is spent once and a central pellet can survive a wing collision',()=>{
  const center=round(true,0,18),wing=round(false,100,-18,0,10)
  near(resolve(center,wing),.336)
  near(resolve(center,wing),.264)
  near(center.left,.4)
  near(wing.left,0)
  const spare=round(true,0,18)
  assert.equal(resolve(wing,spare),0)
  assert.equal(spare.left,1)
})

test('A single overlap discounts the incoming shot from the contact time onward',()=>{
  const blocked=forecast([round(true,40,18),round(false,220,-18)])
  const clear=forecast([round(true,40,18,29),round(false,220,-18)])
  const q=blocked.foes[0]
  near(q.bank[4],1)
  near(q.bank[5],.44)
  near(q.bank[horizon],.44)
  near(clear.foes[0].bank[horizon],1)
  const score=field=>corridor(target,field,defaults,6)
  assert.ok(score(blocked).risk[4]<score(clear).risk[4])
  assert.ok(score(blocked).threat<score(clear).threat)
  near(q.carry,1)
})

test('Aiming changes only on a covered release and leaves the basic command intact',()=>{
  const a={dx:1,dy:-1,aimX:.55,aimY:0,fire:true},p={...defaults,aim:1}
  const {foes}=forecast([round(false,335,-18,14)])
  assert.equal(slit(target,a,[],p),a)
  assert.equal(slit({...target,t:1},a,foes,p),a)
  const b=slit(target,a,foes,p)
  assert.ok(b.aimY<0)
  assert.equal(b.dx,a.dx)
  assert.equal(b.dy,a.dy)
  assert.equal(a.aimY,0)
})

test('Camera tracks compensate for self motion, exclude growing rounds and permit one match per pellet',()=>{
  const frame=(gridX,...xs)=>({gridX,gridY:5,entities:xs.map(x=>({x,y:10,radius:10,sides:1,color:2}))})
  const a=track(frame(10,100),[])
  const f=frame(15,125,126,200)
  f.entities[2].radius=11
  const b=track(f,a)
  assert.deepEqual(b.map(q=>q.u),[30,0])
})

test('The fan gate keeps Summit on delayed input and other legal classes',()=>{
  const play=policy=>duel({...job(policy,variants.Kestrel,seed,0,'lag',190),stride:10})
  assert.deepEqual(play(variants.Splice),play(Summit))
  assert.throws(()=>createAgent({...variants.Splice,build:preset(42)},3000),/Summit/)
  const make=duelWorker()
  for(const id of legal.filter(k=>k!==42)){
    const enemy={build:preset(id),pilot:{}}
    const sim=make({side:3000,seed:seed+100+id},'center',[Summit.build,enemy.build])
    const plain=createAgent(Summit,3000),act=createAgent(variants.Splice,3000),rival=createAgent(enemy,3000)
    let [f,g]=sim.observe()
    for(let i=0;i<120&&f.alive&&g.alive;i++){
      const a=act(f)
      assert.deepEqual(a,plain(f),'Different command against '+id)
      ;[f,g]=sim.step([a,rival(g)])
    }
  }
})

test('Fresh frames activate the forecast, repeated frames and shifted ticks preserve actions',()=>{
  const sim=duelWorker()({seed:seed+9,side:3000},'center',[Summit.build,Summit.build])
  const policy={...Summit,ripple:{collect:true,aim:1}}
  const a=createAgent(policy,3000),b=createAgent(policy,3000),rival=createAgent(Summit,3000)
  let [f,g]=sim.observe(),samples=0,burst=0,steered=0
  for(let i=0;i<480&&f.alive&&g.alive;i++){
    const action=a(f),copy={...structuredClone(f),tick:f.tick+716}
    assert.deepEqual(b(copy),action)
    const q=a.pull()
    assert.deepEqual(b.pull(),q)
    if(q){
      samples++
      burst+=Number(q.burst>0)
      steered+=Number(q.aim)
      assert.ok([q.pressure,q.threat,q.next].every(Number.isFinite))
    }
    assert.deepEqual(b(copy),action)
    assert.equal(b.pull(),undefined)
    ;[f,g]=sim.step([action,rival(g)])
  }
  assert.ok(samples>10)
  assert.ok(burst>0)
  assert.ok(steered>0)
})

test('Saved Helm restores the frozen Summit wrapper and differs from Blind only in contact spending',async()=>{
  const {read}=await import('../season6/common.js')
  const helm=read('season7/ripple/helm.json')
  assert.deepEqual(helm,variants.Helm)
  const {ripple,...rest}=helm
  assert.deepEqual(rest,Summit)
  assert.deepEqual({...rest,ripple:{...ripple,rate:0}},variants.Blind)
})

test('The compact record preserves each paired seat and checks the first game against the saved pilot',async()=>{
  const {read}=await import('../season6/common.js')
  const {report,expand,compact}=await import('../season7/ripple/report.js')
  const fixture=read('season7/ripple/confirmation.json')
  const summary=report(fixture)
  const records={}
  for(const name of ['Kestrel','Duelist','Blind','Helm']){
    const rows=records[name]=expand(fixture,name)
    assert.equal(rows.length,72)
    assert.equal(new Set(rows.map(g=>g.seed)).size,36)
    const g=rows[0]
    const candidate=name==='Helm'?read('season7/ripple/helm.json'):variants[name]
    const replay=duel(job(candidate,variants[g.enemy],g.seed,g.seat,g.condition))
    assert.equal(replay.result,g.result)
    if(name!=='Helm'){
      const baseline=summary.scores[name],target=summary.scores.Helm
      const q=summary.comparisons[name]
      assert.equal(q.points.starts,36)
      near(q.points.mean,(target[0]-target[1]-baseline[0]+baseline[1])/144)
      near(q.losses.mean,(target[1]-baseline[1])/72)
    }
  }
  assert.deepEqual(compact({...fixture,records}),fixture)
  records.Helm[0].seat=1
  assert.throws(()=>compact({...fixture,records}))
})

test('Transfer adds two disjoint modes and includes a replayable seat pair per rival',async()=>{
  const {read}=await import('../season6/common.js')
  const {expand,report}=await import('../season7/ripple/report.js')
  const file=read('season7/ripple/transfer.json'),q=report(file)
  const rows=expand(file,'Helm')
  assert.equal(rows.length,72)
  assert.deepEqual([...new Set(rows.map(g=>g.condition))],['open','physics'])
  assert.deepEqual(q.scores,{Helm:[43,8,21],Duelist:[32,16,24],Kestrel:[17,6,49]})
  near(q.comparisons.Kestrel.points.mean,1/6)
  for(const [i,g] of rows.entries()){
    assert.equal(g.seat,i%2)
    assert.equal(g.seed,rows[i&~1].seed)
    assert.ok(g.seed>=900150000)
  }
  const g=rows.at(-1)
  assert.equal(duel(job(variants.Helm,variants[g.enemy],g.seed,g.seat,g.condition)).result,g.result)
})
