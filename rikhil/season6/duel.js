// Level-45 matches. Read true HP for adjudication even if a camera is delayed.
import { build } from '../season7/builds.js'
import { duelWorker } from '../sim/episode.js'
import { createAgent } from '../season4/agents.js'
import { rng } from '../sim/engine.js'
import { loadNet, createBooster, boosterBuild } from '../versus/booster.js'

let make
const nets = {}
const net = w => nets[w.booster] ??= loadNet(w.booster)
export function options(seed, condition = 'standard') {
  const p = {seed, side:3000}
  if (condition === 'lag') Object.assign(p,{inputTicks:1,viewTicks:1,jitterTicks:1})
  else if (condition === 'physics') {
    const r=rng(seed ^ 0xc1aa5)
    for (const k of ['reloadScale','movementScale','damageScale','projectileSpeedScale']) p[k]=.95+.1*r()
  } else if (condition === 'open') p.side=4000
  else if (condition === 'wide') p.side=6000
  else if (condition === 'danny' || condition === 'arrival') {
    // Danny's duel training format at stock physics: a 5,000–8,000 arena with 50–130 shapes.
    const r=rng(seed ^ 0xda22e)
    p.side=Math.round(5000+3000*r())
    p.shapes=50+Math.floor(81*r())
    if(condition==='arrival') p.inputTicks=2
  }
  else if (condition !== 'standard' && condition !== 'arena') throw Error('Unknown condition '+condition)
  return p
}

export function duel({seed, condition='standard', seat=0, policies, limit=1500, stride=0}) {
  // A policy {booster: weights} is Danny's PPO Booster, see versus/booster.js.
  const builds=policies.map(w=>w.booster ? boosterBuild(net(w)) : w.build ? build(w.build.tank,w.build.stats) : undefined)
  if (seat) builds.reverse()
  const layout={arena:'arena',danny:'spread',open:'spread',arrival:'arrival'}[condition] ?? 'center'
  const sim=(make ??= duelWorker())(options(seed,condition),layout,builds)
  const bots=policies.map(w=>w.booster ? null : createAgent(w, sim.profile.side))
  if (seat) bots.reverse()
  bots.forEach((bot,i)=>{
    if (bot) return
    const {e,clients}=sim.server()
    bots[i]=createBooster(net(policies[seat ? 1-i : i]),{e,game:e.game,client:clients[i],limit,
      delay:condition==='arrival'?2:0})
  })
  const order=a=>seat ? [a[1],a[0]] : a
  const finish=sim.watchDamage()
  const trace=[], intervals=[], decisions=[]
  let f=sim.observe(), t=0, state=sim.audit()
  const take=()=>{
    const a=sim.telemetry()
    trace.push([t,...order(state).map(p=>[Math.round(p.x),Math.round(p.y),Math.round(p.health)]),
      a.objects.filter(o=>o[2]===0||o[2]===1).map(([x,y,k,r])=>[x,y,k^seat,r])])
  }
  if (stride) take()
  const held=[null,null]
  while (t<limit && state[0].health>0 && state[1].health>0) {
    // A direct-input Booster returns null and manages its own sampling
    // and delay. Camera policies hold their last command between frames.
    for(let i=0;i<2;i++){
      if(condition!=='arrival'||t%2===0||held[i]===null)held[i]=bots[i](f[i])
    }
    f=sim.step(held)
    const pilot=bots[seat]
    // Training rewards are computed here, outside both controllers.
    const sample=pilot.pull?.()
    if(sample)decisions.push({...sample,t,hp:order(state.map(p=>p.health))})
    const decision=pilot.decision?.()
    if(decision&&policies[0].horizon.collect){
      decisions.push({...decision,t,hp:order(state.map(p=>p.health))})
    }
    if(pilot.committed?.()){
      if(intervals.at(-1)?.[1]===t)intervals.at(-1)[1]++
      else intervals.push([t,t+1])
    }
    t++
    state=sim.audit()
    if (stride && t%stride===0) take()
  }
  if (stride && trace.at(-1)[0]!==t) take()
  const hp=order(state.map(p=>p.health))
  const dmg=order(finish())
  const result=Number(hp[0]>0)-Number(hp[1]>0)
  return {...(decisions.length?{decisions}:{}),...(bots[seat].sample?{sample:bots[seat].sample()}:{}),...(bots[seat].committed?{intervals}:{}),seed,seat,condition,ticks:t,limit,result,timeout:hp[0]>0&&hp[1]>0,
    hp,hurt:dmg.map(d=>d.enemy),first:dmg.map(d=>d.firstEnemy),...(stride ? {trace}:{})}
}
