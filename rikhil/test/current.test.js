import test from 'node:test'
import assert from 'node:assert/strict'
import {duel} from '../season6/duel.js'
import {replay} from '../season7/current/report.js'
import {job} from '../season7/league.js'
import {recipe} from '../season7/current/config.js'
import {compile,reflect,inputs,head,size,quantizer,residual,createCurrent,defaults} from '../season7/current/index.js'
import {initial,gradient,directions,factors,optimizer,perturb,draw,aggregate,schedule,utility,weights} from '../season7/current/es.js'
import {batch,candidates,selection,validate} from '../season7/current/train.js'
import {starts,packet,analyze} from '../season7/current/evaluate.js'

const seed=1010080000,confirm=1019999000,c=recipe(seed,'pilot')
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,a+' differs from '+b)
const learned=perturb(initial(seed),factors(c),directions(seed,1)[0],.7)

test('Mirrored histories tie the even channels and invert both signed channels',()=>{
  const a=compile(learned),b=compile(learned),stateless=compile(learned,false)
  let differs=0,x
  for(let t=0;t<36;t++){
    x=Array.from({length:inputs},(_,i)=>Math.sin(t*.32+i*.5))
    const u=a(x),v=b(reflect(x))
    for(let i=0;i<4;i++){
      near(u[i],i===0||i===3?v[i]:-v[i])
      assert.ok(Math.abs(u[i])<=1)
    }
    assert.deepEqual(stateless(x),compile(learned,false)(x))
    differs+= +(Math.abs(u[1]-stateless(x)[1])>.01)
  }
  assert.ok(differs>0)
  assert.deepEqual(a(x,true),compile(learned)(x))
  assert.deepEqual(compile(initial(seed))(x),[0,0,0,0])
  assert.throws(()=>compile([1]))
  assert.throws(()=>compile(learned.with(12,NaN)))
})

test('Digital keys preserve fractional motion with bounded error and respect fire',()=>{
  const keys=quantizer(),a={dx:0,dy:0,fire:false,aimX:.84,aimY:.76}
  const s={nx:1,ny:0,d:175,t:84,group:5}
  assert.equal(residual(a,s,[0,0,0,0],defaults,keys,true),a)
  let distance=0
  for(let t=0;t<200;t++){
    const b=residual(a,s,[.5,0,1,1],defaults,keys,t===0)
    assert.ok([0,1].includes(b.dx)&&b.dy===0)
    assert.equal(b.aimX,a.aimX)
    distance+=b.dx
  }
  assert.ok(Math.abs(distance-56)<=1)
  for(let t=0;t<240;t++){
    const b=residual({...a,fire:true},{...s,t},[Math.sin(t),Math.cos(t),1,-1],defaults,keys,false)
    for(const k of ['dx','dy'])assert.ok([-1,0,1].includes(b[k]))
    assert.ok(b.fire&&Math.abs(b.aimX)<=1&&Math.abs(b.aimY)<=1)
  }
  assert.deepEqual(keys(.22,.09,true),quantizer()(.22,.09))
})

test('Only recognized uninterrupted full-rate camera frames enable a correction',()=>{
  const a={dx:0,dy:0,fire:true,aimX:.5,aimY:.2}
  const frame=tick=>({alive:true,tick,gridX:0,gridY:0,get healthFraction(){throw Error('HUD')},
    entities:[[34,370,0],[10,340,-33],[10,340,33],[14,318,0]].map(([radius,x,y])=>({color:15,sides:1,radius,x,y}))})
  const create=weights=>createCurrent({...c.pilot,current:{weights,collect:true}},3000,()=>a)
  const agent=create(learned),noop=create(initial(seed)),other=create(learned)
  for(let t=0;t<120;t++){
    const f=frame(t),cmd=agent(f)
    if(t<80)assert.equal(cmd,a)
    assert.equal(noop(f),a)
    assert.equal(other({alive:true,tick:t,gridX:0,gridY:0,entities:f.entities.slice(0,1)}),a)
    assert.equal(agent(f),cmd)
  }
  assert.equal(agent.sample().frames,120)
  assert.ok(agent.sample().changed>0)
  assert.equal(agent(frame(121)),a)
  assert.equal(agent(frame(122)),a)
  assert.equal(noop.sample().changed,0)
})

