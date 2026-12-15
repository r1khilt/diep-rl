// Fresh primary-only comparison. No dependency on the secondary simulator.
import {once} from 'node:events'
import {isMainThread,parentPort,Worker,workerData} from 'node:worker_threads'
import {read,save} from '../../season6/common.js'
import {stress} from '../transfer/stress.js'

export const factories=['Scaled','Quay','Pincer']
export const rivals=['Aurora','Bastion','Northstar','Kestrel','Maple','Snare']
const models={
  Scaled:read('season7/garrison/local.json'),Quay:read('season7/quay/balanced.json'),
  Pincer:read('season7/pincer/early.json'),Bastion:read('season7/bastion/local.json'),
  Snare:read('season7/exploiters/snare.json'),
  ...Object.fromEntries(['Aurora','Northstar','Kestrel','Maple'].map(k=>[k,read('models/'+k.toLowerCase()+'.json')]))
}
const timing={inputTicks:2,stride:2}
export const modes={
  standard:{condition:'standard'},far:{condition:'open',transport:timing},
  sampled:{condition:'danny',transport:timing}
}
export const confirmationRivals=rivals.filter(k=>k!=='Northstar')
export function plan(confirm=false){
  const jobs=[]
  const count=confirm?64:16
  for(const [i,player] of factories.entries()){
    if(confirm&&player==='Scaled')continue
    for(const enemy of confirm?confirmationRivals:[...factories.slice(i+1),...rivals]){
      const offset=confirm?1332000000:factories.includes(enemy)?1330000000:1331000000
      for(const [m,condition] of Object.keys(modes).entries())for(let j=0;j<count;j++)
        for(const seat of [0,1])jobs.push({player,enemy,condition,seed:offset+count*m+j,seat,limit:1500})
    }
  }
  return jobs
}
export function duel({player,enemy,condition,seed,seat,limit}){
  const g=stress({seed,seat,limit,policies:[models[player],models[enemy]],...modes[condition]})
  return [g.result,g.ticks,+g.timeout]
}
if(!isMainThread&&workerData?.garrison)
  parentPort.on('message',job=>parentPort.postMessage(duel(job)))
if(isMainThread&&import.meta.main){
  const n=Math.min(3,Number(process.env.S4_MAX_WORKERS||3),Number(process.env.S4_WORKERS||3))
  if(!Number.isInteger(n)||n<1)throw Error('Invalid worker limit')
  const confirm=process.argv[2]==='--confirm'
  if(process.argv.length!==(confirm?3:2))throw Error('Usage: node season7/garrison/challenge.js [--confirm]')
  const jobs=plan(confirm),out=[],start=performance.now()
  const team=Array.from({length:n},()=>new Worker(new URL(import.meta.url),{workerData:{garrison:true}}))
  let index=0,done=0,ticks=0
  try{
    await Promise.all(team.map(async w=>{
      while(index<jobs.length){
        const i=index++
        w.postMessage(jobs[i])
        const [triple]=await once(w,'message')
        out[i]=triple
        ticks+=triple[1]
        if(++done%96===0)console.error({done,ticks,seconds:(performance.now()-start)/1000})
      }
    }))
    save(confirm?'runs/s7/garrison-confirm.json':'runs/s7/garrison-fresh.json',out)
  }finally{await Promise.all(team.map(w=>w.terminate()))}
}
