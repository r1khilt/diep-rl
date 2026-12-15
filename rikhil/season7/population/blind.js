// Post-freeze evaluation. Generate a fresh schedule of switches for this
// cycle, then retire it. No policy or result is imported by the trainer.
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {availableParallelism} from 'node:os'
import {once as message} from 'node:events'
import {read} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {make} from '../league.js'
import {build} from '../builds.js'
import {validate,once} from './freeze.js'
import {hash} from './population.js'
import {pack} from './boards.js'

export const environments={
  crowded:{side:5200,shapes:65,inputTicks:1,layout:'spread'},
  slow:{side:3650,inputTicks:3,viewTicks:2,layout:'arena'},
  gust:{side:4350,inputTicks:2,viewTicks:1,jitterTicks:2,movementScale:1.07,reloadScale:.94,layout:'spread'}
}
const kit=id=>read('season7/'+id+'.json')
export function draw(manifest,salt){
  const m=validate(manifest)
  const random=rng(parseInt(hash([salt,m.lock]).slice(0,8),16))
  // Both controllers see the same delivered frames. They never change tank
  // or stats; the opponent changes its behavior on a clock and health trigger.
  const spec=(a,b)=>{
    const stats=a.build
    build(stats.tank,stats.stats)
    assert.equal(stats.tank,b.build.tank)
    return {a,b:{...b,build:stats},period:31+Math.floor(random()*94),offset:Math.floor(30*random()),
      retreat:.22+.47*random(),reverse:random()<.5}
  }
  const angle=()=>({gap:160+random()*450,orbit:.5+2*random(),lead:.25+random(),drive:1.1+random()*2.5,
    avoid:2+random()*6,margin:7+random()*25})
  const buildPair=t=>spec(make(t,undefined,angle()),{...make(t),wild:{...angle(),turn:25,strafe:1.4}})
  const rivals={
    Lattice:spec(kit('formation/local'),kit('citadel/adaptive')),
    Relay:spec(kit('duelist/shadow'),kit('phase/cover')),
    Kite:spec(kit('flock/local'),make(12,undefined,angle())),
    Torrent:buildPair(29),Needle:buildPair(22),Thrust:buildPair(24)
  }
  return {lock:m.lock,salt,rivals}
}
export function switcher(spec,side){
  const a=createAgent(spec.a,side),b=createAgent(spec.b,side)
  let start
  return frame=>{
    const first=a(frame),second=b(frame)
    if(!frame?.alive)return first
    start??=frame.tick
    const phase=Math.floor((frame.tick-start+spec.offset)/spec.period)%2
    return (frame.healthFraction<spec.retreat||Boolean(phase)!==spec.reverse)?second:first
  }
}
export function referee(){
  const makeSim=duelWorker()
  return ({actor,rival,condition,seed,seat})=>{
    const {layout,...profile}=environments[condition]
    const builds=[actor.build,rival.a.build]
    const players=[createAgent(actor,profile.side),switcher(rival,profile.side)]
    if(seat){players.reverse();builds.reverse()}
    const sim=makeSim({...profile,seed},layout,builds)
    let frames=sim.observe(),hp=sim.audit(),ticks=0
    while(ticks<1500&&hp.every(p=>p.health>0)){
      frames=sim.step(players.map((act,i)=>act(frames[i])))
      hp=sim.audit()
      ticks++
    }
    return {seat,condition,seed,ticks,result:Number(hp[seat].health>0)-Number(hp[1-seat].health>0)}
  }
}
if(!isMainThread&&workerData?.populationBlind){
  const play=referee()
  parentPort.on('message',task=>parentPort.postMessage(play(task)))
}
export async function examine(m,drawn,workers){
  validate(m)
  assert.equal(drawn.lock,m.lock)
  const {seed,n,modes}=m.schedule.blind
  const pool=Array.from({length:workers},()=>new Worker(new URL(import.meta.url),{workerData:{populationBlind:true}}))
  let jobs=0,ticks=0
  const scores={}
  try{
    for(const [name,actor] of Object.entries(m.players)){
      const tasks=modes.flatMap((condition,i)=>Object.values(drawn.rivals).flatMap(rival=>
        Array.from({length:n*2},(_,j)=>({actor,rival,condition,seed:seed+10000*i+(j>>1),seat:j%2}))))
      const rows=[]
      let index=0
      await Promise.all(pool.map(async w=>{
        while(index<tasks.length){
          const i=index++
          const reply=message(w,'message')
          w.postMessage(tasks[i])
          const [g]=await reply
          rows[i]=g
          ticks+=g.ticks;jobs++
        }
      }))
      scores[name]=pack(rows,drawn.rivals,m.schedule.blind)
    }
  }finally{await Promise.all(pool.map(w=>w.terminate()))}
  return {lock:m.lock,draw:hash(drawn),scores,usage:{workers,jobs,ticks}}
}
if(isMainThread&&import.meta.main){
  const [tag='cycle1',flag]=process.argv.slice(2)
  assert.match(tag,/^[a-z0-9-]+$/i)
  const root='runs/s7/pop-'+tag,m=validate(read(root+'-lock.json'))
  if(flag!=='resume')once(root+'-draw.json',draw(m,randomBytes(16).toString('hex')))
  const drawn=read(root+'-draw.json')
  assert.equal(hash(drawn),hash(draw(m,drawn.salt)))
  const out=await examine(m,drawn,Math.min(Number(process.env.S4_MAX_WORKERS||3),availableParallelism()))
  once(root+'-blind.json',out)
  console.log('Blind check complete',out.usage)
}
