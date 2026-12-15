import test from 'node:test'
import assert from 'node:assert/strict'
import {audit,load,competitors} from '../season7/tiller/archive.js'
import {config,schedule,training,unseen} from '../season7/tiller/recipe.js'
import {game} from '../season7/tiller/game.js'
import {plan,design,screen,summarize,verify} from '../season7/tiller/panel.js'
import {pack} from '../season7/tiller/rollout.js'
import {makeTiller} from '../season7/tiller/index.js'
import {digest} from '../season7/matched.js'
import {encode} from '../season7/polar/bench.js'
import {WIDTH} from '../season7/memory/observe.js'

test('Tiller matches seats and environments across action samples and training methods',()=>{
  const c=config('scale'),keys=new Set(),seen=new Set(),draws=new Set()
  for(let i=0;i<6;i++){
    const jobs=schedule(c,i)
    assert.equal(jobs.length,96)
    for(let j=0;j<jobs.length;j+=c.group){
      const {seed,enemy,mode,seat}=jobs[j]
      keys.add([enemy,mode,seat].join())
      assert.ok(!seen.has(seed+'_'+seat))
      seen.add(seed+'_'+seat)
      for(let k=0;k<c.group;k++){
        const {draw,...task}=jobs[j+k]
        assert.deepEqual(task,{seed,enemy,mode,seat,k})
        assert.ok(!draws.has(draw))
        draws.add(draw)
      }
    }
  }
  assert.equal(keys.size,2*c.conditions.length*Object.keys(training).length)
  const known=Object.values(training).map(digest)
  assert.ok(Object.values(unseen).every(o=>!known.includes(digest(o))))
  assert.throws(()=>schedule({...c,seed:1615000000},0))
  assert.throws(()=>schedule({...c,group:1},0))
  assert.throws(()=>schedule(c,c.updates))
  assert.throws(()=>plan({...screen,seed:1800000000}))
})

test('A group shares the observation up to its first action but keeps independent returns',()=>{
  const c={...config('smoke'),starts:1},q=load('pilot')
  const samples=schedule(c,0).map(task=>game(c,task,q.rloo.policy,true))
  const out=pack(c,samples)
  assert.equal(out.frame,WIDTH+4)
  assert.equal(out.usage.jobs,8)
  assert.ok(out.usage.active>0)
  assert.equal(Buffer.from(out.binary,'base64').length,4*out.frame*out.usage.samples)
  for(const row of samples)for(const d of row.decisions){
    assert.ok(!('hp' in d))
    assert.ok(Number.isFinite(d.reward))
    assert.ok(d.features.every(Number.isFinite))
  }
  const first=samples.findIndex(g=>g.decisions.length)
  samples[first+1].decisions[0].features[0]++
  assert.throws(()=>pack(c,samples))
})

test('Fixed actions and network policies are mutually exclusive',()=>{
  const make=c=>makeTiller(c,3000,()=>({}))
  for(const c of [{},{constant:-1},{constant:1,network:{}},{constant:0,stride:0}])assert.throws(()=>make(c))
  const bot=make({constant:0})
  assert.deepEqual(bot({alive:false}),{})
  assert.equal(bot.sample().visits,0)
})

test('Tiller archives match trained networks, group schedules and paired uncertainty',()=>{
  const s=summarize(screen,load('screen'))
  assert.equal(s.alternative,'Shield')
  assert.equal(s.all.Shield.delta.lo,undefined)
  for(const stage of ['pilot','scale','repeat']){
    const result=load(stage),actual=audit(stage,result)
    assert.deepEqual(actual,{total:result.total,delta:result.delta,out:result.out})
    assert.equal(result.ppo.usage.jobs,result.rloo.usage.jobs)
    assert.equal(result.ppo.usage.jobs,stage==='pilot'?6144:52224)
    assert.equal(result.rloo.history[0].metrics.critic,0)
    assert.equal(result.delta.starts,stage==='pilot'?576:1728)
    if(stage!=='pilot')assert.ok(result.delta.lo<0&&result.delta.hi>0)
    else assert.ok(result.delta.hi<0)
  }
})

test('Tiller repeats use different initializations and disjoint training and evaluation starts',()=>{
  const a=config('scale'),b=config('repeat')
  assert.notEqual(a.init,b.init)
  assert.ok(a.seed+a.starts*a.updates<=b.seed)
  const x=design('scale',{}),y=design('repeat',{})
  assert.ok(b.seed+b.starts*b.updates<=x.seed)
  assert.ok(x.seed+x.n*x.conditions.length*Object.keys(x.bench).length<=y.seed)
  assert.notEqual(digest(load('scale').ppo.policy),digest(load('repeat').ppo.policy))
})

for(const stage of ['scale','repeat'])test('Published Tiller networks replay both seats for '+stage,()=>{
  const q=load(stage),c=design(stage,competitors(q)),tasks=plan(c)
  for(const [id,w] of Object.entries(c.players))for(const i of [0,1,Math.floor(tasks.length/2),Math.floor(tasks.length/2)+1]){
    const g=game(c,tasks[i],w)
    assert.deepEqual([...encode(g),g.visits,g.changes],q.evaluation.records[id][i])
    assert.deepEqual(g.decisions,[])
  }
})

test('Tiller rejects stale group records and evaluation tampering',()=>{
  const q=load('pilot'),c=design('pilot',competitors(q))
  const damaged=structuredClone(q)
  damaged.ppo.history[0].schedule='invalid'
  assert.throws(()=>audit('pilot',damaged))
  assert.throws(()=>verify({...c,n:2},q.evaluation))
  const result=structuredClone(q.evaluation)
  result.records.Pilot[0][6]=1
  assert.throws(()=>verify(c,result))
})

test('Inference costs use the same prerecorded camera streams',()=>{
  const q=load('cost')
  assert.equal(q.frames,5491)
  assert.deepEqual(Object.keys(q.results),['Pilot','Shield','PPO','Group'])
  for(const r of Object.values(q.results)){
    assert.equal(r.cpu.length,q.rounds)
    assert.equal(r.cpu.toSorted((a,b)=>a-b)[4],r.medianCPU)
    assert.ok(r.p99>=r.p95&&r.medianCPU>0)
  }
})
