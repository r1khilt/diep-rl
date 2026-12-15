// One independently sampled fork time per start. Each alternative replays
// both deterministic controllers from tick zero and checks the actual prefix.
import {isDeepStrictEqual} from 'node:util'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {createAgent} from '../../season4/agents.js'
import {hp} from '../league.js'
import {createRegret,inputs} from './index.js'

// Fast strict comparison of the current camera schema, including the sorted
// entity list. No digest or rounding of commands is used for verification.
export function equalFrame(a,b){
  if(!a||!b)return a===b
  if(a.tick!==b.tick||a.alive!==b.alive||a.healthFraction!==b.healthFraction||
    a.level!==b.level||a.score!==b.score||a.tank!==b.tank||a.points!==b.points||
    a.gridX!==b.gridX||a.gridY!==b.gridY||a.stats.length!==b.stats.length||
    a.entities.length!==b.entities.length)return false
  for(let j=0;j<a.stats.length;j++)if(a.stats[j]!==b.stats[j])return false
  for(let j=0;j<a.entities.length;j++){
    const u=a.entities[j],v=b.entities[j]
    if(u.x!==v.x||u.y!==v.y||u.radius!==v.radius||u.color!==v.color||u.sides!==v.sides||u.self!==v.self)return false
  }
  return true
}

let make
export function sample(c,q){
  const {pilot,regret,horizon,finish,damage}=c
  const rival=c.rivals[q.enemy],seat=q.seat
  const roles=seat?[rival,pilot]:[pilot,rival]
  const arena={arena:'arena',open:'spread',standard:'center'}[q.mode]
  if(!arena)throw Error('Expected a lagless mirror')
  const settings=options(q.seed,q.mode),prefix=[]
  const weights={...pilot,regret}
  let at,x,ticks=0,games=0
  function play(code,reference){
    const sim=(make??=duelWorker())(settings,arena,roles.map(w=>w.build))
    const bots=roles.map(w=>createAgent(w,settings.side))
    let fork=-1
    bots[seat]=createRegret(weights,settings.side,bots[seat],(i,obs)=>{
      if(i!==q.index)return
      fork=t
      if(reference){at=t;x=obs}
      else if(at!==t||!isDeepStrictEqual(obs,x))throw Error('Divergent decision point')
      return code
    })
    let frames=sim.observe(),t=0,state=sim.audit()
    games++
    while(state[0].health>0&&state[1].health>0&&t<(fork<0?q.cut:fork+horizon)){
      const actions=[bots[0](frames[0]),bots[1](frames[1])]
      if(reference&&(fork<0||fork===t))prefix.push({frames,actions})
      else if(!reference&&t<=at){
        const saved=prefix[t]
        if(!equalFrame(frames[0],saved.frames[0])||!equalFrame(frames[1],saved.frames[1])||
           !isDeepStrictEqual(actions[1-seat],saved.actions[1-seat])||
           t<at&&!isDeepStrictEqual(actions[seat],saved.actions[seat]))throw Error('Replay prefix diverged')
      }
      frames=sim.step(actions);state=sim.audit();t++
    }
    ticks+=t
    if(!reference&&fork!==at)throw Error('Replay missed fork')
    const us=state[seat].health,them=state[1-seat].health
    const result=Number(us>0)-Number(them>0)
    const value=finish*result+damage*(us/hp(pilot)-them/hp(rival))
    return {value,result,t}
  }
  const base=play(0,true)
  if(at===undefined)return {games,ticks,skipped:true}
  if(x.length!==inputs||!x.every(Number.isFinite))throw Error('Invalid feature vector')
  const labels=q.choices.map(code=>{
    const alt=play(code,false)
    return {code,y:alt.value-base.value,score:(alt.result-base.result)/2}
  })
  return {games,ticks,at,x,labels}
}
