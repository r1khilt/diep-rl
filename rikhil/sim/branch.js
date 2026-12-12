import { createHash } from 'node:crypto'
import { createEpisode } from './episode.js'

// Portable FFA checkpoint. Reconstructing a branch costs O(prefix length).
// Keeping inputs avoids copying a graph of native classes, timers and queues.
const fingerprint = (sim, actions) => createHash('sha256')
  .update(JSON.stringify([sim.profile,actions,sim.observe(),sim.audit(),sim.telemetry()]))
  .digest('hex')

export function recordEpisode(options) {
  const sim=createEpisode(options)
  const actions=[]
  return {
    observe:sim.observe,
    step(input) {
      const copy=structuredClone(input)
      const frames=sim.step(copy)
      actions.push(copy)
      return frames
    },
    checkpoint() {
      return {version:1,profile:sim.profile,actions:structuredClone(actions),digest:fingerprint(sim,actions)}
    }
  }
}

export function restoreEpisode(checkpoint, agents=[], auditFarm=false) {
  const {version,profile,actions,digest}=checkpoint
  if(version!==1 || !Array.isArray(actions)) throw Error('Unsupported checkpoint')
  const sim=createEpisode(profile)
  if(agents.length && agents.length!==profile.players) throw Error('Expected one policy per seat')
  const finish=auditFarm && sim.watchFarm()
  let frames=sim.observe()
  for(const input of actions) {
    // Rebuild each fresh controller's memory from its own delivered views.
    // The recorded actions remain authoritative until the branch point.
    agents.forEach((act,i)=>act(frames[i]))
    frames=sim.step(input)
  }
  if(fingerprint(sim,actions)!==digest) throw Error('Replay diverged or checkpoint was changed')
  return {sim,frames,tick:actions.length,finish}
}
