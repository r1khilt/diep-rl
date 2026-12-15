import test from 'node:test'
import assert from 'node:assert/strict'
import {duel} from '../season6/duel.js'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {job} from '../season7/league.js'
import {equalFrame,sample} from '../season7/regret/sampler.js'
import {actions,inputs} from '../season7/regret/index.js'
import {fit,select} from '../season7/regret/ridge.js'

const seed=869900000,pilot=read('season7/vtrace/cross.json')
const make=regret=>({...pilot,regret})
const shot=(x,y,radius)=>({x,y,radius,color:15,sides:1,self:false})
const frame={alive:true,tick:0,gridX:0,gridY:0,healthFraction:1,stats:pilot.build.stats,
  entities:[shot(400,0,34),shot(340,0,14),shot(350,25,10),shot(350,-25,10)]}

test('Paired replay checks sorted entities, stats, camera and health',()=>{
  assert.equal(equalFrame(frame,structuredClone(frame)),true)
  const edits=[f=>f.entities[2].x++,f=>f.entities[1].self=true,f=>f.entities.reverse(),
    f=>f.stats[0]++,f=>f.tick++,f=>f.healthFraction-=.01,f=>f.gridY++]
  for(const edit of edits){
    const f=structuredClone(frame)
    edit(f)
    assert.equal(equalFrame(f,frame),false)
  }
})

test('One exact fork with all alternatives is deterministic, and replaying the pilot has value zero',()=>{
  const c={pilot,regret:{warm:16,stride:48},rivals:{pilot},finish:.7,damage:.65,horizon:72}
  const q={index:0,seat:1,enemy:'pilot',mode:'arena',seed,cut:300,choices:actions.map((_,i)=>i)}
  const row=sample(c,q)
  assert.equal(row.games,actions.length+1)
  assert.ok(row.at>=16&&row.at<q.cut)
  assert.equal(row.x.length,inputs)
  assert.ok(row.x.every(Number.isFinite))
  assert.deepEqual(row.labels[0],{code:0,y:0,score:0})
  assert.deepEqual(sample(c,q),row)
  assert.deepEqual(sample(c,{...q,cut:1}),{games:1,ticks:1,skipped:true})
})

test('Action zero preserves the simulator trace, and non-mirror and lag games stay on the pilot',()=>{
  const Snow=read('models/snow.json')
  for(const [mode,enemy,constant] of [['standard',pilot,0],['open',pilot,0],['arena',pilot,0],
      ['lag',pilot,7],['standard',Snow,7]]){
    const play=w=>duel({...job(w,enemy,seed+1,0,mode,165),stride:3})
    assert.deepEqual(play(make({constant})),play(pilot))
  }
})

test('Rook and Cross have identical traces on the sampled Spread Shot starts',()=>{
  const Rook={...pilot,crush:read('season7/crush/local.json').crush}
  for(const mode of ['standard','open','arena']){
    const play=w=>duel({...job(w,pilot,seed+2,1,mode,120),stride:3})
    assert.deepEqual(play(Rook),play(pilot))
  }
})

test('Only a confirmed fan triggers a choice, and a skipped camera tick disables interventions',()=>{
  const act=createAgent(make({constant:1,collect:true,warm:0,stride:1}),3000)
  const base=createAgent(pilot,3000)
  const partial={...frame,entities:frame.entities.slice(0,3)}
  assert.deepEqual(act(partial),base(partial))
  assert.equal(act.pull(),undefined)
  const full={...frame,tick:1}
  const a=act(full)
  base(full)
  const report=act.pull()
  assert.equal(report.code,1)
  assert.equal(report.x.length,inputs)
  assert.ok(report.x.every(Number.isFinite))
  assert.deepEqual(act(full),a)
  assert.equal(act.pull(),undefined)
  const lag={...frame,tick:4}
  assert.deepEqual(act(lag),base(lag))
  assert.equal(act.pull(),undefined)
})

test('Fitted action depends on observed state and abstains when uncertainty exceeds advantage',()=>{
  const samples=Array.from({length:100},(_,i)=>({x:[1,i%2?1:-1],y:(i%2?1:-1)*.3+(i%5-2)*.2}))
  const models=[{code:4,...fit(samples,2,1)}]
  assert.equal(select(models,[1,1],.6,0),4)
  assert.equal(select(models,[1,-1],.6,0),0)
  assert.equal(select(models,[1,1],10,0),0)
  assert.equal(select(models,[1,1],0,.5),0)
  assert.throws(()=>fit([{x:[1,NaN],y:0}],2,1),/Invalid/)
})

test('Saved pilot study reproduces all paired point estimates and intervals',async()=>{
  const {interval}=await import('../season7/stats.js')
  const {train,seed,n,metrics,results,modes,rivals}=read('season7/regret/confirmation.json')
  assert.ok(train.seed+train.starts<=seed)
  const rows=id=>results[id].map((result,i)=>({
    seed:seed+Math.floor(i/2),seat:i%2,condition:modes[Math.floor(i/2)%modes.length],
    enemy:rivals[Math.floor(i/(2*modes.length))%rivals.length],result
  }))
  for(const id of Object.keys(results)){
    const games=rows(id)
    assert.equal(games.length,n*modes.length*rivals.length*2)
    assert.equal(games.filter(g=>g.result===1).length,metrics[id].w)
    assert.equal(games.filter(g=>g.result===-1).length,metrics[id].l)
    for(const [other,expected] of Object.entries(metrics[id].versus)){
      assert.deepEqual(interval(games,rows(other),4000,seed),expected)
    }
  }
  const model=read('season7/regret/local.json')
  assert.equal(model.regret.models.length,train.byArm.length)
  const check=duel(job(model,pilot,seed,0,modes[0],1200))
  assert.equal(check.result,results.learned[0])
})
