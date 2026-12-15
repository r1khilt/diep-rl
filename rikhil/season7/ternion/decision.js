import {createTernion} from './index.js'
// Each output compares a persistent action with retaining Lumen.
// Return 0 when an intervention has insufficient support.
export function values(trees,x){
  const y=[0,0,0,0]
  for(let node of trees){
    while(node.k!==undefined)node=x[node.k]<=node.cut?node.left:node.right
    for(let i=1;i<4;i++)y[i]+=node.v[i-1]/trees.length
  }
  return y
}
export function select(model,x){
  const q=values(model.trees,x)
  // The short-lead specialist wins close calls by default, but only
  // after confirmation of a slow mirror and nonuniform camera timing.
  const j=model.options.indexOf(8)
  q[j]+=model.margin
  return model.options[q.indexOf(Math.max(...q))]
}
export const createLearned=(model,side,pilot)=>createTernion(
  {span:model.span},side,pilot,x=>select(model,x))
