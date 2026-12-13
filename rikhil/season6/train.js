// Seeded league self-play with paired seats. No validation or final seeds here.
import {existsSync} from 'node:fs'
import {withPool} from '../season4/pool.js'
import {rng} from '../sim/engine.js'
import {fixed,read,save,report,count,file} from './common.js'
import {prior,space} from './tempo.js'
const goal=Number(process.argv[2]??40)
if (!Number.isInteger(goal)||goal<1||goal>300) throw Error('Choose 1–300 generations')
const checkpoint='runs/s6/state.json'
const start={...prior,spin:1.2,distance:330}
const keys=Object.keys(space)
const vector=fn=>Object.fromEntries(keys.map(k=>[k,fn(k,space[k])]))
const state=existsSync(file(checkpoint)) ? read(checkpoint) : {
  mean:start, sigma:vector((k,b)=>b[3]),history:[],fame:[{id:0,tempo:start}],games:0,ticks:0,seconds:0
}
const population=22, elite=5, perPlayer=12
const target=goal*population*perPlayer
const saveState=(workers,stage)=>{
  save(checkpoint,state)
  save('dashboard/s6-training.json',{history:state.history,goal,population,elite,seconds:state.seconds})
  report(stage,{workers,jobs:state.games,ticks:state.ticks,ms:state.seconds*1000},
    {generation:state.history.length,goal,target})
}
const utility=g=>g.result*(1.5-.28*g.ticks/g.limit)+.32*(g.hp[0]-g.hp[1])/138+
  .18*Math.tanh((g.hurt[1]-g.hurt[0])/90)-(g.timeout?.14:0)
await withPool(async(play,usage)=>{
  saveState(usage.workers,'League self-play')
  for(let gen=state.history.length+1;gen<=goal;gen++){
    if(existsSync(file('runs/s6/STOP')))break
    const random=rng(7700000+gen)
    const normal=()=>Math.cos(2*Math.PI*random())*Math.sqrt(-2*Math.log(1-random()))
    const pool=[state.mean]
    const noise=gen%6===0?1.45:1
    while(pool.length<population)pool.push(vector((k,[,lo,hi])=>Math.max(lo,Math.min(hi,state.mean[k]+noise*state.sigma[k]*normal()))))
    const old=state.fame[Math.floor(random()*state.fame.length)]
    const task=[
      ['Vanguard',fixed.Vanguard,'standard'],
      [gen%2?'Captain2':'Commander',gen%2?fixed.Captain2:fixed.Commander,gen%3===0?'physics':'standard'],
      ['Vanguard',fixed.Vanguard,'lag'],
      ['Current',{tempo:state.mean},'standard'],
      ['Orbit',{tempo:start},gen%3===1?'lag':'standard'],
      ['G'+old.id,{tempo:old.tempo},['physics','lag','standard'][gen%3]]
    ]
    const jobs=pool.flatMap(tempo=>task.flatMap(([,opp,condition],i)=>[0,1].map(seat=>({
      kind:'endgame',policies:[{tempo},opp],seed:7800000+gen*10+i,seat,condition,limit:gen<=8?500:750
    }))))
    const begin=performance.now(), games=await play(jobs)
    const slice=i=>games.slice(i*perPlayer,(i+1)*perPlayer)
    const scores=pool.map((_,i)=>{
      const u=slice(i).map(utility)
      const pairs=task.map((_,j)=>(u[2*j]+u[2*j+1])/2)
      return u.reduce((a,b)=>a+b,0)/u.length+.12*Math.min(...pairs)
    })
    const top=pool.map((_,i)=>i).sort((a,b)=>scores[b]-scores[a]).slice(0,elite)
    const weight=[.36,.25,.18,.13,.08]
    const oldMean=state.mean
    const center=vector(k=>top.reduce((s,i,j)=>s+weight[j]*pool[i][k],0))
    state.mean=vector(k=>.23*oldMean[k]+.77*center[k])
    state.sigma=vector((k,[,,,sd])=>Math.min(sd,Math.max(sd*.115,Math.sqrt(.68*state.sigma[k]**2+
      .32*top.reduce((s,i,j)=>s+weight[j]*(pool[i][k]-center[k])**2,0)))))
    const ticks=count(games).ticks
    state.games+=games.length
    state.ticks+=ticks
    state.seconds+=(performance.now()-begin)/1000
    const rivals=task.map(([opponent,,condition],i)=>({opponent,condition,...count(slice(0).slice(i*2,i*2+2))}))
    const row={gen,games:state.games,ticks:state.ticks,mean:scores[0],best:scores[top[0]],population:count(games),
      rivals,incumbent:count(slice(0)),winner:count(slice(top[0]))}
    state.history.push(row)
    if(gen%4===0)state.fame.push({id:gen,tempo:state.mean})
    save('runs/s6/g'+gen+'.json',{tempo:state.mean})
    saveState(usage.workers,'League self-play')
    console.log(gen,state.games,state.ticks,row.mean.toFixed(3),row.best.toFixed(3),row.incumbent.w,row.incumbent.l,row.incumbent.d,Math.round(state.ticks/state.seconds),'ticks/s')
  }
},5)
saveState(0,state.history.length===goal?'Training complete':'Paused')