test('A complete Walsh batch recovers the exact linear-objective gradient',()=>{
  const d=directions(seed,128),sigma=.42
  const target=Array.from({length:size},(_,i)=>Math.cos(i*.7))
  const deltas=d.map(row=>2*sigma*row.reduce((s,x,i)=>s+x*target[i],0))
  gradient(d,deltas,sigma).forEach((v,i)=>near(v,target[i]))
  assert.deepEqual(directions(seed,7),d.slice(0,7))
  assert.notDeepEqual(directions(seed+1,7),d.slice(0,7))
})

test('Training respects the cap, balances anchors and modes, and samples weak opponents more often',()=>{
  const f=recipe(seed,'full')
  validate(f)
  assert.throws(()=>validate({...f,epochs:210}))
  assert.throws(()=>validate({...f,seed:confirm}))
  const difficulty=Object.fromEntries(c.diverse.map((k,i)=>[k,i/5]))
  const p=weights(difficulty,c.diverse)
  near(p.reduce((a,b)=>a+b),1)
  assert.ok(p[0]>p.at(-1)&&p.at(-1)>0)
  const slots=Array.from({length:4},(_,i)=>draw(f,i,difficulty,[])).flat()
  assert.equal(new Set(slots.map(s=>s.seed)).size,slots.length)
  for(const k of f.anchors)for(const m of f.modes)
    assert.equal(slots.filter(s=>s.enemy===k&&s.condition===m).length,14)
  const archive=[{w:learned}]
  const self=draw({...f,spar:1},3,difficulty,archive).filter(s=>s.enemy==='Self')
  assert.equal(self.length,f.directions)
  assert.equal(self[0].rival.current.weights,learned)
  assert.ok(selection(f).every(s=>s.seed>=f.seed+50000&&s.seed<1019000000))
  for(const k of [...f.anchors,...f.diverse])for(const m of f.modes)
    assert.ok(selection(f).some(s=>s.enemy===k&&s.condition===m))
  assert.equal(schedule(f,0).shape,f.damage)
  assert.equal(schedule(f,0,2500).shape,0)
  assert.equal(schedule(f,160).shape,0)
  assert.equal(utility({hp:[1,0],result:1},178,198,0),1)
  near(utility({hp:[89,198],result:0},178,198,.75),-.375)
})

test('Training matches seats and perturbations, rejects corrupted quartets and averages both slots',()=>{
  const spec={...c,directions:1},diff=Object.fromEntries(c.diverse.map(k=>[k,.5]))
  const slots=draw(spec,0,diff,[]),state=optimizer(spec)
  const {jobs}=batch(spec,state,0,slots,.3)
  for(let i=0;i<8;i+=4){
    const group=jobs.slice(i,i+4)
    assert.deepEqual(group.map(j=>j.seat),[0,1,0,1])
    assert.ok(group.every(j=>j.seed===group[0].seed&&j.policies[1]===group[0].policies[1]))
    const u=group[0].policies[0].current.weights,v=group[2].policies[0].current.weights
    state.w.forEach((x,j)=>near(u[j]+v[j],2*x))
  }
  const rows=jobs.map(({seed,condition,seat,limit},i)=>({seed,condition,seat,limit,hp:[1,1],ticks:limit,
    result:[1,0,-1,-1,1,0,1,0][i],sample:{frames:1,active:1,move:1,aim:0,changed:1}}))
  assert.deepEqual(aggregate(spec,slots,rows,0,()=>1).deltas,[.75])
  rows[2].seed++
  assert.throws(()=>aggregate(spec,slots,rows,0,()=>1))
})

