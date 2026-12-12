import {test} from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {createEpisode} from '../sim/episode.js'
import {createScout} from '../season2/policy.js'
import {metaGame} from '../season2/league.js'
import {rollout} from '../duel/rollout.js'

const load=k=>JSON.parse(readFileSync(new URL('../dashboard/'+k+'.json',import.meta.url)))

test('curriculum reset uses legal upgrades and no passive XP',()=>{
  const sim=createEpisode({seed:22,shapes:0,startLevel:30})
  const agent=createScout(load('relay'))
  let [f]=sim.observe()
  const score=f.score
  assert.equal(f.tank,0)
  assert.equal(f.level,30)
  assert.equal(f.points,28)
  for(let i=0;i<35;i++) [f]=sim.step([agent(f)])
  assert.equal(f.tank,3)
  assert.equal(f.score,score)
  assert.equal(f.points,0)
  assert.equal(f.stats.reduce((a,b)=>a+b),28)
  assert.throws(()=>createEpisode({startLevel:46}))
})

test('regret matching handles cycles, dominance and incomplete matchups',()=>{
  const r=metaGame(3,[{a:0,b:1,result:1},{a:1,b:2,result:1},{a:2,b:0,result:1}])
  assert.ok(r.weights.every(w=>Math.abs(w-1/3)<1e-6))
  assert.ok(metaGame(2,[{a:0,b:1,result:1}]).weights[0]>.99)
  assert.throws(()=>metaGame(2,[]))
})

test('published Relay reproduces a held-out small-map game',()=>{
  const game=load('response').matches[2][0]
  const {players,ticks}=rollout(createEpisode,{seed:game.seed,side:7000,shapes:100},
    [load('relay'),load('penta')],4500)
  assert.equal(ticks,game.ticks)
  assert.deepEqual(players,game.players)
})
test('large-map Relay is the selected Scout and holdouts are disjoint',()=>{
  const {compact,...scout}=load('relay')
  assert.deepEqual(scout,load('farmer'))
  const {solo}=load('s2'),fresh=load('fresh')
  const all=[...fresh,...solo.Scout]
  assert.equal(new Set(all.map(g=>g.seed)).size,10)
  for(const r of all){
    const p=r.players[0]
    assert.equal(p.tank,14)
    assert.equal(p.milestones[14],r.ticks)
    assert.ok(p.milestones[1]<p.milestones[3] && p.milestones[3]<p.milestones[14])
    assert.equal(p.stats.reduce((a,b)=>a+b),33)
  }
})

test('XP audit counts a contested polygon once and removes its hooks', async ()=>{
  const {watchFarm} = await import('../sim/farm-audit.js')
  class Living {
    healthData={values:{health:10}}
    receiveDamage(source, amount) {
      if ((this.healthData.values.health -= amount)<=0) source.relationsData.values.owner.onKill(this)
    }
  }
  class Shape extends Living {}
  class Crasher extends Shape {}
  class Player {
    constructor(camera) { this.camera=camera }
    onKill(target) { this.camera.score+=target instanceof Crasher ? 15 : 25 }
  }
  const cameras=[{score:0},{score:0}]
  const shots=cameras.map(c=>({relationsData:{values:{owner:c.player=new Player(c)}}}))
  const finish=watchFarm({Shape,Crasher},cameras,()=>5)
  const target=new Shape()
  target.receiveDamage(shots[0],6)
  target.receiveDamage(shots[1],4)
  new Crasher().receiveDamage(shots[0],10)
  const [a,b]=finish()
  assert.equal(a.crasherXP,15)
  assert.equal(a.polygonXP,0)
  assert.equal(b.shared,1)
  assert.equal(b.polygonXP,25)
  assert.equal(b.sharedXP,25)
  assert.equal(Shape.prototype.receiveDamage,Living.prototype.receiveDamage)
  assert.equal(cameras[1].player.onKill,Player.prototype.onKill)
})

test('published farming audit preserves both players and separates polygon XP from KO rewards',()=>{
  const {full,small,mirror}=load('contest')
  assert.equal(mirror.length,8)
  for(const [records, original] of [[full,load('duels')],[small,load('response').matches[2]]]){
    assert.equal(records.length,original.length)
    records.forEach(({players,ticks,seed,seat},i)=>{
      const g=original[i]
      assert.deepEqual([players,ticks,seed,seat],[g.players,g.ticks,g.seed,g.seat])
    })
  }
  for(const game of [...full,...small,...mirror]){
    assert.equal(game.farming.length,2)
    game.farming.forEach((t,i)=>{
      assert.ok(t.shared<=t.polygons && t.sharedXP<=t.polygonXP)
      assert.equal(t.first1000!==null,t.polygonXP>=1000)
      assert.equal(t.first5000!==null,t.polygonXP>=5000)
      if(!game.stress) assert.ok(Math.abs(t.polygonXP+t.crasherXP+t.otherXP-game.players[i].score)<.001)
    })
  }
})
