import {test} from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {duel} from '../season6/duel.js'
import {hash,initial,roles,targets,history,family} from '../season7/population/population.js'
import {pack,requests,key} from '../season7/population/boards.js'
import {register,validate} from '../season7/population/freeze.js'
import {draw,referee} from '../season7/population/blind.js'
import {audit} from '../season7/population/verify.js'
import {decode} from '../season7/population/boards.js'

const snapshot=read('season7/population/cycle1.json')
const recipe=register(snapshot)
const retired=read('season7/population/cycle1-draw.json')
const results=read('dashboard/population.json')

test('Population starts 36 independent lines across four objectives with four PPO warm starts',()=>{
  const roster=initial(snapshot.seed)
  assert.deepEqual(roster,snapshot.origin)
  assert.equal(new Set(roster.map(a=>hash(a.actor))).size,36)
  for(const role of roles)assert.equal(roster.filter(x=>x.role===role).length,9)
  assert.equal(roster.filter(x=>x.actor.brain).length,4)
  const hunter=roster.find(x=>x.role===roles[1])
  const top=history.Kestrel
  assert.deepEqual(targets(hunter,0,roster,top,[top],[history.Orbit]),[top,top,top,history.Tidal])
  const specialist=roster.find(x=>x.role===roles[3])
  const schedule=targets(specialist,2,roster,top,[top],[history.Orbit])
  assert.equal(family(schedule[0]),family(specialist.actor))
  assert.deepEqual(schedule[1],history.Orbit)
})
test('Only matched improvements advance, and each generation preserves its training leader',()=>{
  assert.equal(snapshot.log.length+1,snapshot.archive.length)
  for(const [i,r] of snapshot.log.entries()){
    assert.equal(r.logs.length,36)
    assert.equal(r.attacks.length,10)
    assert.equal(r.leader,hash(snapshot.archive[i+1]))
    assert.equal(r.promoted,r.after>r.before)
    for(const l of r.logs)assert.equal(l.accepted,l.proposal>l.parent)
  }
  assert.ok(snapshot.roster.some((x,i)=>x.actor.brain&&hash(x.actor.brain)!==hash(snapshot.origin[i].actor.brain)))
  assert.equal(new Set(Object.values(recipe.current).map(family)).size,8)
  assert.equal(key(recipe),read('season7/population/history.json').key)
})
test('A changed checkpoint, a changed opponent or a mismatched seat is rejected',()=>{
  assert.throws(()=>register({...snapshot,epoch:3}))
  const tamper=structuredClone(recipe)
  delete tamper.current[Object.keys(tamper.current)[0]]
  assert.throws(()=>validate(tamper))
  const s={seed:1798070000,n:1,modes:['standard']},bank={Orbit:history.Orbit}
  const games=requests(history.Tempo,bank,s).map(duel)
  assert.equal(pack(games,bank,s).length,2)
  assert.throws(()=>pack(games.reverse(),bank,s))
  assert.throws(()=>pack([],bank,s))
  assert.throws(()=>decode([1,2],bank,s))
})
test('Retired draw is reproducible, with separate layouts, starts and switch settings',()=>{
  assert.deepEqual(draw(recipe,retired.salt),retired)
  assert.notDeepEqual(draw(recipe,'different').rivals,retired.rivals)
  const all=new Set()
  for(const [id,s] of Object.entries(recipe.schedule)){
    for(let i=0;i<s.modes.length;i++)for(let j=0;j<s.n;j++){
      const seed=s.seed+i*10000+j
      assert.ok(!all.has(seed));all.add(seed)
      if(id!=='historical')assert.ok(seed>=snapshot.seed+600000)
      assert.ok(seed<100000000||seed>=200000000)
    }
  }
  for(const r of Object.values(retired.rivals))assert.deepEqual(r.a.build,r.b.build)
  const a=referee(),task={actor:history.Tempo,rival:retired.rivals.Kite,seed:1798070099,seat:1,condition:'gust'}
  assert.deepEqual(a(task),a(task))
})
test('Published leaderboards and opponent gains rebuild from every paired outcome',()=>{
  audit(snapshot,retired,results)
  assert.equal(results.training.jobs,3744)
  for(const [id,p] of Object.entries(results.panels)){
    const expected={historical:1520,evolving:400,founders:400,blind:216}[id]
    for(const r of p.ranking)assert.equal(r.w+r.l+r.d,expected)
  }
})

import {lineup} from '../season7/population/lineup.js'
import {choose} from '../season7/population/qualify.js'
import {admit,confirm} from '../season7/population/confirm.js'

test('Replacement proposals are locked before confirmation and a failed group stays out',()=>{
  const lock=read('season7/population/cycle1-lineup.json')
  const q=read('dashboard/population-selection.json')
  assert.equal(choose([[1,0],[0,1]]),0)
  assert.equal(choose([[-1,0],[0,0]]),1)
  assert.deepEqual(confirm(snapshot,lock,q),q)
  assert.ok(q.score.delta.hi<0)
  assert.deepEqual(admit(snapshot,lock,q),recipe.current)
  assert.throws(()=>admit(snapshot,lock,{...q,score:{delta:{lo:1}}}))
  assert.throws(()=>lineup(snapshot,{...lock,blind:retired}))
  const broken=structuredClone(lock)
  broken.chosen[0].index=123
  assert.throws(()=>lineup(snapshot,broken))
})
