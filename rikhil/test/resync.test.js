import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {Adaptive,extra} from '../season7/resync/recipe.js'
import {confirm} from '../season7/resync/report.js'
import {Tempest} from '../season7/resync/model.js'
import {Tidal} from '../season7/clash/tidal.js'
import {stress} from '../season7/transfer/stress.js'
import {interval} from '../season7/stats.js'
import {duelWorker} from '../sim/episode.js'
import {createAgent} from '../season4/agents.js'
import {options} from '../season6/duel.js'

test('Fresh delay trials preserve layout and seat pairs, include every held rival, and keep regular play stable',()=>{
  const {held:q}=read('season7/resync/results.json')
  assert.deepEqual(q.ids,Object.keys(confirm.players))
  assert.equal(q.games,7200)
  assert.equal(new Set(Object.values(extra).map(p=>JSON.stringify(p.build))).size,5)
  for(const [m,s] of Object.entries(q.stats)){
    const rows=i=>{
      const games=[]
      for(const layout of q.conditions)for(const rival of q.rivals)
        for(let k=0;k<q.count;k++)for(const seat of [0,1])games.push({seed:q.seed+k,condition:m,seat,
          enemy:rival+'/'+layout,result:s.records[i][games.length]})
      assert.equal(s.records[i].length,games.length)
      return games
    }
    const a=rows(1),b=rows(4)
    assert.deepEqual(interval(b,a,4000,q.seed),s.gain)
    if(['clean','combined','sampled'].includes(m)){
      assert.equal(s.changed,0)
      assert.deepEqual(a,b)
    }else assert.ok(s.gain.lo>.6)
  }
  assert.equal(q.stats.fixed.panels.all[4].w,228)
})
test('The saved timing policy replays with the original input and view queues',()=>{
  const {held:q}=read('season7/resync/results.json')
  const play=transport=>stress({seed:q.seed,policies:[Adaptive,extra.Gale],transport,limit:1500})
  for(const k of Object.keys(q.profiles))assert.equal(play(q.profiles[k]).result,q.stats[k].records[4][0])
})
test('Tempest retains Tidal outside the calibrated exception and never reads the absolute clock',()=>{
  assert.deepEqual(Tempest,read('models/tempest.json'))
  assert.deepEqual(Tempest,{...Tidal,guard:Adaptive.guard})
  const make=duelWorker()
  let changes=0
  for(const lag of [0,2]){
    const sim=make({...options(959640005),inputTicks:lag,viewTicks:lag},'center',[Tidal.build,extra.Gale.build])
    const a=createAgent(Tidal,3000),b=createAgent(Tempest,3000),c=createAgent(Tempest,3000),d=createAgent(extra.Gale,3000)
    let [f,g]=sim.observe()
    for(let i=0;i<400&&sim.audit().every(q=>q.health>0);i++){
      const x=a(f),y=b(f)
      if(f){
        const k={...f,tick:f.tick+412}
        assert.deepEqual(c(k),y)
        assert.deepEqual(c(k),y)
        if(!lag)assert.deepEqual(x,y)
        else if(x.aimX!==y.aimX||x.aimY!==y.aimY)changes++
      }
      ;[f,g]=sim.step([y,d(g)])
    }
  }
  assert.ok(changes>0)
})
test('The integrated check changes only the four Skimmer matchups and preserves the 16 paired starts',()=>{
  const q=read('season7/resync/results.json').check
  assert.deepEqual(q.ids,['Tidal','Tempest'])
  assert.equal(q.games,9216)
  for(const [m,s] of Object.entries(q.stats)){
    const records=s.records.map(outcomes=>{
      const list=[]
      for(const map of q.conditions)for(const rival of q.rivals)
        for(let i=0;i<q.count;i++)for(const seat of [0,1]){
          const result=outcomes[list.length]
          list.push({seed:q.seed+i,condition:m,seat,enemy:rival+'/'+map,result})
        }
      assert.equal(outcomes.length,768)
      return list
    })
    assert.deepEqual(interval(records[1],records[0],4000,q.seed),s.gain)
    if(['input','view','fixed'].includes(m)){
      assert.deepEqual(s.rivals,['Gale','Sail','Slide','Drift'])
      assert.ok(s.gain.lo>.19)
    }else assert.equal(s.changed,0)
  }
  assert.deepEqual(q.stats.view.records,q.stats.input.records)
})
