// Solve for fan timing from matching pairs of newly visible pellets. The
// angle between a pair identifies its group even while the player turns.
const rad=Math.PI/12
const patterns=[
  [16,0,3,6,8,11,14],
  [16,0,3,6,8,11,13],
  [17,0,3,6,9,11,14],
  [17,0,3,6,9,12,14]
]
const diff=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))
export function shot(row){
  if(row.length===1&&row[0].radius===14){
    return {group:0,angle:Math.atan2(row[0].y,row[0].x)}
  }
  if(row.length!==2||row.some(o=>o.radius!==10))return
  const [a,b]=row
  const group=Math.round(diff(Math.atan2(a.y,a.x),Math.atan2(b.y,b.x))/(2*rad))
  if(group<1||group>5)return
  return {group,angle:Math.atan2(a.y+b.y,a.x+b.x)}
}
export function calibrator(){
  const options=patterns.flatMap(([period,...times])=>Array.from({length:period},(_,offset)=>({
    period,times,offset,points:0
  })))
  let best=options[2],previous,jitter=false,half=true,gaps=false
  const commands=[],votes=Array(9).fill(0)
  function observe(t,row){
    if(previous!==undefined){
      const dt=t-previous
      if(dt!==2)half=false
      if(dt>1)gaps=true
      if(gaps&&!half)jitter=true
    }
    previous=t
    const q=shot(row)
    if(q){
      for(const h of options){
        const aligned=(t-h.offset-h.times[q.group])%h.period===0
        h.points=.99*h.points+(aligned?(q.group===0?3:1):0)
      }
      for(const h of options)if(h.points>best.points)best=h
      const match=commands.filter(v=>t-v.time>=2&&t-v.time<=8&&diff(q.angle,v.angle)<.13)
      if(match.length){
        for(let i=2;i<=8;i++)votes[i]*=.98
        for(const v of match)votes[t-v.time]+=1/match.length
      }
    }
    let delay=half||jitter?4:2
    if(jitter){
      let total=3,mean=15
      for(let i=2;i<=8;i++){mean+=votes[i]*i;total+=votes[i]}
      delay=mean/total
    }
    return {...best,delay,half,jitter}
  }
  function remember(time,action){
    commands.unshift({time,angle:Math.atan2(540*action.aimY,960*action.aimX)})
    if(commands.length>8)commands.pop()
    return action
  }
  return {observe,remember}
}
export function groupAt(state,t,p){
  const {offset,period,times,jitter,delay}=state
  const when=t+(jitter?p.delay??Math.round(delay):delay)
  const phase=(when-offset+period)%period
  let group=0,best=Math.min(phase,period-phase)
  if(jitter&&best<=p.center)return 0
  for(let i=1;i<6;i++){
    const dist=Math.abs(times[i]-phase)
    if(dist<best){best=dist;group=i}
  }
  return group
}
