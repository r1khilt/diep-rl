// These short games test perception, not win rates. The estimator sees only
// the viewer's delivered frames. The driver knows the label for scoring.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {read,save,file} from '../../season6/common.js'
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {options} from '../../season6/duel.js'
import {modes} from '../polar/bench.js'
import {receiver,profile} from '../transfer/stress.js'
import {attach} from '../throughput/view.js'
import {sweep,allocation,player} from '../ballast/recipe.js'
import {Variable} from '../sirocco/extension.js'
import {digest} from '../matched.js'
import {gauge} from './gauge.js'

const controls=[...Array.from({length:7},(_,k)=>sweep['Plain'+k]),sweep.Windrose]
const altered=controls.map((_,i)=>player(allocation(i,1),{},Variable))
export const tests={
  sample:{seed:1970010000,opponents:controls,actor:sweep.Plain5,n:1,limit:120},
  refit:{seed:1970010000,opponents:controls,actor:sweep.Plain5,n:1,limit:120,carry:.9},
  changed:{seed:1970020000,opponents:altered,actor:Variable,n:3,limit:144,carry:.9}
}
export function schedule(c){
  const tasks=[]
  let seed=c.seed
  for(const condition of Object.keys(modes))for(const [level,w] of c.opponents.entries()){
    assert.equal(w.build.stats[4],level)
    for(let i=0;i<c.n;i++,seed++)for(const seat of [0,1])tasks.push({condition,level,seed,seat})
  }
  return tasks
}
let make
const checkpoints=[32,64,96,120]
export function play(c,{condition,level,seed,seat},view='silent'){
  const m=modes[condition],transport=m.transport??{}
  const {inputTicks,viewTicks,jitterTicks}=profile(transport)
  const p={...options(seed,m.condition),inputTicks,viewTicks,jitterTicks}
  const layout={open:'spread',danny:'spread',arena:'arena'}[m.condition]??'center'
  const roster=[c.actor,c.opponents[level]]
  if(seat)roster.reverse()
  const sim=attach((make??=duelWorker())(p,layout,roster.map(w=>w.build)),view)
  const bots=roster.map(w=>createAgent(w,p.side)),eye=gauge(c.carry??0)
  let last
  const peers=bots.map((a,i)=>receiver(f=>{if(i===seat)last=eye(f);return a(f)},seed,i,transport))
  let frames=sim.observe(),state=sim.audit(),ticks=0
  const snap=[]
  while(ticks<c.limit&&state.every(q=>q.health>0)){
    frames=sim.step(peers.map((peer,i)=>peer.sample(frames[i],ticks)))
    state=sim.audit()
    ticks++
    if(checkpoints.includes(ticks))snap.push(!last?.confirmed||last.level===undefined?null:
      [Math.round(1000*last.level),last.accepted,last.n,last.at])
  }
  return {ticks,snap}
}
export function verify(c,p){
  const tasks=schedule(c)
  assert.equal(p.hash,digest(c))
  assert.equal(p.rows.length,tasks.length)
  let total=0
  const out=p.rows.map(({ticks,snap},i)=>{
    assert.ok(Number.isSafeInteger(ticks)&&ticks>0&&ticks<=c.limit)
    total+=ticks
    assert.equal(snap.length,checkpoints.filter(t=>t<=ticks).length)
    for(const [k,row] of snap.entries())if(row!==null){
      assert.ok(row.length===4&&row.every(Number.isSafeInteger))
      const [v,ok,n,at]=row
      assert.ok(0<=v&&v<=7000&&ok>0&&ok<=n&&n<=48&&at>=0&&at<=checkpoints[k])
    }
    return {...tasks[i],ticks,snap}
  })
  assert.deepEqual(p.usage,{jobs:tasks.length,ticks:total})
  return out
}
export function score(rows,index,min=3){
  let seen=0,ready=0,exact=0,close=0,error=0,split=0
  for(const {level,snap} of rows){
    if(index>=snap.length)continue
    seen++
    const q=snap[index]
    if(!q||q[1]<min)continue
    const l=q[0]/1000
    ready++
    error+=Math.abs(l-level)
    exact+=+(Math.round(l)===level)
    close+=+(Math.abs(l-level)<=1)
    split+=+((l>=4.5)===(level>=5))
  }
  return {seen,ready,exact,close,split,mae:ready?error/ready:null}
}
if(import.meta.main){
  const [op,id]=process.argv.slice(2)
  const dest='season7/knot/'+id+'.json'
  assert.ok(Object.hasOwn(tests,id)&&['run','report'].includes(op))
  const c=tests[id]
  if(op==='run'){
    assert.ok(!existsSync(file(dest)))
    const rows=schedule(c).map(task=>play(c,task))
    const p={hash:digest(c),rows,usage:{jobs:rows.length,ticks:rows.reduce((s,q)=>s+q.ticks,0)}}
    verify(c,p)
    save(dest,p)
  }
  const p=read(dest),rows=verify(c,p)
  console.log(id,p.usage)
  for(const [i,t] of checkpoints.entries())console.log(t,JSON.stringify(score(rows,i)))
  for(const [k,group] of Object.entries(Object.groupBy(rows,r=>r.condition)))console.log(k,JSON.stringify(score(group,2)))
}
