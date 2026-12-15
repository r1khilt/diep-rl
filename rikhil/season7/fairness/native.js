// Optional audit of the sibling's scripted panel. No source files are modified.
// Passive runs return exactly the command produced by BotBrain. The paired
// substitution replaces only seat one's command, after BotBrain has run.
import assert from 'node:assert/strict'
import {compileAway,referee} from '../away.js'
import {createAgent} from '../../season4/agents.js'
import {z,types,build} from '../builds.js'

const hook=Symbol.for('s7.fairness.probe')
function inject(source,marker,code){
  assert.equal(source.split(marker).length,2,'Unsupported sibling version at '+marker)
  return source.replace(marker,code)
}

export function instrument(source=compileAway()){
  const marker='const d = slot.brain.decide(game, world, slot.player, cfg.frame_skip);'
  const probe='globalThis[Symbol.for("s7.fairness.probe")]'
  let code=inject(source,marker,marker.replace('const d','let d')+
    'if(s===1)d='+probe+'.decide(inst,slot,d,captureFor,toInputs);')
  const fired='ShotHooks.fire = (b) => {'
  code=inject(code,fired,fired+probe+'.fire(b);')
  const damage='const lost = Math.max(0, before - Math.max(0, tank.healthData.values.health));'
  code=inject(code,damage,damage+probe+'.damage(source,tank,lost);')
  const play=referee(code)
  return (job,alternate)=>{
    assert.ok(!job.mode||job.mode==='script')
    let controller,rival,player,setup
    const activity={calls:0,move:0,fire:0,created:0,selfDamage:0,inflicted:0,contacts:0}
    assert.equal(globalThis[hook],undefined)
    // Auto turrets and Factory minions can own shots. Follow the physical
    // owner chain even if the first volley lost its team label at spawn.
    const owned=q=>{
      for(let i=0;q&&i<6;i++,q=q.relationsData?.values.owner){
        if(q===rival)return true
      }
      return false
    }
    globalThis[hook]={
      decide(inst,slot,d,captureFor,toInputs){
        const {game,slots}=inst
        const me=slot.player,c=me.camera.cameraData.values
        if(!setup){
          rival=me.tank;player=slots[0].player.tank
          assert.equal(inst.handicap,0)
          assert.equal(slot.brain.moveProb,1)
          assert.equal(slot.brain.fireProb,1)
          for(const {player:p} of slots){
            const camera=p.camera.cameraData.values,t=p.tank,h=t.healthData.values
            assert.equal(camera.level,45)
            assert.equal(camera.statsAvailable,0)
            assert.equal(h.health,h.maxHealth)
            assert.equal(h.maxHealth,138+20*camera.statLevels.values[6])
            assert.ok(Math.abs(camera.FOV-z*types[t.currentTank].fieldFactor)<1e-8)
          }
          const side=Math.round(game.arena.arenaData.values.rightX-game.arena.arenaData.values.leftX)
          const point=t=>[t.positionData.values.x,t.positionData.values.y]
          setup={side,positions:[point(player),point(rival)],build:build(rival.currentTank,Array.from(c.statLevels.values)),
            dodges:slot.brain.dodges,noise:slot.brain.aimNoise,style:slot.brain.archetype}
          assert.equal(setup.build.tank,job.enemy)
          if(alternate){
            assert.deepEqual(alternate.build,setup.build,'Substitution changed the equipped build')
            controller=createAgent(alternate,side)
          }
        }
        if(controller){
          const view=captureFor(game,me,game.tick-inst.startTick)
          const action=controller(view.frame)
          assert.ok(!action.alternate,'Unsupported alternate input')
          d=toInputs(view,action)
        }
        assert.ok([d.mx,d.my,d.aimX,d.aimY].every(Number.isFinite))
        activity.calls++
        if(d.mx||d.my)activity.move++
        if(d.fire)activity.fire++
        activity.contacts=me.contacts
        return d
      },
      fire(b){if(owned(b))activity.created++},
      damage(source,target,amount){
        if(source!==rival&&owned(source)&&target===rival)activity.selfDamage+=amount
        if(owned(source)&&target===player)activity.inflicted+=amount
      }
    }
    try{return {result:play(job),setup,activity}}
    finally{delete globalThis[hook]}
  }
}
