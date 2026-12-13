import {test} from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {duel} from '../season6/duel.js'
import {createAgent} from '../season4/agents.js'
import {paired} from '../season4/panel.js'
import {setTimeout as sleep} from 'node:timers/promises'
const data=read('dashboard/s6-fuse.json')
const tempo=read('models/tempo.json'),inside=read('models/inside.json')
test('Fusion starts with Inside in clear space, switches on damage and waits before returning',()=>{
 const rules={base:1,range:0,edge:0,escape:0,risk:0,late:0,floor:.2,hold:5,cool:12,rest:3,stop:2}
 const make=()=>createAgent({...inside,fusion:{defense:tempo.tempo,rules}},3000)
 const player=make(),guard=createAgent(tempo,3000),press=createAgent(inside,3000)
 const frame=(tick,healthFraction=1,entities=[{x:390,y:-30,radius:36,color:15}])=>({tick,alive:true,gridX:-100,gridY:60,healthFraction,entities})
 const f=frame(0)
 assert.deepEqual(player(f),press(f))
 assert.equal(player.committed(),true)
 guard(f)
 const hit=frame(1,.77)
 assert.deepEqual(player(hit),guard(hit))
 assert.equal(player.committed(),false)
 player(frame(12,.77))
 assert.equal(player.committed(),false)
 player(frame(13,.77))
 assert.equal(player.committed(),true)
 player(frame(14,.77,[]))
 assert.equal(player.committed(),false)
 player(frame(30,.1))
 player(frame(50,.1))
 assert.equal(player.committed(),false)
})
test('Fusion search, selection and evaluation counts agree',()=>{
 assert.equal(data.stage,'Complete')
 assert.equal(data.usage.workers<=2,true)
 assert.equal(data.history.length,36)
 const trials=data.history.flatMap(g=>[g.tempo,g.mirror,g.other])
 assert.equal(data.selection.length,6)
 for(const {vs,mirror,score} of data.selection){
  assert.equal(score,vs.w-vs.l+.2*(mirror.w+mirror.l))
  trials.push(vs,mirror)
 }
 assert.equal(data.selection[data.best].score,Math.max(...data.selection.map(r=>r.score)))
 const games=Object.values(data.panels).flat()
 assert.equal(games.length,768)
 assert.equal(trials.reduce((s,r)=>s+r.games,games.length),data.planned)
 assert.equal(data.usage.jobs,data.planned)
 assert.equal([...trials,...games].reduce((s,r)=>s+r.ticks,0),data.usage.ticks)
 for(const [key,rows] of Object.entries(data.panels)){
  const mirror=key.endsWith('mirror')
  assert.equal(rows.length,mirror?128:256)
  for(const [i,r] of rows.entries()){
   assert.equal(r.seed,16200000+(mirror?i:i>>1))
   assert.equal(r.limit,1500)
   assert.equal(r.seat,mirror?0:i%2)
   if(key.startsWith('Fusion')){
    let end=-1
    for(const [a,b] of r.intervals){
     assert.ok(a>end&&b>a&&b<=r.ticks)
     end=b
    }
   }
  }
 }
 const metrics=read('dashboard/s6-fusion-analysis.json')
 assert.deepEqual(metrics.vsInsideNet,paired(data.panels['Fusion vs Tempo'],data.panels['Inside vs Tempo']))
 assert.equal(metrics.net.seeds,128)
})
test('Fusion clips match the frozen games and reproduce all recorded switches',async()=>{
 const bots={Fusion:read('models/fusion.json'),Tempo:tempo,Inside:inside}
 const clips=read('dashboard/s6-fusion-clips.json')
 assert.ok(clips.length>0)
 for(const {player,opponent,label,trace,...sample} of clips){
  assert.deepEqual(data.panels[player===opponent?player+' mirror':player+' vs '+opponent].find(g=>g.seed===sample.seed&&g.seat===sample.seat),sample)
  const game=duel({...sample,policies:[bots[player],bots[opponent]],stride:2})
  assert.deepEqual(JSON.parse(JSON.stringify(game)),{...sample,trace})
  await sleep(400)
 }
})
