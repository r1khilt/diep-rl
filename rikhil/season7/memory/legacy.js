// Control using the original Series 7 two-tanh-layer network implementation.
import {layout,workspace,forward} from '../../season4/net.js'
import {FEATURES,choices} from './observe.js'
export const controlLayout=h=>layout(FEATURES,h,choices.length)
export function original({hidden,weights}){
  const L=controlLayout(hidden),w=workspace(L)
  if(weights.length!==L.size)throw RangeError('Invalid PPO control weights')
  return x=>({value:forward(L,weights,x,0,w),logits:w.logits})
}
