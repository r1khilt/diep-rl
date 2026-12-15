import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {match,check,plan} from '../season7/polar/bench.js'
import {table} from '../season7/polar/paired.js'
import {Gyre,gearset} from '../season7/gyre/cross.js'
import {initial,families,attach,policy,valid} from '../season7/veer/policy.js'
import {validate,init,generation,schedule,update,effects,play,audit} from '../season7/veer/search.js'
import {config,path,bench,stages} from '../season7/veer/recipe.js'
import {hold,qualify,report,confirmation} from '../season7/veer/panel.js'

test('The four Veer searches reconstruct all 1,440 updates from paired perturbations',()=>{
  const models=new Set()
  let jobs=0,ticks=0
  for(let i=0;i<16;i++){
    const c=config('train',i),q=read(path('train',i))
    const model=audit(c,q)
    assert.equal(model.id,families[i%4])
    assert.equal(q.history.length,90)
    assert.equal(q.usage.jobs,12960)
    models.add(digest(model))
    jobs+=q.usage.jobs
    ticks+=q.usage.ticks
  }
  assert.equal(models.size,16)
  assert.deepEqual([jobs,ticks],[207360,208298058])
  const panel=qualify('train')
  assert.equal(plan(panel).length*Object.keys(panel.players).length,11520)
})

test('Veer keeps confirmation separate and masks the existing model without another fit',()=>{
  const c=confirmation('pilot'),q=read('season7/veer/pilothold.json')
  const games=check(c,q),prior=new Set(plan(qualify('pilot')).map(x=>x.seed))
  assert.ok(plan(c).every(x=>!prior.has(x.seed)))
  assert.equal(q.usage.jobs,2560)
  assert.equal(q.usage.ticks,3364321)
  const z=report(c,q)
  assert.equal(z.Gyre.after.w,82)
  assert.equal(z.Memory.after.l,80)
  assert.ok(z.Memory.delta.hi<-.029)
  const model=k=>c.players[k].prismarc.experts.Gyreregular.breakwater.veer
  for(const [k,id,changed] of [['NoSpeed','blind',92],['NoState','instant',144]]){
    assert.deepEqual(model(k),{...model('Memory'),id})
    const t=table(games.Memory,games[k],c.seed,false)
    assert.equal(t.changed,changed)
    assert.ok(t.delta.lo<0&&t.delta.hi>0)
    const i=games[k].findIndex((r,i)=>r.result!==games.Memory[i].result)
    assert.ok(i>=0)
    assert.deepEqual(match(c,games[k][i],k),q.records[k][i])
  }
})

test('Matched Veer pilot searches reproduce every generation and replay the scored panel',()=>{
  const totals={jobs:0,ticks:0}
  for(const [i,id] of families.entries()){
    const c=config('pilot',i),p=read(path('pilot',i))
    assert.equal(audit(c,p).id,id)
    totals.jobs+=p.usage.jobs
    totals.ticks+=p.usage.ticks
  }
  assert.deepEqual(totals,{jobs:1152,ticks:809977})
  const c=qualify('pilot'),q=read('season7/veer/pilot.json'),rows=report(c,q)
  assert.equal(rows.Gyre.after.w,39)
  assert.equal(rows.Memory0.after.w,27)
  assert.ok(rows.Memory0.delta.hi<0)
  for(const id of families)assert.ok(rows[id[0].toUpperCase()+id.slice(1)+'0'].delta.mean<0)
  for(const seat of [0,1]){
    const task={seed:c.seed,seat,enemy:Object.keys(c.bench)[0],condition:c.conditions[0]}
    assert.deepEqual(match(c,task,'Memory0'),q.records.Memory0[seat])
  }
})

