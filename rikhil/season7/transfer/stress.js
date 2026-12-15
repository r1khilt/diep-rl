// Camera-only transport stress. Keep the native ordered queues, including
// jitter, clipping and client packet coalescing. Neither seat gets an
// out-of-band observation, a loss indicator, a profile or the server clock.
import {duelWorker} from '../../sim/episode.js'
import {rng} from '../../sim/engine.js'
import {createAgent} from '../../season4/agents.js'
import {options} from '../../season6/duel.js'
import {build} from '../builds.js'

const layouts={standard:'center',arena:'arena',open:'spread',wide:'center',danny:'spread'}
const defaults={inputTicks:0,viewTicks:0,jitterTicks:0,drop:0,burst:1,stride:1}
export function profile(config={}){
  if(!config||typeof config!=='object'||Array.isArray(config))throw TypeError('Expected transport profile')
  for(const key of Object.keys(config))if(!Object.hasOwn(defaults,key))throw Error('Unknown profile field '+key)
  const p={...defaults,...config}
  for(const key of ['inputTicks','viewTicks','jitterTicks','burst','stride']){
    const low=key==='burst'||key==='stride'?1:0
    if(!Number.isInteger(p[key])||p[key]<low||p[key]>50)throw RangeError(key)
  }
  if(!Number.isFinite(p.drop)||p.drop<0||p.drop>1)throw RangeError('drop')
  return p
}

// Independent stream for each physical seat, advancing once per *source*
// frame even when the downlink coalesces a run. With burst length L, choose
// the conditional start probability to target the requested long-run loss.
export function lossMask(seed,seat,{burst,drop}){
  const draw=rng(seed ^ [0x83ba1421,0x59d74c63][seat])
  const start=drop/(burst-(burst-1)*drop)
  let next=0,remaining=0
  return tick=>{
    let lost=false
    while(next<=tick){
      const u=draw()
      if(!remaining&&u<start)remaining=burst
      lost=remaining>0
      if(lost)remaining--
      next++
    }
    return lost
  }
}

export function receiver(bot,seed,seat,settings){
  const p=profile(settings),lost=lossMask(seed,seat,p)
  const stats={startup:0,repeated:0,coalesced:0,fresh:0,dropped:0,skipped:0,used:0,
    ageSum:0,maxAge:0,maxSilent:0}
  let last=-1,silent=0
  function miss(key){
    stats[key]++
    stats.maxSilent=Math.max(stats.maxSilent,++silent)
    return null
  }
  function sample(frame,t){
    if(!frame)return miss('startup')
    const k=frame.tick
    if(!Number.isInteger(k)||k<0||k<last||k>t)throw Error('Noncausal frame')
    if(k===last)return miss('repeated')
    stats.coalesced+=k-last-1
    stats.fresh++
    last=k
    if(lost(k))return miss('dropped')
    if(t%p.stride)return miss('skipped')
    stats.used++
    stats.ageSum+=t-k
    stats.maxAge=Math.max(stats.maxAge,t-k)
    silent=0
    const action=bot(frame)
    if(!action||'stat' in action||'tank' in action)throw Error('Expected a camera-only fixed build action')
    return action
  }
  return {sample,stats}
}

let make
export function stress({seed,policies,seat=0,condition='standard',limit=1500,transport={},rivalTransport}){
  if(!Object.hasOwn(layouts,condition))throw Error('Choose a fixed layout without built-in timing')
  if((seat!==0&&seat!==1)||policies.length!==2||!Number.isInteger(limit)||limit<1)throw RangeError('Invalid match')
  const timing=({inputTicks,viewTicks,jitterTicks})=>({inputTicks,viewTicks,jitterTicks})
  const primary=profile(transport)
  const order=a=>seat?[a[1],a[0]]:a
  const players=order(policies)
  const links=order([primary,rivalTransport===undefined?primary:profile(rivalTransport)])
  const channels=rivalTransport===undefined?timing(primary):{seatTiming:links.map(timing)}
  const builds=players.map(w=>{
    if(w.booster)throw Error('Direct input bypasses the camera channel')
    return w.build?build(w.build.tank,w.build.stats):undefined
  })
  const sim=(make??=duelWorker())({...options(seed,condition),...channels},layouts[condition],builds)
  const peers=players.map((w,i)=>receiver(createAgent(w,sim.profile.side),seed,i,links[i]))
  let frames=sim.observe(),state=sim.audit(),ticks=0
  while(ticks<limit&&state.every(a=>a.health>0)){
    // A missed sample must not rebase an old mouse offset to a newer camera.
    // A null action leaves pending packets in flight and sends nothing new.
    frames=sim.step(peers.map((peer,i)=>peer.sample(frames[i],ticks)))
    state=sim.audit()
    ticks++
  }
  const hp=order(state.map(s=>s.health))
  const result=Number(hp[0]>0)-Number(hp[1]>0)
  return {seed,seat,condition,ticks,result,hp,timeout:hp[0]>0&&hp[1]>0,
    channels:order(peers.map(p=>p.stats))}
}
