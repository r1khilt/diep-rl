import {regular,action} from '../flux/index.js'
import {pulse} from '../pulse/index.js'
import {original} from './legacy.js'
import {compile,sample} from './network.js'
import {tracker,correct} from './observe.js'
import {rng} from '../../sim/engine.js'
export function createMemory({memory,build},side,pilot){
  const act=memory.legacy?original(memory):compile(memory)
  const track=tracker(build.tank,side)
  const tactical=memory.scheme==='pulse'?pulse(build,side):memory.scheme==='flux'?pulse(build,side,regular()):null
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
      const choice=memory.q?action(logits,random,memory.q):sample(logits,random)
      code=choice.code
      if(random){
        const baseline=memory.q?logits.reduce((s,x)=>s+x,0)/logits.length:0
        report={x,value:memory.q?value+logits[code]-baseline:value,...choice}
      }
      next=f.tick+(memory.stride||16)
    }
    return held=tactical?tactical(f,base,code):correct(base,code,state)
  }
  if(random)controller.pull=()=>{const v=report;report=undefined;return v}
  return controller
}
