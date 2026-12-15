// Replay a sample from the native panel. Recompute the option and the
// fan-clock gate from the exact same camera. No additional actor input.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {compileAway} from '../away.js'
import {isolated} from '../fairness/round.js'
import {native} from '../phase/native.js'
import {compile,sample} from '../memory/network.js'
import {tracker} from '../memory/observe.js'
import {recognize} from './index.js'
import {observe} from '../vtrace/index.js'
import {z} from '../builds.js'
export function audit(r,starts=3){
  const view=native(isolated(compileAway(),r.settle))
  const {Pulse,Kestrel}=r.players,{memory,...base}=Pulse
  assert.deepEqual(base,Kestrel)
  const seeds=[...new Set(r.rows.map(x=>x.seed))].slice(0,starts)
  const options=Array(11).fill(0),gated=Array(11).fill(0)
  let calls=0,matches=0,changed=0,delayed=0
  for(const row of r.rows){
    if(!seeds.includes(row.seed)||row.a!=='Pulse'&&row.b!=='Pulse')continue
    const {a,b,seed,seat,side}=row
    const slot=row.a==='Pulse'?seat:1-seat
    const ref=createAgent(Kestrel,side),act=compile(memory),track=tracker(base.build.tank,side)
    const detected=recognize(),watch=observe(side*z/2)
    let code=0,next=-Infinity,first
    const match=view({seed,seat,policies:[r.players[a],r.players[b]],limit:r.limit,inspect(i,f,command){
      if(i!==slot)return
      calls++
      const baseline=ref(f)
      if(['dx','dy','aimX','aimY','fire','alternate'].some(k=>baseline[k]!==command[k]))changed++
      const decide=f.tick>=next,state=track(f,baseline,code,decide)
      if(decide){
        code=sample(act(state.obs).logits).code
        options[code]++
        next=f.tick+memory.stride
      }
      const t=f.tick-(first??=f.tick),s=watch(f,t,baseline)
      if(detected(f,t)&&s){
        gated[code]++
        if(s.lag&&code>=7)delayed++
      }
    }})
    matches++
    assert.deepEqual([match.ticks,match.result],[row.ticks,row.result])
  }
  return {seeds,matches,calls,changed,options,gated,delayed}
}
if(import.meta.main){
  const out=audit(read('runs/s7/fairness-crest.json'))
  save('season7/pulse/native.json',out)
  console.log(out)
}
