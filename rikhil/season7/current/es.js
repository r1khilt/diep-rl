import assert from 'node:assert/strict'
import {rng} from '../../sim/engine.js'
import {head,inputs,hidden,size} from './index.js'

const clamp=(x,b=1)=>Math.max(-b,Math.min(b,x))
const mean=x=>x.reduce((s,q)=>s+q,0)/x.length
export const norm=x=>Math.sqrt(mean(x.map(q=>q*q)))
function shuffled(n,r){
  const a=Array.from({length:n},(_,i)=>i)
  for(let i=n-1;i>0;i--){
    const j=Math.floor(r()*(i+1))
    ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a
}
export function initial(seed){
  const r=rng(seed)
  const w=Array.from({length:size},(_,i)=>i>=head?0:(r()+r()+r()-1.5)*.65)
  // A mix of even and odd features in each channel lets the first output
  // perturbation use both. The initial readout is exactly zero.
  for(const [i,row] of [
    {0:2,1:-1,2:-.9,3:1.4,14:.7},{6:1,7:-1,8:-1.75,9:1.7,11:.9,12:1},
    {2:-1.55,3:2,4:.9,5:-1,18:1.1,19:.6},{0:-1,10:1,13:1,15:1.6,16:.7,17:1}
  ].entries())for(const [j,v] of Object.entries(row))w[i*(1+inputs+hidden)+1+Number(j)]=v
  return w
}
export function factors(c){
  const mask=[c.policy.radial,c.policy.lateral,c.policy.lead,c.policy.spread]
  return Array.from({length:size},(_,i)=>{
    if(i<head)return !c.policy.memory&&i%(1+inputs+hidden)>inputs?0:c.encoder
    const k=Math.floor((i-head)/(hidden+1))
    if(!mask[k]||((k===1||k===2)&&(i-head)%(hidden+1)===0))return 0
    return 1
  })
}
// Distinct Walsh rows with random signs and a random subset of columns.
// Projection to active dimensions retains unit marginal variance, though
// rows need no longer be exactly orthogonal after masking.
export function directions(seed,n){
  assert.ok(Number.isInteger(n)&&n>0&&n<=128&&size<=128)
  const r=rng(seed),columns=shuffled(128,r).slice(0,size),signs=columns.map(()=>r()<.5?1:-1)
  const parity=Array.from({length:128},(_,x)=>{
    let p=1
    while(x){p=-p;x&=x-1}
    return p
  })
  return shuffled(128,r).slice(0,n).map(k=>columns.map((x,i)=>signs[i]*parity[x&k]))
}
export const perturb=(w,f,d,sigma)=>w.map((v,i)=>v+sigma*f[i]*d[i])
export function utility(g,own,other,shape){
  const remaining=clamp(g.hp[0]/own)-clamp(g.hp[1]/other)
  return g.result+shape*remaining
}
export function schedule(c,epoch,elapsed=0){
  const progress=Math.min(1,Math.max(epoch/(c.epochs-1),c.seconds?elapsed/c.seconds:0))
  return {shape:c.damage*Math.max(0,1-progress/.75),sigma:c.sigma*(1-.6*progress),
    rate:c.rate*(1-.8*progress)}
}
export function weights(difficulty,diverse){
  const quality=diverse.map(k=>Math.max(.08,1-difficulty[k])**1.5)
  return quality.map(q=>(.45+.55*q/mean(quality))/quality.length)
}
export function draw(c,epoch,difficulty,archive){
  const slots=[],p=weights(difficulty,c.diverse)
  const pick=r=>{
    let u=r()
    for(let j=0;j<p.length;j++)if((u-=p[j])<=0)return c.diverse[j]
    return c.diverse.at(-1)
  }
  const r=rng(c.seed^Math.imul(epoch+1,0x36ab17bd))
  for(let d=0;d<c.directions;d++)for(let i=0;i<2;i++){
    const id=2*(epoch*c.directions+d)+i
    let enemy=i===0?c.anchors[(d+epoch)%c.anchors.length]:pick(r)
    let rival=c.rivals[enemy]
    if(i&&archive.length&&r()<c.spar){
      enemy='Self'
      rival={...c.pilot,current:{...c.policy,weights:archive[Math.floor(r()*archive.length)].w}}
    }
    const condition=c.modes[(Math.floor(d/2)+i+epoch)%c.modes.length]
    slots.push({direction:d,seed:c.seed+id,enemy,rival,condition})
  }
  return slots
}
export function gradient(directions,deltas,sigma){
  const result=Array(size).fill(0)
  for(const [k,v] of directions.entries())for(let j=0;j<size;j++)
    result[j]+=v[j]*deltas[k]/(2*directions.length*sigma)
  return result
}
export function optimizer(c){
  const origin=initial(c.seed),w=origin.slice(),ema=w.slice(),m=w.map(()=>0),v=m.slice()
  const scale=factors(c)
  let t=0
  // Maximize utility. Adam operates in normalized perturbation coordinates.
  function update(g,rate){
    t++
    for(let j=0;j<size;j++){
      if(!scale[j])continue
      assert.ok(Number.isFinite(g[j]))
      m[j]=.8*m[j]+.2*g[j]
      v[j]=.96*v[j]+.04*g[j]*g[j]
      const step=m[j]/(1-.8**t)/(Math.sqrt(v[j]/(1-.96**t))+.01)
      w[j]=clamp(w[j]+scale[j]*rate*clamp(step,1.6)+.002*(origin[j]-w[j]),3)
      ema[j]+=.22*(w[j]-ema[j])
    }
  }
  return {w,ema,scale,update}
}
export function aggregate(c,slots,results,shape,hp){
  // For each start, first average the two seats, then subtract the mirrored
  // parameter returns. The two rival strata receive equal total weight.
  assert.equal(slots.length,c.directions*2)
  assert.equal(results.length,4*slots.length)
  const deltas=[],opponents={},totals={w:0,l:0,d:0,active:0,frames:0,move:0,aim:0,changed:0}
  let divergent=0,outcomePairs=0
  for(const [i,s] of slots.entries()){
    const scores=[]
    const q=opponents[s.enemy]??={sum:0,n:0}
    for(const [j,g] of results.slice(i*4,i*4+4).entries()){
      assert.deepEqual([g.seed,g.seat,g.condition,g.limit],[s.seed,j%2,s.condition,c.limit])
      assert.ok(g.sample&&[-1,0,1].includes(g.result)&&g.hp.every(Number.isFinite))
      scores.push(utility(g,hp(c.pilot),hp(s.rival),shape))
      q.sum+=(1+g.result)/2;q.n++
      totals[g.result>0?'w':g.result<0?'l':'d']++
      for(const key of ['active','frames','move','aim','changed'])totals[key]+=g.sample[key]
      if(j>=2){
        const a=results[4*i+j-2]
        if(a.result!==g.result)outcomePairs++
        const same=a.ticks===g.ticks&&a.hp[0]===g.hp[0]&&a.hp[1]===g.hp[1]
        if(!same)divergent++
        if(!a.sample.changed&&!g.sample.changed)assert.ok(same,'Inactive pair diverged')
      }
    }
    const k=s.direction
    deltas[k]=(deltas[k]??0)+(scores[0]+scores[1]-scores[2]-scores[3])/4
  }
  return {deltas,opponents,totals,divergent,outcomePairs}
}
