import {network,inputs,actions} from './index.js'
import {init,optimizer,regress,shuffled} from '../../season4/net.js'
import {hp} from '../league.js'

// A randomly chosen phase on the option clock makes every branch point
// equally likely regardless of whether that action later ended the game.
// The unmodified pilot is always evaluated at exactly the same branch point.
export function sample(row,spacing,trials,random){
  const groups=[]
  for(let i=Math.floor(spacing*random());i<(row.decisions?.length||0);i+=spacing){
    const {code,obs}=row.decisions[i]
    const choices=Array.from(shuffled(actions.length-1,random),a=>a+1).filter(a=>a!==code)
    if(code!==0)choices.unshift(0)
    groups.push({i,obs,code,choices:choices.slice(0,trials)})
  }
  return groups
}
export function compare(group,baseline,others,policies,reward){
  const {i,obs,code,choices}=group
  if(obs.length!==inputs||!obs.every(Number.isFinite))throw Error('Invalid observation')
  const health=policies.map(hp)
  const diff=v=>v[0]/health[0]-v[1]/health[1]
  const measured=Array(actions.length).fill(NaN)
  for(const [j,g] of [baseline,...others].entries()){
    const b=g.decisions?.[i],a=j===0?code:choices[j-1]
    if(!b||b.code!==a||b.t!==baseline.decisions[i].t||b.obs.some((x,k)=>x!==obs[k]))throw Error('Divergent replay')
    // HP is only available here in the offline trainer. Blend terminal
    // outcomes with damage recorded two options after the intervention.
    const follow=g.decisions.find(d=>d.t>=b.t+reward.horizon)
    measured[a]=.5*g.result+reward.health*diff(g.hp)+reward.early*diff(follow?.hp??g.hp)
  }
  if(!Number.isFinite(measured[0]))throw Error('Missing unchanged pilot')
  return {obs,target:measured.slice(1).map(v=>v-measured[0])}
}

export function fit(replay,c,random){
  const L=network(c.hidden)
  const obs=new Float32Array(replay.length*inputs),targets=new Float32Array(replay.length*L.actions)
  const sum=new Float64Array(L.actions),counts=new Uint32Array(L.actions)
  for(const [i,r] of replay.entries()){
    obs.set(r.obs,i*inputs);targets.set(r.target,i*L.actions)
    for(const [j,x] of r.target.entries())if(Number.isFinite(x)){sum[j]+=x;counts[j]++}
  }
  const ensemble=[],losses=[]
  for(let i=0;i<c.members;i++){
    const theta=init(L,random),adam=optimizer(L)
    const {loss}=regress(L,theta,adam,obs,targets,{epochs:c.epochs,rate:c.rate,maxNorm:.7,minibatch:96},random)
    if(!Number.isFinite(loss)||!theta.every(Number.isFinite))throw Error('Non-finite Oracle network')
    ensemble.push(Array.from(theta,x=>Math.round(x*1e6)/1e6))
    losses.push(loss)
  }
  return {ensemble,losses,meanGain:Array.from(sum,(x,i)=>x/(counts[i]||1)),counts:Array.from(counts)}
}
