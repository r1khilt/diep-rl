// Matched offline fitted Double Q. Each trial is an entire option, so
// discounting depends on elapsed simulation time, including gaps in vision.
import {layout,workspace,init,optimizer,forward,regress,distill} from '../../season4/net.js'
import {hp} from '../league.js'
import {network,actions,inputs} from './index.js'

const width=actions.length
const clamp=x=>Math.max(-1,Math.min(1,x))
export function transition(game,i,policies,q){
  const d=game.decisions[i],next=game.decisions[i+1]
  const [own,enemy]=policies.map(hp)
  const balance=h=>h[0]/own-h[1]/enemy
  const gain=h=>q.damage*(balance(h)-balance(d.hp))
  const terminal=.5*game.result
  const discount=t=>q.gamma**((t-d.t)/q.timeUnit)
  const reward=gain(next?.hp??game.hp)+(next?0:terminal)
  // The terminal Monte Carlo target uses the same damage increments as TD.
  let mc=reward
  for(let j=i+1;j<game.decisions.length;j++){
    const a=game.decisions[j],b=game.decisions[j+1]
    mc+=discount(a.t)*(gain(b?.hp??game.hp)-gain(a.hp)+(b?0:terminal))
  }
  return {code:d.code,reward,mc,discount:next?discount(next.t):0,next:next&&Float32Array.from(next.obs)}
}

// The final logit is Q(pilot), all other logits are paired differences
// Q(option) - Q(pilot). Twins choose actions with one net and evaluate with
// the other. Terminal transitions never bootstrap. Untried labels stay masked.
export function tdTarget(tr,L,selector,evaluator,w,q){
  if(!tr.next)return tr.reward
  if(!selector)return tr.mc
  forward(L,selector,tr.next,0,w)
  let index=-1,top=q.threshold
  for(let k=0;k<width-1;k++)if(w.logits[k]>top){index=k;top=w.logits[k]}
  forward(L,evaluator,tr.next,0,w)
  const v=clamp(w.logits[width-1]+(index===-1?0:w.logits[index]))
  return (1-q.mc)*(tr.reward+tr.discount*v)+q.mc*tr.mc
}

// Discard the training-only value logit. For the distilled classifier,
// subtract the default action's logit to share the same inference format.
export function residual(L,theta,classifier=false){
  const R=network(L.hidden),a=new Float32Array(R.size)
  a.set(theta.subarray(0,L.wp))
  const ref=width-1
  for(let j=0;j<ref;j++){
    a[R.bp+j]=theta[L.bp+j]-(classifier?theta[L.bp+ref]:0)
    for(let k=0;k<L.hidden;k++){
      a[R.wp+j*L.hidden+k]=theta[L.wp+j*L.hidden+k]-(classifier?theta[L.wp+ref*L.hidden+k]:0)
    }
  }
  if(!a.every(Number.isFinite))throw Error('Divergent Q network')
  return Array.from(a,x=>Math.round(x*1e6)/1e6)
}

export function fitQ(replay,spec,random){
  const {hidden,q,rate}=spec,L=layout(inputs,hidden,width),w=workspace(L)
  const twins=[init(L,random),init(L,random)],adam=[optimizer(L),optimizer(L)]
  const cfg={epochs:q.epochs,rate,maxNorm:.65,minibatch:96}
  const obs=new Float32Array(replay.length*inputs),support=new Uint8Array(replay.length)
  for(const [i,row] of replay.entries()){
    obs.set(row.obs,i*inputs)
    // Hold some states out of one critic's training to decorrelate errors.
    const u=random()
    support[i]=u<.18?1:u<.36?2:3
  }
  const targets=new Float32Array(replay.length*width),teacher=new Float32Array(targets.length)
  const losses=[]
  for(let sweep=0;sweep<q.sweeps;sweep++){
    const frozen=sweep?twins.map(t=>t.slice()):[null,null]
    const errors=[]
    for(let member=0;member<2;member++){
      targets.fill(NaN)
      for(const [i,row] of replay.entries()){
        const at=i*width,root=at+width-1
        for(const tr of row.transitions){
          const idx=tr.code?at+tr.code-1:root
          targets[idx]=tdTarget(tr,L,frozen[member],frozen[1-member],w,q)
        }
        if(!Number.isFinite(targets[root]))throw Error('Q target lacks default action')
        for(let j=at;j<root;j++)targets[j]-=targets[root]
        if(sweep===q.sweeps-1){
          let mass=0
          for(let j=at;j<=root;j++){
            if(!Number.isFinite(targets[j])){teacher[j]=NaN;continue}
            const prob=j===root?1:Math.exp((targets[j]-q.threshold)/q.temperature)
            mass+=prob
          }
          for(let j=at;j<=root;j++){
            const prob=j===root?1:Math.exp((targets[j]-q.threshold)/q.temperature)
            teacher[j]+=.5*prob/mass
          }
        }
        if(!(support[i]&(1<<member)))targets.fill(NaN,at,at+width)
      }
      const {loss}=regress(L,twins[member],adam[member],obs,targets,cfg,random)
      if(!Number.isFinite(loss))throw Error('Q loss is not finite')
      errors.push(loss)
    }
    losses.push(errors)
  }
  // Imitate the two teachers' soft choices over tried actions only.
  const student=init(L,random)
  const {loss}=distill(L,student,optimizer(L),obs,teacher,{...cfg,epochs:spec.epochs},random)
  if(!Number.isFinite(loss))throw Error('Distillation loss is not finite')
  return {critics:twins.map(t=>residual(L,t)),student:[residual(L,student,true)],losses,loss}
}
