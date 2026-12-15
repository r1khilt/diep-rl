import {writeFileSync} from 'node:fs'
import {design,load,Rapid5} from './run.js'
import {createArc} from './index.js'
import {game} from './game.js'
import {createAgent} from '../../../season4/agents.js'
import {options} from '../../../season6/duel.js'
import {modes} from '../../polar/bench.js'
import {measure} from '../../polar/cost.js'
const {tasks,bench}=design('repeat')
const streams=tasks.slice(0,28).map(task=>{
  const frames=[]
  const [,ticks]=game(Rapid5,bench[task.enemy],task,1500,f=>frames.push(f))
  const {side}=options(task.seed,modes[task.mode].condition)
  return {...task,ticks,side,frames}
})
const factory=(p,side)=>{
  const base=createAgent(Rapid5,side)
  return p?createArc(p,side,base):base
}
const out=measure(streams,{Rapid5:null,Arc:load('local')},7,factory)
writeFileSync(new URL('./cost.json',import.meta.url),JSON.stringify(out))
console.log(out.frames,out.results.Rapid5.medianCPU,out.results.Arc.medianCPU)
