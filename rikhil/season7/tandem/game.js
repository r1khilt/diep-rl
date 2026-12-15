import assert from 'node:assert/strict'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {createAgent} from '../../season4/agents.js'
import {attach} from '../throughput/view.js'
import {modes} from '../polar/bench.js'
import {profile,receiver} from '../transfer/stress.js'
import {createTandem,names} from './index.js'
import {createLuff} from '../luff/index.js'
import {route} from '../fjord/index.js'
import {enumerate} from '../fjord/tree.js'

let make
export function play(c,task,code,view='silent'){
  const {seat,seed,condition,enemy}=task
  const rival=c.bench[enemy],pilot=c.pilot
  const order=a=>seat?[a[1],a[0]]:a
  const mode=modes[condition],p=options(seed,mode.condition)
  if(mode.transport){
    const {inputTicks,viewTicks,jitterTicks}=profile(mode.transport)
    Object.assign(p,{inputTicks,viewTicks,jitterTicks})
  }
  const layout={open:'spread',danny:'spread',arena:'arena'}[mode.condition]??'center'
  const sim=attach((make??=duelWorker())(p,layout,order([pilot.build,rival.build])),view)
  let frames=sim.observe(),state=sim.audit(),ticks=0
  const initial=order(state.map(g=>g.health))
  let history=[],at=null
  const capture=(xs,t,stage)=>{
    if(c.family==='fjord'){
      assert.equal(history.length,stage)
      history.push([t,xs.map(x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength).toString('base64'))])
      return code[stage]
    }
    assert.equal(at,null)
    at=t
    history=xs.map(x=>Buffer.from(x.buffer).toString('base64'))
    return code
  }
  const base=createAgent(c.family==='fjord'?route(pilot,c.router,capture):pilot,p.side)
  const main=c.family==='fjord'?base:c.family==='luff'?createLuff(c.router,p.side,base,pilot.build.stats[4],capture):
    createTandem(c.router,p.side,base,createAgent,capture)
  const actors=order([main,createAgent(rival,p.side)])
  const peers=mode.transport&&actors.map((a,i)=>receiver(a,seed,i,mode.transport))
  while(ticks<c.limit&&state.every(q=>q.health>0)){
    frames=sim.step(actors.map((a,i)=>peers?peers[i].sample(frames[i],ticks):a(frames[i])))
    state=sim.audit()
    ticks++
  }
  const [a,b]=order(state.map(s=>s.health))
  return {history,at,row:[Number(a>0)-Number(b>0),ticks,Math.round(1000*(a/initial[0]-b/initial[1]))]}
}
export function group(c,task,view){
  const {seed,seat}=task
  if(c.family==='fjord')return {seed,seat,at:null,...enumerate(codes=>play(c,task,codes,view))}
  const {history,at,row}=play(c,task,0,view)
  const rows=[row]
  // Without a choice every potential continuation equals the original game.
  if(at!==null)for(let i=1;i<names.length;i++){
    const next=play(c,task,i,view)
    assert.equal(at,next.at)
    assert.deepEqual(next.history,history)
    rows.push(next.row)
  }
  return {seed,seat,at,history,rows}
}