test('Disabled channels stay fixed, EMA lags and archived candidates remain frozen',()=>{
  const drive=recipe(seed,'pilot','drive'),state=optimizer(drive),start=state.w.slice()
  state.update(state.w.map(()=>1),.04)
  assert.ok(state.w[head]>state.ema[head]&&state.ema[head]>start[head])
  assert.deepEqual(state.w.slice(head+10),start.slice(head+10))
  const group=candidates(drive,[{epoch:1,w:state.w.slice()}],state.ema)
  state.update(state.w.map(()=>1),.04)
  assert.notDeepEqual(group.ema,state.ema)
  assert.notDeepEqual(group.epoch1,state.w)
  assert.deepEqual(group.noop,start)
})

test('No-op residual is identical to the frozen actor in the simulator',()=>{
  const rival=c.rivals.Helm,noop={...c.pilot,current:{weights:initial(seed),collect:true}}
  const game=w=>duel(job(w,rival,seed,0,'standard',256))
  const {sample,...q}=game(noop)
  assert.deepEqual(q,game(c.pilot))
  assert.ok(sample.active>0)
  assert.equal(sample.changed,0)
})

test('Fresh starts are disjoint and paired confirmation catches a divergent no-op or corrupted model',()=>{
  const plan=starts(confirm,1)
  assert.equal(new Set(plan.map(s=>s.seed)).size,32)
  assert.throws(()=>starts(seed,1))
  const run={phase:'done',seed,variant:c.variant,selection:{chosen:'ema'},ema:learned,
    model:{...c.pilot,current:{...c.policy,weights:learned}}}
  assert.ok(packet(c,run,confirm,1).models.stateless)
  assert.throws(()=>packet(c,{...run,ema:initial(seed)},confirm,1))
  const Tidal=plan.flatMap(s=>[0,1].map(seat=>({...s,seat,ticks:12,result:0,hp:[100,100],hurt:[1,1],timeout:true})))
  const sample={frames:12,active:1,changed:0,move:0,aim:0,abs:[0,0,0,0]}
  const noop=Tidal.map(g=>({...g,sample}))
  const records={Tidal,noop,Current:noop.map(g=>({...g,result:1,sample:{...sample,changed:1,aim:1}}))}
  const check=()=>analyze({records,seed:confirm,n:1})
  assert.deepEqual(check().Current.delta,{mean:.5,lo:.5,hi:.5,starts:32})
  noop[0].ticks++
  assert.throws(check)
})

test('Checkpoint replay reconstructs the optimizer and rejects altered generation data',()=>{
  const cfg=recipe(seed,'smoke'),state=optimizer(cfg)
  const difficulty=Object.fromEntries(cfg.diverse.map(k=>[k,.5]))
  const history=[],archive=[]
  for(let i=0;i<2;i++){
    const slots=draw(cfg,i,difficulty,archive)
    const params=schedule(cfg,i)
    const {jobs,noise}=batch(cfg,state,i,slots,params.sigma)
    const rows=jobs.map(({seed,condition,seat,limit})=>({seed,condition,seat,limit,
      ticks:1,result:0,hp:[1,1],sample:{frames:1,active:0,changed:0,move:0,aim:0}}))
    const stats=aggregate(cfg,slots,rows,params.shape,()=>1)
    state.update(gradient(noise,stats.deltas,params.sigma),params.rate)
    history.push({epoch:i+1,w:state.w.slice(),...stats,...params})
    archive.push(history.at(-1))
  }
  const ids=Object.keys(candidates(cfg,history,state.ema))
  const records=selection(cfg).flatMap(s=>[0,1].flatMap(seat=>ids.map(id=>({...s,seat,id,result:0,ticks:1}))))
  const run={phase:'done',done:2,seed,variant:cfg.variant,history,ema:state.ema,difficulty,
    trainingUsage:{jobs:48,ticks:48},selectionUsage:{jobs:16,ticks:16},usage:{jobs:64,ticks:64},
    selection:{chosen:'epoch1',records},model:{...cfg.pilot,current:{...cfg.policy,weights:state.w}}}
  assert.equal(replay(cfg,run).changedOutcomes,0)
  history[0].deltas[1]=.01
  assert.throws(()=>replay(cfg,run))
})
