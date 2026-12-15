import {read,save} from '../../season6/common.js'
import {options} from '../../season6/duel.js'
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {createPosterior} from './index.js'
import {recipe} from '../intercept/config.js'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
const local=k=>read('season7/'+k+'.json')
const medium=local('posterior/medium'),Intercept=local('intercept/local'),Orbitals=local('orbitals/local')
const Medium={...Intercept,intercept:{...Intercept.intercept,net:medium}}
const ensemble=mode=>({...Orbitals,posterior:{medium,mode}})
const players={adaptive:ensemble('adaptive'),fixed:ensemble('fixed'),Intercept,Medium,Orbitals}
const {held,modes,pilot}=recipe()
const rivals={...held,Intercept,Orbitals}
const games=[]
for(let i=0;i<2;i++)for(const condition of modes)for(const enemy in rivals){
  const seed=1410000000+games.length/2
  for(const seat of [0,1])games.push({seed,condition,enemy,seat})
}
if(!isMainThread){
  const make=duelWorker()
  for(let i=workerData;i<games.length;i+=3){
    const {seed,condition,enemy,seat}=games[i],other=rivals[enemy]
    for(const [id,p] of Object.entries(players)){
      const builds=[p.build,other.build]
      if(seat)builds.reverse()
      const sim=make(options(seed,condition),({open:'spread',arena:'arena'})[condition]??'center',builds)
      const side=sim.profile.side
      const agent=p.posterior?createPosterior(p,side,createAgent(pilot,side)):createAgent(p,side)
      const bots=[agent,createAgent(other,side)]
      if(seat)bots.reverse()
      let f=sim.observe(),t=0,hp=sim.audit(),ms=0
      while(t<1500&&hp.every(x=>x.health>0)){
        const actions=[]
        const start=performance.now()
        actions[seat]=agent(f[seat])
        ms+=performance.now()-start
        actions[1-seat]=bots[1-seat](f[1-seat])
        f=sim.step(actions)
        hp=sim.audit()
        t++
      }
      const result=Number(hp[seat].health>0)-Number(hp[1-seat].health>0)
      parentPort.postMessage({i,id,result,t,ms,sample:agent.sample?.()})
    }
  }
}else{
  const rows=[],start=performance.now()
  await Promise.all([0,1,2].map(workerData=>new Promise((resolve,reject)=>{
    new Worker(new URL(import.meta.url),{workerData}).on('message',r=>rows.push(r)).on('error',reject).on('exit',code=>code?reject(Error(String(code))):resolve())
  })))
  const report={seconds:(performance.now()-start)/1000,games:rows.length,ticks:rows.reduce((n,r)=>n+r.t,0),players:{}}
  for(const id in players){
    const group=rows.filter(r=>r.id===id).sort((a,b)=>a.i-b.i)
    const ticks=group.reduce((n,r)=>n+r.t,0)
    const counts=[1,0,-1].map(v=>group.filter(r=>r.result===v).length)
    const us=group.reduce((n,r)=>n+r.ms,0)*1000/ticks
    const updates=group.reduce((n,r)=>n+(r.sample?.updates??0),0)
    console.log(id,counts,us,updates)
    report.players[id]={counts,ticks,us,updates,records:group.map(r=>[r.result,r.t])}
  }
  console.log(report.seconds,report.games,report.ticks)
  save('season7/posterior/evidence.json',report)
}
