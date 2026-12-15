// Distinguish an uninterrupted stream of every-other-tick cameras from
// irregular gaps. Only the differences between delivered ticks enter the test.
export function regular(){
  let previous,seen=0,broken=false
  return tick=>{
    if(previous===undefined){previous=tick;return false}
    if(tick===previous)return !broken&&seen>=5
    if(tick-previous!==2)broken=true
    previous=tick
    seen++
    return !broken&&seen>=5
  }
}

// Epsilon-greedy over advantage scores. During deployment the default is
// the pilot when no option clears the configured confidence margin.
export function action(logits,random,{epsilon=0,margin=0}){
  if(!(epsilon>=0&&epsilon<=1&&margin>=0&&Number.isFinite(margin)))throw Error('Invalid Q action settings')
  let best=0
  for(let i=1;i<logits.length;i++)if(logits[i]>logits[best])best=i
  if(logits[best]<logits[0]+margin)best=0
  if(!random)return {code:best}
  const code=random()<epsilon?Math.floor(random()*logits.length):best
  const logp=Math.log(epsilon/logits.length+(code===best?1-epsilon:0))
  return {code,logp}
}
