import {isMainThread,parentPort,Worker} from 'node:worker_threads'
import {once} from 'node:events'
import {read} from '../../season6/common.js'
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {options} from '../../season6/duel.js'
import {summarize} from '../league.js'
import {build} from '../builds.js'
export const model=id=>read('models/'+id+'.json')
export const Summit=model('summit')
const child=id=>read('season7/'+id+'.json')
export const training={Formation:child('formation/local'),Citadel:child('citadel/local'),Atlas:model('atlas')}
export const held={Forge:child('recipes/elite').bench.Forge,Bastion:child('crush/factories').Bastion,
  Quick:{...training.Citadel,build:build(52,[7,6,7,7,6,0,0,0])},
  Sprint:{...training.Formation,build:build(52,[7,5,7,7,7,0,0,0])},Snow:model('snow')}
let make
export function game({player,rival,seat,seed,condition,limit,enemy},inspect){
  const policies=seat?[rival,player]:[player,rival]
  const layout={arena:'arena',open:'spread',danny:'spread'}[condition]??'center'
  const sim=(make??=duelWorker())(options(seed,condition),layout,policies.map(p=>p.build))
  const actors=policies.map(p=>createAgent(p,sim.profile.side))
  let f=sim.observe(),s=sim.audit(),ticks=0
  while(ticks<limit&&s.every(a=>a.health>0)){
    const cmds=actors.map((bot,i)=>bot(f[i]))
    inspect?.(f[seat],cmds[seat])
    f=sim.step(cmds);s=sim.audit();ticks++
  }
  const hp=[s[seat].health,s[1-seat].health]
  return {enemy,condition,seed,seat,ticks,result:Number(hp[0]>0)-Number(hp[1]>0),timeout:hp.every(h=>h>0),hp}
}
if(!isMainThread)parentPort.on('message',job=>parentPort.postMessage(game(job)))
export function schedule(roster,conditions,seed,n,limit=1500){
  if(seed<920000000||seed+n*conditions.length>930000000||!Number.isInteger(seed)||!Number.isInteger(n)||n<1)throw Error('Invalid Harbor seed or count')
  const jobs=[]
  for(const [i,condition] of conditions.entries())for(let j=0;j<n;j++)
    for(const [enemy,rival] of Object.entries(roster))for(const seat of [0,1])
      jobs.push({seed:seed+i*n+j,enemy,rival,condition,seat,limit})
  return jobs
}
export async function pool(run,{workers=Number(process.env.HARBOR_WORKERS||2),deadline=Infinity}={}){
  if(!Number.isInteger(workers)||workers<1)throw Error('Invalid worker count')
  const threads=Array.from({length:workers},()=>new Worker(new URL(import.meta.url)))
  const usage={workers,jobs:0,ticks:0,ms:0},start=performance.now()
  const play=async(players,jobs)=>{
    const keys=Object.keys(players),out=Object.fromEntries(keys.map(k=>[k,[]]))
    let at=0
    await Promise.all(threads.map(async w=>{
      while(at<jobs.length*keys.length&&performance.now()<deadline){
        const i=at++,id=keys[Math.floor(i/jobs.length)],k=i%jobs.length
        w.postMessage({...jobs[k],player:players[id]})
        const [row]=await once(w,'message')
        usage.jobs++;usage.ticks+=row.ticks
        out[id][k]=row
      }
    }))
    usage.ms=performance.now()-start
    return at===jobs.length*keys.length?out:null
  }
  try{return await run(play,usage)}finally{await Promise.all(threads.map(w=>w.terminate()))}
}
if(import.meta.main&&isMainThread){
  const modes=['open','standard','arena','lag']
  await pool(async(play,usage)=>{
    for(const m of modes){
      const {Summit:rows}=await play({Summit},schedule(training,[m],920000000+modes.indexOf(m)*100,10))
      for(const id of Object.keys(training)){
        const games=rows.filter(g=>g.enemy===id)
        const {w,l,d}=summarize(games)
        console.log(m,id,w,l,d,games.filter(g=>g.result===-1).map(g=>[g.seed,g.seat,g.ticks]))
      }
    }
    console.log(usage)
  })
}
