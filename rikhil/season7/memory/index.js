import {pulse} from '../pulse/index.js'
import {original} from './legacy.js'
import {compile,sample} from './network.js'
import {tracker,correct} from './observe.js'
import {rng} from '../../sim/engine.js'
export function createMemory({memory,build},side,pilot){
  const act=memory.legacy?original(memory):compile(memory)
  const track=tracker(build.tank,side)
  const tactical=memory.scheme==='pulse'?pulse(build,side):null
  if(memory.scheme&&!tactical)throw Error('Unknown option scheme')
  const random=memory.explore===undefined?null:rng(memory.explore)
  let last,next=-Infinity,held,code=0,report
  const controller=f=>{
    if(!f?.alive)return {}
    if(f.tick===last)return held
    const base=pilot(f),decide=f.tick>=next
    last=f.tick
    const state=track(f,base,code,decide)
    if(decide){
      const x=state.obs,{logits,value}=act(x)
      const choice=sample(logits,random)
      code=choice.code
      if(random)report={x,value,...choice}
      next=f.tick+(memory.stride||16)
    }
    return held=tactical?tactical(f,base,code):correct(base,code,state)
  }
  if(random)controller.pull=()=>{const v=report;report=undefined;return v}
  return controller
}
