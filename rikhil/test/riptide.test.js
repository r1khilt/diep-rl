import {test} from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {stress} from '../season7/transfer/stress.js'
import {profiles} from '../season7/lee/panel.js'
import {manifest,plan} from '../season7/riptide/evaluate.js'
import {path,report,target} from '../season7/riptide/report.js'
import {createAim} from '../season7/riptide/aim.js'
import {options,Squall} from '../season7/riptide/screen.js'
import '../season7/riptide/move/move.test.js'
import '../season7/riptide/stream/stream.test.js'
import '../season7/riptide/factory/gate.test.js'
import {candidate,review} from '../season7/riptide/freeze.js'
import {choices} from '../season7/riptide/pair.js'
import {hash} from '../season7/population/population.js'
import {jobs as followUp,summarize} from '../season7/riptide/transfer.js'

test('Riptide aims at likely bearings and defers when a release is not confirmed',()=>{
  const aim=createAim(options.Guard)
  const original={dx:1,dy:0,aimX:-.5,aimY:0,fire:true}
  const s={x:0,y:0,ux:0,uy:0,vx:0,vy:0,nx:1,ny:0,rx:420,ry:0,t:58,d:420}
  const result=(state,g,action=original)=>aim({},state,{foes:[]},null,{scores:Array(9).fill(1/9)},{},6,650,action,{group:g})
  assert.equal(result(s,-1),original)
  assert.equal(result({...s,d:700},1),original)
  const quiet={...original,fire:false}
  assert.equal(result(s,0,quiet),quiet)
  assert.ok(result(s,0).aimX>.5)
  assert.ok(result({...s,vy:5},0).aimY>0)
  for(let g=0;g<=5;g++){
    const a=result({...s,uy:24,vy:2},g)
    assert.deepEqual([a.dx,a.dy,a.fire],[1,0,true])
    assert.ok(Math.abs(a.aimX)<=1&&Math.abs(a.aimY)<=1)
  }
  assert.throws(()=>createAim({spread:22}))
})

test('Riptide validates builds, including timing and movement calibration',()=>{
  const create=build=>createAgent({...Squall,build,riptide:{}},3000)
  assert.throws(()=>create({tank:42,stats:[0,7,7,7,7,3,2,1]}),/Illegal/)
  assert.throws(()=>create({tank:42,stats:[1,7,7,7,7,2,2,0]}),/Riptide/)
  assert.throws(()=>create({...Squall.build,tank:14}),/Riptide/)
  assert.equal(typeof create(Squall.build),'function')
})

test('Tenfold improvement requires 90% fewer losses and a higher score on matched slots',()=>{
  const data=(w,l)=>Array.from({length:24},(_,i)=>({seed:i>>1,seat:i%2,enemy:'a',condition:'a',result:i<w?1:i<w+l?-1:0}))
  const baseline=data(13,10)
  assert.equal(target(baseline,data(0,1)).passed,false)
  assert.equal(target(baseline,data(20,2)).passed,false)
  const win=target(baseline,data(20,1))
  assert.equal(win.passed,true)
  assert.equal(win.lossReduction,.9)
  assert.equal(win.rateDifference.mean,-9/24)
  assert.throws(()=>target(baseline,data(20,1).slice(1)),/Unmatched/)
})

test('Panel 2 pairs each seat, map and timing profile across entrants on separate evaluation starts',()=>{
  const {gauntlet,outside,direct}=plan('Riptide')
  assert.deepEqual([gauntlet.length,outside.length,direct.length],[768,256,512])
  const keys=rows=>rows.map(({rival,...game})=>game)
  for(const name of ['Jetty','Beacon']){
    const other=plan(name)
    assert.deepEqual(keys(gauntlet),keys(other.gauntlet))
    assert.deepEqual(keys(outside),keys(other.outside))
    assert.equal(direct.filter(r=>r.enemy===name).length,256)
  }
  const seeds=new Set()
  for(const block of [gauntlet,outside,direct]){
    for(let i=0;i<block.length;i+=2){
      const job=block[i]
      assert.equal(job.seat,0)
      assert.deepEqual({...job,seat:1},block[i+1])
      assert.ok(block===gauntlet?job.seed>=1904010000&&job.seed<1904020000:
        job.seed>=1902950000&&job.seed<1902970000)
      seeds.add(job.seed)
    }
  }
  assert.equal(seeds.size,192+128+256)
})

