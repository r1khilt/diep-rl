import {forward,workspace,accumulate,step,shuffled} from '../../season4/net.js'
import {hp} from '../league.js'

// A replay entry stores only visible features, chosen action, behavior
// log-probability, duration and evaluator-computed reward for each option.
export function trajectory(row,policies,c){
  const [own,enemy]=policies.map(hp)
  const d=row.decisions??[]
  return d.map(({obs,code,logp,t,hp},i)=>{
    const next=d[i+1],after=next?.hp??row.hp
    const damage=(hp[1]-after[1])/enemy-(hp[0]-after[0])/own
    const finish=next?0:row.result-(row.timeout?c.draw:0)
    const reward=c.damage*damage+finish
    const discount=next?c.gamma**((next.t-t)/c.stride):0
    return {obs,code,logp,reward,discount}
  })
}

export function logProbability(L,work,code){
  let at=0,p=0
  for(const count of L.groups){
    p+=Math.log(work.pi[at+code%count])
    code=Math.floor(code/count)
    at+=count
  }
  return p
}

// V-trace uses the probability ratio of the whole joint decision. The value
// target uses clipped TD residuals and a contracted product of trace factors.
// The policy gradient bootstraps from the corrected next value.
export function trace(sequence,values,logpi,c){
  const targets=Array(sequence.length)
  let corrected=0,next=0
  for(let i=sequence.length-1;i>=0;i--){
    const {reward,discount,logp}=sequence[i]
    const ratio=Math.exp(logpi[i]-logp)
    const rho=Math.min(c.rho,ratio),link=c.lambda*Math.min(1,ratio)
    const v=values[i],td=reward+discount*next-v
    const value=v+rho*td+discount*link*(corrected-next)
    const advantage=Math.min(c.pg,ratio)*(reward+discount*corrected-v)
    targets[i]={value,advantage,ratio}
    next=v;corrected=value
  }
  return targets
}

export function update(L,theta,adam,sequences,c,random){
  const w=workspace(L),grad=new Float64Array(L.size)
  const stats={steps:0,samples:0,value:0,clip:0,entropy:0,ratio:0}
  // accumulate() at ratio 1 differentiates log pi for the supplied action.
  // The off-policy correction is already in the detached trace advantage.
  const config={...c,clip:1}
  let n=0
  function flush(){
    if(!n)return
    step(L,theta,adam,grad,n,c)
    grad.fill(0)
    stats.steps++
    n=0
  }
  for(const id of shuffled(sequences.length,random)){
    const seq=sequences[id],values=[],logpi=[]
    for(const {obs,code} of seq){
      values.push(forward(L,theta,obs,0,w))
      logpi.push(logProbability(L,w,code))
    }
    const targets=trace(seq,values,logpi,c)
    for(let i=0;i<seq.length;i++){
      const {obs,code}=seq[i],{value,advantage,ratio}=targets[i]
      const loss=accumulate(L,theta,grad,obs,0,code,logpi[i],advantage,value,config,w)
      stats.value+=loss.value
      stats.entropy+=loss.entropy
      stats.ratio+=ratio
      stats.clip+=Number(ratio>c.rho)
      n++;stats.samples++
    }
    if(n>=c.batch)flush()
  }
  flush()
  if(!stats.samples||!theta.every(Number.isFinite))throw Error('Missing V-trace samples or invalid policy')
  for(const k of ['value','entropy','ratio','clip'])stats[k]/=stats.samples
  return stats
}
