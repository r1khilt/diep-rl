import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {createAgent} from '../season4/agents.js'
import {tracks,scale} from '../season7/skiff/track.js'
import {field,modes,steer,directions} from '../season7/skiff/steer.js'
import {createSkiff} from '../season7/skiff/index.js'
import {Variable} from '../season7/sirocco/extension.js'
import {panels as pilots} from '../season7/skiff/recipe.js'
import {validate,config,load} from '../season7/skiff/data.js'
import {setup,actor,path,panels} from '../season7/skiff/study.js'
import {verify,schedule} from '../season7/gust/shard.js'
import {verify as inspect,plan} from '../season7/gust/evaluate.js'
import {collect} from '../season7/gust/game.js'
import {check,match,plan as layouts} from '../season7/polar/bench.js'
const data=id=>read('season7/skiff/'+id+'.json')

test('Skiff associates each camera observation once and forgets tracks across large gaps',()=>{
  const see=tracks()
  const shot=(x,y=0)=>({x,y})
  assert.equal(see(0,[shot(330)])[0].n,0)
  const two=see(1,[shot(310),shot(310,2)])
  assert.equal(two.filter(v=>v.n).length,1)
  assert.equal(see(1,[]),two)
  const next=see(2,[shot(291)])
  assert.equal(next[0].n,2)
  assert.ok(next[0].u<0&&next[0].speed>15)
  assert.equal(see(18,[shot(40)])[0].n,0)
  assert.equal(scale(18,0),0)
  assert.ok(scale(24,20)<20)
  assert.equal(scale(14.5,20),20)
})
test('Projected movement rates a direct crossing above both symmetric escapes',()=>{
  const s={x:0,y:0,a:440,b:0,vx:0,vy:0,nx:1,ny:0,t:100,u:0,v:0,units:[]}
  const base={dx:1,dy:0,aimX:.5,aimY:0,fire:true}
  const shot={x:420,y:0,n:3,u:-20,v:0,speed:20}
  const c=field(s,[shot],660,0,2,{dx:0,dy:0})
  assert.equal(c.tracked,1)
  assert.ok(c.risk[4]>c.risk[1])
  assert.equal(c.risk[1],c.risk[7])
  assert.ok(field(s,[{...shot,u:20}],660,0,2,base).risk.every(v=>v===0))
  for(const rule of modes.slice(1)){
    const a=steer(rule,s,c,base,base)
    assert.ok(directions.some(d=>a.dx===d.dx&&a.dy===d.dy))
    assert.deepEqual([a.aimX,a.aimY,a.fire],[base.aimX,base.aimY,base.fire])
  }
})
test('Only a recognized Factory permits a change and repeated deliveries are idempotent',()=>{
  const base={dx:1,dy:0,aimX:.5,aimY:0,fire:true}
  const frame={tick:0,alive:true,healthFraction:1,gridX:0,gridY:0,entities:[
    {color:15,radius:34,sides:1,x:400,y:0},{color:15,radius:17,sides:1,x:220,y:0}]}
  let calls=0
  const f=createSkiff({constant:7},3000,()=>{calls++;return base},Variable.build.stats)
  for(const t of [0,1,2,32,60,85]){
    const a=f({...frame,tick:t})
    assert.equal(a,base)
    assert.equal(f({...frame,tick:t}),a)
  }
  assert.equal(calls,6)
  assert.deepEqual(f.sample(),{visits:0,changes:0,code:0})
  assert.throws(()=>createAgent({build:{tank:1},skiff:{constant:1}},3000))
  for(const invalid of [{constant:11},{constant:-1},{constant:'length'},{stride:1},{rule:[0]}])
    assert.throws(()=>createAgent({...Variable,skiff:invalid},3000))
})
test('Scouting and training cover all ten movement rules with separate seat and pilot blocks',()=>{
  const seen=new Set()
  for(const [k,c] of Object.entries(pilots)){
    const q=data(k)
    check(c,q)
    assert.equal(q.usage.jobs,k==='smoke'?176:2112)
    for(const r of layouts(c))if(!r.seat){
      assert.ok(!seen.has(r.seed));seen.add(r.seed)
    }
  }
  assert.deepEqual(validate('skiff'),{seats:384,max:1920,parts:4})
  assert.deepEqual(validate('skiffscale'),{seats:17920,max:89600,parts:16})
  const c=config('skiff')
  assert.throws(()=>schedule({...c,seed:1985000000}))
  assert.throws(()=>schedule({...c,bench:{Enemy:Variable}}))
  assert.throws(()=>schedule({...c,adapter:'knot'}))
})
test('Skiff camera recorder matches native trajectories including the first paired choice',()=>{
  const c=config('skiffcheck'),q=data('fixture'),jobs=schedule(c)
  assert.deepEqual(verify(c,q),{jobs:40,ticks:8589,decisions:235,active:8,informative:3})
  for(const i of [0,1,6,7])assert.deepEqual(collect(c,jobs[i],'stock'),q.records[i][2])
  q.records[0][2][1].rows[0][3]=''
  assert.throws(()=>verify(c,q))
})
test('The exported four-fit archive reproduces matched warmup and two-seat actions',()=>{
  const {counts,summary}=load('skiff')
  assert.equal(counts.jobs,1916)
  assert.equal(counts.decisions,11155)
  assert.equal(counts.informative,189)
  assert.equal(summary.count,288)
  assert.ok(summary.worst<1e-6)
  const train=new Set(Object.values(config('skiff').bench).map(digest))
  assert.ok(Object.values(panels.transfer.bench).every(v=>!train.has(digest(v))))
  for(const id of ['dev','transfer']){
    const c=setup('skiff',id),p=read(path('skiff',id)),tasks=plan(c)
    const rows=inspect(c,p)
    for(const k of ['Press','DoubleQ','Greedy']){
      const spec={...c,players:{[k]:actor(c,k)}}
      for(const seat of [0,1]){
        const i=rows[k].findIndex(g=>g.changes&&g.seat===seat)
        assert.ok(i>=0)
        assert.deepEqual(match(spec,tasks[i],k),p.records[k][i].slice(0,5))
      }
    }
  }
})
