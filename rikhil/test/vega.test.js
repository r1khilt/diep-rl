import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {digest} from '../season7/matched.js'
import {build} from '../season7/builds.js'
import {match,plan,check} from '../season7/polar/bench.js'
import {streams} from '../season7/polar/cost.js'
import {lineup,panels} from '../season7/vega/recipe.js'
import {names,playable} from '../season7/vega/playable.js'
import {Kepler} from '../season7/kepler/recipe.js'
import {Shield} from '../season7/kepler/phase.js'
import {Lumen} from '../season7/lumen/recipe.js'

test('Each Vega deployment uses a fixed legal build and only frozen checkpoints',()=>{
  const only=k=>{
    assert.match(k,/^(models\/vortex|season7\/(lagoon\/local|kepler\/(fit|mixed)|monsoon\/fit|swash\/fit))\.json$/)
    return read(k)
  }
  for(const k of names){
    const player=playable(k,only)
    assert.deepEqual(player.build,build(42,player.build.stats))
    assert.equal(digest(player),digest(lineup[k]))
    assert.equal(typeof createAgent(player,5000),'function')
  }
  const w=lineup.Vega
  for(const change of [{build:lineup.VegaTwo.build},{pilot:Kepler},{pilot:Lumen},{pilot:w},
    {vega:{...w.vega,choice:'mystery'}},{vega:{...w.vega,odd:null}},{vega:{...w.vega,even:{}}}])
    assert.throws(()=>createAgent({...w,...change},5000))
  assert.throws(()=>playable('Unknown',only))
})
test('On a stable observed offset the combined pilot activates at most one correction per tick',()=>{
  const c=panels.first
  const data=streams(['Hunter','Triplet'],1792491000,c.bench,Lumen,['center','half','lag3','lag7','lag8','longEven','burst'])
  const triggered=new Set()
  for(const {side,frames,mode} of data){
    const play=createAgent(lineup.Vega,side),odd=createAgent(Kepler,side),even=createAgent(Shield,side)
    const base=createAgent(lineup.Vega.pilot,side)
    for(const f of frames){
      const before=play.report(),a=play(f),after=play.report()
      const b=odd(f),e=even(f),p=base(f)
      assert.deepEqual(a,play(f))
      assert.deepEqual(after,play.report())
      const d=after.odd.eligible-before.odd.eligible,h=after.even.eligible-before.even.eligible
      assert.ok(d+h<=1)
      if(d){assert.deepEqual(a,b);triggered.add('odd')}
      else if(h){assert.deepEqual(a,e);triggered.add('even')}
      else assert.deepEqual(a,p)
      if(['center','burst'].includes(mode))assert.deepEqual(a,p)
    }
  }
  assert.equal(triggered.size,2)
})
test('The slow-build comparisons have disjoint paired layouts and replay both seats',()=>{
  const occupied=new Set()
  for(const c of Object.values(panels))for(const q of plan(c))if(q.seat===0){
    assert.ok(q.seed>=1792400000&&q.seed<1792480000&&!occupied.has(q.seed))
    occupied.add(q.seed)
  }
  for(const key of ['first','choice','speed']){
    const spec=panels[key],data=read('season7/vega/'+key+'.json'),games=check(spec,data)
    const id=key==='choice'?'VegaWide':'VegaStrand'
    for(const j of [0,1])assert.deepEqual(match(spec,games[id][j],id),data.records[id][j])
  }
})

test('The mirrored roster retains the right speed for every challenger',()=>{
  const c=panels.peers,games=check(c,read('season7/vega/peers.json'))
  assert.equal(games.Vega.length,280)
  assert.equal(games.Vega.filter(q=>q.result===1).length,223)
  assert.equal(games.VegaStrand.filter(q=>q.result===1).length,183)
  assert.deepEqual(Object.values(c.players).map(q=>q.build.stats[4]),[5,0,1,2,2])
})
import {audit as platformAudit} from '../season7/vega/platform.js'
test('The second Vega execution preserves paired layouts and exposes runtime variation',()=>{
  const {methods,changed,contrasts}=platformAudit()
  assert.equal(changed,21)
  assert.equal(methods.Vega.outcomes,7)
  assert.equal(methods.Shield.outcomes,4)
  assert.ok(contrasts.Mac.mean>contrasts.Linux.mean)
  for(const q of Object.values(contrasts))assert.ok(q.lo<=0&&q.hi>=0)
})
