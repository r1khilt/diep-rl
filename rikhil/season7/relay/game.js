// Enumerate every possible first takeover. No controller sees simulation
// audits. The pilot trajectory itself is the branch that rejects all offers.
import assert from 'node:assert/strict'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {createAgent} from '../../season4/agents.js'
import {modes} from '../polar/bench.js'
import {profile,receiver} from '../transfer/stress.js'
import {attach} from '../throughput/view.js'
import {createRelay} from './index.js'

let make
export function play(c,task,pick=-1,view='silent'){
  const {seed,seat,condition,enemy}=task
  const {pilot,router,limit}=c,foe=c.bench[enemy]
  const order=a=>seat?[a[1],a[0]]:a
  const mode=modes[condition],p=options(seed,mode.condition)
  if(mode.transport){
    const {inputTicks,viewTicks,jitterTicks}=profile(mode.transport)
    Object.assign(p,{inputTicks,viewTicks,jitterTicks})
  }
  const layout={open:'spread',danny:'spread',arena:'arena'}[mode.condition]??'center'
  const sim=attach((make??=duelWorker())(p,layout,order([pilot.build,foe.build])),view)
  const history=[]
  const actor=createRelay(router,p.side,createAgent(pilot,p.side),pilot.build.stats[4],(x,t,i)=>{
    assert.equal(i,history.length)
    history.push([t,Buffer.from(x.buffer,x.byteOffset,x.byteLength).toString('base64')])
    return i===pick
  })
  const actors=order([actor,createAgent(foe,p.side)])
  const peers=mode.transport&&actors.map((a,i)=>receiver(a,seed,i,mode.transport))
  let f=sim.observe(),state=sim.audit(),ticks=0
  const initial=order(state.map(v=>v.health))
  while(ticks<limit&&state.every(q=>q.health>0)){
    f=sim.step(actors.map((a,i)=>peers?peers[i].sample(f[i],ticks):a(f[i])))
    state=sim.audit()
    ticks++
  }
  const [a,b]=order(state.map(q=>q.health))
  const result=Number(a>0)-Number(b>0)
  const hp=Math.round(1000*(a/initial[0]-b/initial[1]))+0
  assert.equal(actor.sample().taken,pick===-1?null:pick)
  return {history,row:[result,ticks,hp],hp:[a,b]}
}

export function group(c,task,view){
  const {seed,seat}=task
  const {history,row}=play(c,task,-1,view),rows=[row]
  for(let i=0;i<history.length;i++){
    const next=play(c,task,i,view)
    assert.deepEqual(next.history,history.slice(0,i+1))
    rows.push(next.row)
  }
  return {seed,seat,at:null,history,rows}
}
