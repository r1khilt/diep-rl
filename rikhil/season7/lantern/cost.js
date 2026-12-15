import {writeFileSync} from 'node:fs'
import {design,load,Vortex} from './run.js'
import {createLantern} from './index.js'
import {game} from './game.js'
import {createAgent} from '../../season4/agents.js'
import {options} from '../../season6/duel.js'
import {modes} from '../polar/bench.js'
import {measure} from '../polar/cost.js'
const {tasks,bench}=design('repeat')
const streams=tasks.slice(0,16).map(task=>{
  const frames=[]
  const [,ticks]=game(Vortex,bench[task.enemy],task,1500,f=>frames.push(f))
  const {side}=options(task.seed,modes[task.mode].condition)
  return {...task,ticks,side,frames}
})
const factory=(p,side)=>{
  return p?createLantern(p,side,Vortex,createAgent):createAgent(Vortex,side)
}
const out=measure(streams,{Vortex:null,Lantern:load('local')},7,factory)
writeFileSync(new URL('./cost.json',import.meta.url),JSON.stringify(out))
console.log(out.frames,out.results.Vortex.medianCPU,out.results.Lantern.medianCPU)
