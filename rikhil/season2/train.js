// Reverse curriculum with a small failure archive. A task is a deterministic
// seed, starting level and opponent. Never train on evaluation seeds.
import { readFileSync, writeFileSync, renameSync } from 'node:fs'
import { withPool } from '../duel/pool.js'
import { rng } from '../sim/engine.js'
import { defaults } from './policy.js'

const previous = JSON.parse(readFileSync('models/penta.json'))
const {combat}=previous
const bounds = {
  roam:[.45,1.9,.33],novelty:[.2,3,.65],inward:[-.4,1,.28],rich:[.8,5,.9],
  safety:[.45,3,.55],chase:[-.5,1.6,.42],earlySpeed:[0,7,1.8],avoidCenter:[0,3,.8],
  standoff:[80,360,70],engage:[250,900,140],retreat:[.1,.85,.18]
}
const random=rng(74946)
const normal=()=>Math.sqrt(-2*Math.log(1-random()))*Math.cos(2*Math.PI*random())
const keys=Object.keys(bounds)
const map=fn=>Object.fromEntries(keys.map(k=>[k,fn(k)]))
const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length
const log={games:0,ticks:0,replays:0,history:[],archive:[]}
let mu=defaults
const policy=scout=>({scout,combat})
function task(g,i){
  const level=[30,30,30,15,15,15,1,1,1,1,1,1][g]
  const side=i===0?12000:8000
  const options={seed:42000+g*10+i,side,shapes:Math.round(1000*(side/22300)**2),startLevel:level}
  if(i===1)Object.assign(options,{inputTicks:1,viewTicks:1,jitterTicks:1})
  const opponent=i!==2?null:g%3===0?previous:g%3===1?policy(mu):policy(log.history[Math.floor(g/2)].mu)
  return {options,opponent,seat:opponent?g%2:0}
}
function utility(r,task) {
  const p=r.players[task.seat], other=r.players[1-task.seat]
  const win=other && !other.alive && p.alive
  const score=p.score-(other ? .45*other.score : 0)
  return score+120*p.hp+6*Math.min(30,p.cells)+(p.alive?0:-4000)+(win?3000:0)
}
function save(){
  writeFileSync('dashboard/training.tmp',JSON.stringify(log))
  renameSync('dashboard/training.tmp','dashboard/training.json')
}
await withPool(async play=>{
  for(let g=0;g<12;g++){
    const population=[mu,defaults,...Array.from({length:8},()=>map(k=>{
      const [lo,hi,sd]=bounds[k]
      return Math.max(lo,Math.min(hi,mu[k]+sd*(1-g*.04)*normal()))
    }))]
    const tasks=[task(g,0),task(g,1),task(g,2)]
    const replay=log.archive.shift()
    tasks.push(replay?.task??task(g,3))
    if(replay)log.replays+=population.length
    const jobs=population.flatMap(scout=>tasks.map(t=>{
      const agents=[policy(scout)]
      if(t.opponent)agents.splice(1-t.seat,0,t.opponent)
      return ['farm',t.options,agents,1200]
    }))
    const results=await play(jobs)
    const ranks=population.map(()=>0)
    const metrics=tasks.map((t,j)=>{
      const runs=population.map((_,i)=>results[i*tasks.length+j])
      const scores=runs.map(r=>utility(r,t))
      const players=runs.map(r=>r.players[t.seat])
      const deaths=players.filter(p=>!p.alive).length
      const regret=Math.max(...scores)-scores[0]
      if(j<3)log.archive.push({task:t,priority:regret+deaths*300})
      scores.forEach((s,i)=>{
        ranks[i]+=mean(scores.map(v=>s>v?1:s===v?.5:0))
      })
      return {seed:t.options.seed,level:t.options.startLevel,deaths,regret,
        meanLevel:mean(players.map(p=>p.level)),champion:scores[0],base:scores[1]}
    })
    log.archive.sort((a,b)=>b.priority-a.priority).splice(6)
    const elites=population.map((_,i)=>i).sort((a,b)=>ranks[b]-ranks[a]).slice(0,3)
    mu=map(k=>.35*mu[k]+.65*mean(elites.map(i=>population[i][k])))
    log.games+=jobs.length
    log.ticks+=results.reduce((a,b)=>a+b.ticks,0)
    log.history.push({mu,metrics,ticks:log.ticks,stage:tasks[0].options.startLevel})
    console.log(g+1, log.games, log.ticks, 'deaths',metrics.reduce((n,m)=>n+m.deaths,0))
    save()
  }
})
writeFileSync('models/scout.json',JSON.stringify(policy(mu),null,2))