test('Veer starts at the unchanged Gyre policy and changes only the full-rate mirror expert',()=>{
  const original=digest(Gyre)
  const task={seed:2029000000,enemy:'Plain2',condition:'center',seat:0}
  const players={Gyre}
  for(const id of families){
    const g=initial(id)
    assert.ok(valid(g))
    const p=players[id]=attach(Gyre,g)
    const {Gyreregular,...others}=p.prismarc.experts
    assert.deepEqual(Gyreregular.breakwater.veer,g)
    for(const [k,v] of Object.entries(others))assert.equal(Gyre.prismarc.experts[k],v)
    assert.throws(()=>attach(p,g))
    assert.throws(()=>policy({...g,theta:[...g.theta,NaN]}))
  }
  const c={bench:gearset,players,limit:240}
  const reference=match(c,task,'Gyre')
  for(const id of families)assert.deepEqual(match(c,task,id),reference)
  assert.equal(digest(Gyre),original)
})
test('The recurrent cells decay over missed deliveries and the fixed model ignores context',()=>{
  const s={t:38,x:-320,y:20,nx:1,ny:0,vx:-3,vy:4,ux:2,uy:0,d:600}
  const p={gap:344,hold:.4,lateral:1,danger:7}
  const fit=initial('memory')
  fit.theta[16]=1
  const test=id=>{
    const f=policy({...fit,id})
    f.see({tick:0,alive:true,healthFraction:1,entities:[]})
    f.see({tick:1,alive:true,healthFraction:.8,entities:[]})
    f.see({tick:1,alive:true,healthFraction:.2,entities:[]})
    assert.equal(f.sample().hp,.8)
    const first=f.adjust(p,s,1,1,1200)
    assert.throws(()=>f.adjust(p,s,1,1,1200))
    const next=f.adjust(p,{...s,t:39},1,1,1200)
    return [first.gap,next.gap]
  }
  const memory=test('memory'),instant=test('instant')
  assert.ok(memory[0]>p.gap&&memory[1]>memory[0]&&memory[1]<instant[0])
  assert.equal(instant[0],instant[1])
  assert.deepEqual(test('blind'),memory)
  const f=policy(initial('fixed'))
  assert.deepEqual(f.adjust(p,s,1,1,1200),p)
})
test('Positive and negative changes use both seats and exactly the same tasks across ablations',()=>{
  const all=new Set()
  for(const [stage,{repeats}] of Object.entries(stages)){
    for(let i=0;i<repeats;i++){
      const first=config(stage,i*4)
      const count=validate(first)
      assert.equal(count,4*first.starts*first.directions*first.iterations)
      for(let t=0;t<first.iterations;t++){
        const tasks=schedule(first,t)
        for(const {seed,enemy,condition} of tasks){
          assert.ok(!all.has(seed)&&Object.hasOwn(bench,enemy)&&first.conditions.includes(condition))
          all.add(seed)
        }
        for(let j=1;j<4;j++)assert.deepEqual(schedule(config(stage,i*4+j),t),tasks)
      }
      const state=init(first),g=generation(first,state)
      for(let j=0;j<g.genes.length;j+=2)for(const [k,x] of state.theta.entries())
        assert.ok(Math.abs(g.genes[j].theta[k]+g.genes[j+1].theta[k]-2*x)<1e-8)
    }
  }
  const train=new Set(Object.values(bench).map(digest))
  for(const w of Object.values(hold))assert.ok(!train.has(digest(w)))
  assert.throws(()=>validate({...config('smoke',0),seed:1900000000}))
  assert.throws(()=>validate({...config('smoke',0),directions:0}))
})
test('Ranked signed returns preserve exact ties and reverse paired Adam directions',()=>{
  const row=(v)=>[[v,50,0],[v,50,0]]
  const records=[row(1),row(-1),row(0),row(0)]
  assert.deepEqual(effects(records),[.75,0])
  assert.deepEqual(effects([row(1),row(-1),row(-1),row(1)]),[.5,-.5])
  const c=config('smoke',0),s=init(c),g=generation(c,s)
  const q=update(c,s,g,records),r=update(c,s,g,[records[1],records[0],...records.slice(2)])
  for(const [i,v] of q.theta.entries()){
    assert.ok(Math.abs(v+r.theta[i])<1e-8)
    assert.ok(g.noise[0][i]*v>0)
  }
})
test('Four exported searches reproduce optimizer state, a signed direction and both starting seats',()=>{
  for(const [i,id] of families.entries()){
    const c=config('smoke',i),q=read(path('smoke',i)),gene=audit(c,q)
    assert.ok(valid(gene)&&gene.id===id)
    assert.equal(q.usage.jobs,16)
    const g=generation(c,init(c))
    for(const seat of [0,1])for(const sign of [0,1])
      assert.deepEqual(play(c,g.genes[sign],{...g.tasks[0],seat}),q.history[0].rows[sign][seat])
    const bad=structuredClone(q)
    bad.history[1].hash='tampered'
    assert.throws(()=>audit(c,bad))
    q.history[0].rows[1][1][0]=20
    assert.throws(()=>audit(c,q))
  }
})
