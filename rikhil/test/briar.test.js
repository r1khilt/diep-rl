import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {plan,check,match} from '../season7/polar/bench.js'
import {schedule} from '../season7/gust/shard.js'
import {collect,behavior} from '../season7/gust/game.js'
import {validate,config} from '../season7/briar/data.js'
import {audit,path} from '../season7/briar/archive.js'
import {panels} from '../season7/briar/recipe.js'
import {actions,equip} from '../season7/briar/index.js'
import {playable} from '../season7/briar/playable.js'

const load=k=>read('season7/briar/'+k+'.json')
test('Briar keeps each transfer start and both seats apart from collection',()=>{
  assert.deepEqual(validate(),{briarsmoke:24,briarpilot:448,briar:19200,briarwide:76800,briarfull:41600})
  const ids=new Set()
  for(const c of Object.values(panels))for(const q of plan(c)){
    const id=q.seed*2+q.seat
    assert.ok(!ids.has(id)&&q.seed>=2007800000&&q.seed<2007890000)
    ids.add(id)
  }
  for(const change of [{stride:148},{seed:2007800000},{exploreAnchor:false},
    {bench:{Wrong:panels.first.players.Strand}}])
    assert.throws(()=>schedule({...config('briar'),...change}))
})

test('Briar fits share one manifest and reproduce the Python action values',()=>{
  const data=read(path('briarpilot'))
  const {counts,checks,worst}=audit('briarpilot',data)
  assert.deepEqual(counts,{jobs:448,ticks:161122,decisions:1638,active:64,informative:11})
  assert.equal(checks,588)
  assert.ok(worst<1e-5)
  data.fits.Rank[0].rank.weight=0
  assert.throws(()=>audit('briarpilot',data))
})

test('Briar samples distinct opening actions after a shared camera prefix',()=>{
  const c=config('briarpilot'),q=schedule(c)[0]
  const codes=actions.map((_,i)=>behavior(q,i+1,true)(0))
  assert.equal(new Set(codes).size,actions.length)
  const g=collect(c,q)
  assert.equal(g.length,c.group)
  assert.equal(g[0].changes,0)
  const [t,,phi,x]=g[0].rows[0]
  assert.ok(t>=40)
  for(const [i,row] of g.entries()){
    assert.deepEqual(row.rows[0],[t,i?codes[i-1]:0,phi,x])
    for(let j=1;j<row.rows.length;j++)assert.ok(row.rows[j][0]>=row.rows[j-1][0]+c.stride)
  }
})

test('The larger Briar collection supports three independent fits per architecture',()=>{
  const data=read(path('briar'))
  const {counts,checks,worst}=audit('briar',data)
  assert.deepEqual(counts,{jobs:19200,ticks:7349026,decisions:73556,active:3840,informative:506})
  assert.equal(checks,1026)
  assert.ok(worst<1e-5)
  const spec=panels.mainscan,q=load('mainscan'),games=check(spec,q)
  assert.equal(q.usage.jobs,1296)
  for(const [k,id] of [['Rank','BriarScale'],['MemoryRank','BriarMemoryScale']]){
    assert.deepEqual(playable(id,read),spec.players[k])
    assert.equal(games[k].filter(g=>g.result===1).length,144)
    const index=games[k].findIndex((g,i)=>g.result!==games.Strand[i].result)
    assert.ok(index>=0)
    for(const j of [index&~1,index|1])assert.deepEqual(match(spec,games[k][j],k),q.records[k][j])
  }
  data.fits.Rank.pop()
  assert.throws(()=>audit('briar',data))
  assert.throws(()=>playable('BriarScale',p=>p===path('briar')?data:read(p)))
})

test('Briar waits for a visible ordinary enemy trap and a visible rival',()=>{
  const {Strand,Rank}=panels.first.players
  const p=createAgent(Rank,3000),base=createAgent(Strand,3000)
  for(const opts of [{constant:-1},{constant:11},{minimum:14},{until:16},{stride:31},{field:true}])
    assert.throws(()=>createAgent(equip(Strand,opts),3000))
  assert.throws(()=>createAgent(equip(Rank,{constant:0}),3000))
  const frame=(tick,obs)=>({tick,alive:true,healthFraction:1,gridX:0,gridY:0,entities:obs})
  const body={x:420,y:-40,color:15,sides:1,radius:34}
  const trap={x:180,y:40,color:15,sides:3,radius:12}
  for(let tick=0;tick<64;tick++){
    const f=frame(tick,[body,{...trap,color:2},{...trap,radius:14},{...trap,radius:17}])
    const act=p(f)
    assert.deepEqual(act,base(f))
    assert.equal(act,p(f))
  }
  assert.equal(p.sample().active,false)
  p(frame(64,[trap]))
  assert.deepEqual(p.sample(),{active:true,visits:0,changes:0,first:null})
  p(frame(65,[body,trap]))
  assert.equal(p.sample().first,65)
})

test('Briar deployments reproduce matched fixed and learned results in both seats',()=>{
  for(const [id,key] of Object.entries({Briar:'Rank',BriarPlain:'PlainRank',BriarMemory:'MemoryRank',
    BriarRetrace:'Retrace',BriarMonte:'Monte',BriarFlat:'Flat'}))
    assert.deepEqual(playable(id,read),panels.first.players[key])
  assert.deepEqual(playable('BriarTrack',read),panels.compare.players.Track)
  assert.deepEqual(playable('BriarRange',read),panels.compare.players.Range)
  assert.throws(()=>playable('Unknown',read))
  assert.throws(()=>playable('Briar',k=>k.includes('fit.json')?{fits:{Rank:[]}}:read(k)))
  for(const [k,id] of [['first','Rank'],['compare','Track']]){
    const c=panels[k],raw=load(k),rows=check(c,raw)
    const i=rows[id].findIndex((q,j)=>q.result!==rows.Strand[j].result)
    assert.ok(i>=0)
    for(const j of [i&~1,i|1])assert.deepEqual(match(c,rows[id][j],id),raw.records[id][j])
  }
})

test('The learned policy leaves the other 44 classes unchanged on the control panel',()=>{
  const raw=load('safety')
  check(panels.safety,raw)
  assert.equal(raw.records.Strand.length,528)
  for(const k of ['Close','Rank'])assert.deepEqual(raw.records[k],raw.records.Strand)
})
