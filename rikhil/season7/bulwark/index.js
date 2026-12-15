import {vision} from './vision.js'
import {createBastion} from '../bastion/index.js'

export function accept(tree,x){
  let node=tree
  while(node.feature!==undefined)node=x[node.feature]<=node.cut?node.low:node.high
  if(typeof node.keep!=='boolean')throw Error('Invalid Bulwark leaf')
  return node.keep
}
// The gate selects a parent once. Bastion still has to see its usual
// paired square and round minion before it can alter any command.
export function createBulwark({build,bulwark,bastion},side,base){
  const wrapped=createBastion({build,bastion},side,base)
  let selected
  return f=>{
    if(!f?.alive)return base(f)
    selected??=accept(bulwark,vision(f))?wrapped:base
    return selected(f)
  }
}
