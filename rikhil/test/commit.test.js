import {test} from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {duel} from '../season6/duel.js'
import {createAgent} from '../season4/agents.js'

const tempo=read('models/tempo.json'),trap=read('models/trap.json')
test('Commit cancels on damage, respects cooldown and waits for a visible rival',()=>{
  const bot=createAgent({...trap,burst:tempo.burst,gate:{base:1,range:0,edge:0,close:0,
    safe:0,risk:0,abort:3,hp:.4,span:5,wait:3,guard:320,margin:15,keep:1}},3000)
  const frame=(tick,healthFraction=1,visible=true)=>bot({tick,healthFraction,alive:true,gridX:0,gridY:0,
    entities:visible?[{x:400,y:30,color:15,radius:35}]:[]})
  frame(0,1,false)
  assert.equal(bot.committed(),false)
  frame(1)
  assert.equal(bot.committed(),true)
  frame(2,.85)
  assert.equal(bot.committed(),false)
  frame(8,.85)
  assert.equal(bot.committed(),false)
  frame(9,.85)
  assert.equal(bot.committed(),true)
  frame(10,.85,false)
  assert.equal(bot.committed(),false)
  frame(20,.1)
  frame(24,.1)
  assert.equal(bot.committed(),false)
})
for(const [label,first] of [['Commit',12200000],['Hunt',12700000]]){
  test(label+' uses paired starts and saved attack intervals replay exactly',()=>{
    const id=label.toLowerCase(),policy=read('models/'+id+'.json')
    const {usage,selection,history,results,stage,best}=read('dashboard/s6-'+id+'.json')
    assert.equal(stage,'Complete')
    assert.equal(history.length,40)
    assert.equal(selection.length,8)
    assert.equal(usage.jobs,4880)
    const score=r=>r.w-(label==='Hunt'?.8:1.1)*r.l
    assert.equal(score(selection[best]),Math.max(...selection.map(score)))
    const guard={...policy,gate:{...policy.gate,hp:2}}
    for(const [name,rows] of Object.entries(results)){
      const mirror=name.endsWith(' mirror')
      assert.equal(rows.length,mirror?80:160)
      const p={Trap:trap,Tempo:tempo,Guard:guard,[label]:policy}[name.split(' ')[0]]
      for(const [i,row] of rows.entries()){
        assert.equal(row.seed,first+(mirror?i:i>>1))
        assert.equal(row.seat,mirror?0:i%2)
        assert.equal(row.limit,1500)
        if(name==='Guard')assert.deepEqual(row.intervals,[])
        let end=-1
        for(const [a,b] of row.intervals||[]){
          assert.ok(a>end&&b>a&&b<=row.ticks)
          end=b
        }
      }
      const sample=rows.find(g=>g.seat===1&&g.intervals?.length)||rows[0]
      assert.deepEqual(duel({...sample,policies:[p,mirror?p:tempo]}),sample)
    }
  })
}
test('Shifted control takes the next start from the same seat',()=>{
  const {games}=read('dashboard/s6-schedule.json')
  const {results:{Hunt:rows}}=read('dashboard/s6-hunt.json')
  const hunt=read('models/hunt.json')
  assert.equal(games.length,rows.length)
  for(const [i,g] of games.entries()){
    const other=rows[(i+2)%rows.length]
    assert.equal(g.seat,other.seat)
    assert.notEqual(g.seed,other.seed)
    assert.equal(g.seed,rows[i].seed)
    if(i===0||i===159){
      const p={...hunt,gate:{...hunt.gate,schedule:other.intervals}}
      assert.deepEqual(duel({...g,policies:[p,tempo]}),g)
    }
  }
})

test('Pivot preserves Trap before its decision and uses new starts for the final panel',()=>{
  const starts=[13000003,13000004,13000005]
  for(const seed of starts){
    const opts={seed,limit:100}
    const base=duel({...opts,policies:[trap,tempo]})
    const variant=duel({...opts,policies:[{...trap,opening:{at:100,choice:1}},tempo]})
    const {sample,intervals,...game}=variant
    assert.deepEqual(intervals,[])
    assert.deepEqual(game,base)
  }
  const pivot=read('models/pivot.json')
  const {usage,selection,best,results}=read('dashboard/s6-pairs.json')
  assert.equal(usage.jobs,4064)
  assert.equal(pivot.opening.threshold,selection[best].threshold)
  for(const [key,rows] of Object.entries(results)){
    const p=key.startsWith('Pivot')?pivot:trap,mirror=key.endsWith('mirror')
    assert.equal(rows.length,mirror?96:192)
    for(const [i,g] of rows.entries()){
      assert.equal(g.seed,13200000+(mirror?i:i>>1))
      assert.equal(g.seat,mirror?0:i%2)
    }
    const sample=rows.find(g=>g.intervals?.length)||rows[0]
    assert.deepEqual(duel({...sample,policies:[p,mirror?p:tempo]}),sample)
  }
})