const actor=read('models/riptide.json')
test('The frozen player reconstructs from the development games with no inference weights',()=>{
  const log=read(path+'selection.json')
  assert.equal(review(log).games,2208)
  assert.deepEqual(candidate(log),actor)
  assert.deepEqual(actor.riptide.move,choices.Haze.move)
  assert.deepEqual(actor.build,Squall.build)
  assert.deepEqual(Object.keys(actor.vtrace).sort(),['constant','core','stride'])
  assert.equal(actor.vtrace.constant,21)
  assert.deepEqual(manifest('Riptide',actor),read(path+'lock.json'))
  log.pair.Haze.pop()
  assert.throws(()=>candidate(log))
})

test('The integrated bot preserves the unmodified response on fixed-delay Gale games',()=>{
  const rival=read('season7/wild/gale.json')
  const run=p=>stress({seed:1902999000,seat:1,condition:'danny',transport:profiles.fixed,policies:[p,rival]})
  assert.deepEqual(run(actor),run(Squall))
})

test('Every score and loss threshold reconstructs from the registered records',()=>{
  const records=read(path+'outcomes.json')
  const output=report(records)
  assert.deepEqual(output,read('dashboard/riptide.json'))
  assert.equal(output.games,3584)
  const {Riptide,Jetty}=output.boards.all.scores
  assert.equal(output.target.lossReduction,1-Riptide.l/Jetty.l)
  assert.equal(output.target.rateDifference.mean,(Riptide.l-Jetty.l)/384)
  assert.equal(output.target.passed,Riptide.l*10<=Jetty.l&&Riptide.score>Jetty.score)
  for(const rival of ['Jetty','Beacon']){
    const d=output.direct[rival]
    assert.equal(d.w+d.l+d.d,256)
    assert.equal(d.interval.starts,128)
    assert.equal(d.interval.mean,d.score)
    for(const [key,{scores,delta}] of Object.entries(output.boards)){
      assert.equal(delta[rival].starts,key==='outside'?128:['normal','pressure'].includes(key)?96:192)
      assert.ok(Math.abs(scores.Riptide.score-scores[rival].score-delta[rival].mean)<1e-12)
    }
  }
  const {digest,...body}=records.Riptide
  body.results.direct[0][0]=2
  assert.throws(()=>report(records),/Changed Riptide outcomes/)
  records.Riptide.digest=hash(body)
  assert.throws(()=>report(records))
})

test('The independent follow-up uses new opponents, starts and seats',()=>{
  const archive=read(path+'transfer.json')
  const result=summarize(archive)
  const old=new Set(Object.values(plan('Riptide')).flat().map(r=>hash(r.rival)))
  assert.equal(result.all.delta.starts,128)
  for(let i=0;i<followUp.length;i+=2){
    assert.ok(!old.has(hash(followUp[i].rival)))
    assert.deepEqual({...followUp[i],seat:1},followUp[i+1])
    assert.ok(followUp[i].seed>=1902970000&&followUp[i].seed<1902980000)
  }
  archive.results.Jetty.pop()
  assert.throws(()=>summarize(archive))
})

test('The released code replays both seats for every specialist and direct rival',()=>{
  const recorded=read(path+'outcomes.json').Riptide.results
  for(const [key,jobs] of Object.entries(plan('Riptide'))){
    const seen=new Set()
    for(const [i,r] of jobs.entries()){
      const tag=[r.enemy,r.mode,r.seat].join('/')
      if(seen.has(tag)||key==='outside')continue
      seen.add(tag)
      const {seed,seat,rival,map,mode,limit}=r
      const {result,ticks}=stress({seed,seat,policies:[actor,rival],condition:map,transport:profiles[mode],limit})
      assert.deepEqual([result,ticks],recorded[key][i])
    }
  }
})
