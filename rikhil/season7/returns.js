// GAE on decisions, with a shorter final interval when the game ends.
// The actor never sees the reward, rival HP, outcome, seed or evaluation limit.
export function advantages(games,scales,{gamma=.991,lambda=.96,damage=.4,finish=1}={}){
  const batch={act:[],logp:[],obs:[],adv:[],ret:[]}
  for(let i=0;i<games.length;i++){
    const g=games[i],dec=g.decisions||[],[own,enemy]=scales[i]
    let nextValue=0,adv=0,after=g.hp
    for(let j=dec.length-1;j>=0;j--){
      const {x,code,logp,value,hp}=dec[j]
      const terminal=j===dec.length-1
      const delta=(hp[1]-after[1])/enemy-(hp[0]-after[0])/own
      const reward=damage*delta+(terminal?finish*g.result:0)
      adv=reward+gamma*nextValue-value+gamma*lambda*adv
      batch.obs.push(...x)
      batch.act.push(code)
      batch.logp.push(logp)
      batch.adv.push(adv)
      batch.ret.push(adv+value)
      nextValue=value
      after=hp
    }
  }
  const n=batch.adv.length
  if(!n)throw Error('Missing PPO samples')
  const mean=batch.adv.reduce((s,a)=>s+a,0)/n
  const sd=Math.sqrt(1e-7+batch.adv.reduce((s,a)=>s+(a-mean)**2,0)/n)
  batch.adv=batch.adv.map(a=>(a-mean)/sd)
  if(!Number.isFinite(sd))throw Error('Invalid returns')
  return batch
}
