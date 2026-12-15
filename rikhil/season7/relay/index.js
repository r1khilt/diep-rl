// An offer is the first non-pilot command proposed at a Trim decision.
// The underlying pilot and Double Q networks remain live while waiting.
// Take one offer permanently or leave the pilot in charge until timeout.
import {createTrim} from '../trim/index.js'
import {decode,predictor} from '../gust/index.js'
import {compile} from '../memory/network.js'

export const offers=6

export function frame(x,t,action){
  if(!Number.isInteger(action)||action<1||action>10)throw Error('Expected a proposed change')
  const row=x.slice()
  // The prior action was always Hold before takeover. Replace this field
  // with the actual proposal and extend the clock beyond the old 450 cap.
  row[4]=Math.min(120,Math.round(t/12))
  row.fill(0,29,40)
  row[29+action]=60
  return row
}
export function decision(q){
  if(q.fixed!==undefined){
    if(!Number.isInteger(q.fixed)||q.fixed<0||q.fixed>1500)throw Error('Invalid Relay timing')
    return (_,t)=>t>=q.fixed
  }
  const {nets,margin=0}=q
  if(!Array.isArray(nets)||!nets.length||nets.length>8||!Number.isFinite(margin))
    throw Error('Invalid Relay rule')
  const call=nets.map(compile)
  return x=>{
    const input=decode(x)
    let sum=0
    for(const net of call){
      const {logits:y}=net(input)
      sum+=y[1]-y[0]
    }
    if(!Number.isFinite(sum))throw Error('Invalid Relay output')
    return sum>margin*call.length
  }
}
export function createRelay(q,side,base,level,select){
  if(!q||q.trim?.gate!=='rapid'||![5,7].includes(level))throw Error('Invalid Relay configuration')
  const stop=select??decision(q)
  const suggest=predictor(q.trim)
  let n=0,taken=null
  function choose(x,t){
    if(taken===null&&n>=offers)return 0
    const code=suggest(x)
    if(taken!==null||code===0)return code
    const i=n++
    if(!stop(frame(x,t,code),t,i))return 0
    taken=i
    return code
  }
  const actor=createTrim(q.trim,side,base,level,choose)
  const sample=actor.sample
  actor.sample=()=>({...sample(),offers:n,taken})
  return actor
}
