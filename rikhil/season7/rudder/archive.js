// Save the two real trajectories per seat. The third policy changes only
// the branch selected from the common delivered prefix.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {modes} from '../polar/bench.js'
import {interval} from '../stats.js'
import {roster} from '../equinox/recipe.js'
import {variants} from './fit.js'
import {schedule,reference} from './game.js'
import {summarizePairs} from './verify.js'
import {arms} from './search.js'
const get=k=>read('season7/rudder/'+k+'.json')
const changed=get('challenge'),result=get('confirmation')
const base=get('local'),safe=get('safe')
const roster2={Triplet:roster.Triplet,...changed.challengers,...variants(1758600000,8)}
const players={Windrose:reference,Rudder:{...reference,rudder:base},Safe:{...reference,rudder:safe}}
export const spec={players,bench:roster2,n:result.n,seed:1759000000,conditions:Object.keys(modes),limit:1500}
const tasks=[...schedule(spec.seed,spec.n,spec.bench,spec.conditions)]
const encode=g=>[g.result,g.ticks,...g.hp,g.changed]
function expand([r,t,a,b,changed],task,at,id){
  assert.ok([a,b].every(Number.isFinite)&&r===Number(a>0)-Number(b>0))
  assert.ok(Number.isInteger(t)&&t>0&&t<=spec.limit)
  assert.ok(Number.isInteger(changed)&&changed>=0&&changed<=t)
  assert.ok(at===null?changed===0&&id===null:Number.isInteger(at)&&at>=0&&at<t&&Object.hasOwn(base,id))
  const timeout=a>0&&b>0
  if(timeout)assert.equal(t,spec.limit)
  return {...task,result:r,ticks:t,hp:[a,b],timeout,changed,id,at}
}
export function verify(packet=get('records')){
  assert.deepEqual(safe,{...base,sampled:arms.Keep})
  assert.equal(packet.hash,digest(spec))
  assert.equal(packet.rows.length,tasks.length)
  const rows={Windrose:[],Rudder:[],Safe:[]}
  let jobs=0,ticks=0
  for(const [i,[at,id,x,y]] of packet.rows.entries()){
    const q=tasks[i],a=expand(x,q,at,id),b=expand(y,q,at,id)
    assert.equal(a.changed,0)
    if(!b.changed)assert.deepEqual(b,a)
    const z=id==='sampled'?a:b
    rows.Windrose.push(a);rows.Rudder.push(b);rows.Safe.push(z)
    jobs+=2;ticks+=a.ticks+b.ticks
    if(q.seed%16===0){jobs++;ticks+=z.ticks}
  }
  assert.deepEqual({jobs,ticks},result.usage)
  const {Windrose,Rudder,Safe}=rows
  assert.deepEqual(summarizePairs({Windrose,Rudder:Safe}),result.stats)
  assert.deepEqual(interval(Safe,Rudder,4000,1750000000),result.vsPrimary)
  return rows
}
export function ledger(packet=get('records')){
  const a=get('audit')
  const stages={screen:packet.screen,train:get('search').usage,verification:get('verification').usage,
    controls:a.usage,timing:a.costUsage,adversaries:changed.train,challenge:changed.usage,
    ablation:get('ablation').usage,confirmation:result.usage}
  const total={jobs:0,ticks:0}
  for(const u of Object.values(stages))for(const k of Object.keys(total)){
    assert.ok(Number.isSafeInteger(u[k])&&u[k]>0)
    total[k]+=u[k]
  }
  return {stages,total}
}
if(import.meta.main){
  if(process.argv[2]==='export'){
    const raw=read('runs/s7/rudder-safe.json')
    const screen=Object.values(read('runs/s7/rudder-1750100000.json')).flat()
    const packet={hash:digest(spec),rows:raw.Windrose.map((q,i)=>[q.at,q.id,encode(q),encode(raw.Rudder[i])]),
      screen:{jobs:screen.length,ticks:screen.reduce((s,g)=>s+g.ticks,0)}}
    assert.deepEqual(verify(packet),raw)
    save('season7/rudder/records.json',packet)
  }
  console.log(verify().Safe.length,ledger().total)
}
