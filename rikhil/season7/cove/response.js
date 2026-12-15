// Evaluate the previous sweep only after the following approach. Favor
// progress toward the opposing body and penalize trading away own health.
// Use a decayed estimate for each relative direction, reinitialized per game.
export function response(){
  const value=[0,0,0],trials=[0,0,0]
  let prev
  return {
    observe(t,d,hp){
      if(!prev)return
      const slot=prev.slot
      const weight=Math.max(.2,Math.min(1,(t-prev.t)/55))
      const progress=Math.max(-1,Math.min(1,(prev.d-d)/250))
      const damage=Math.max(0,prev.hp-hp)
      const reward=progress-3.4*damage
      value[slot]=.72*value[slot]+weight*reward
      trials[slot]=.72*trials[slot]+weight
      prev=null
    },
    choose(t,d,hp,side,p){
      // slot 0 goes around the near edge of the pack, slot 1 around
      // the far edge. Slot 2 keeps closing instead of starting an arc.
      const score=value.map((v,i)=>v/(.65+trials[i])+p.explore/(1+trials[i]))
      score[0]+=p.bias;score[2]+=p.direct
      const slot=score.indexOf(Math.max(...score))
      prev={slot,t,d,hp}
      return slot===2?0:slot===0?side:-side
    },
    snapshot:()=>({value:value.slice(),trials:trials.slice()})
  }
}
