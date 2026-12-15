// Track the small circles produced by visible Factory units. A match
// estimates direction using only delivered positions and the elapsed ticks.
// Resolve the best continuing tracks before assigning a new pair.
const norm=Math.hypot
export const drift=Array.from({length:65},(_,h)=>9*(1-.9**h))
export function scale(speed,h,terminal=14.5){
  const glide=drift[h]
  return glide+(h-glide)*Math.min(1.12,terminal/Math.max(.1,speed))
}
export function tracks(){
  let time,previous=[]
  return (t,now)=>{
    const dt=t-time
    if(dt<=0)return previous
    const next=now.map(({x,y})=>({x,y,u:0,v:0,n:0,speed:0}))
    const pairs=[]
    if(dt<=8)for(const p of previous){
      const travel=p.n?scale(p.speed,dt):0
      for(const q of next){
        const dx=q.x-p.x,dy=q.y-p.y
        const mean=norm(dx,dy)/dt
        if(mean<6||mean>32)continue
        const error=p.n?norm(dx-p.u*travel,dy-p.v*travel):0
        if(error>2.7+dt*2.9)continue
        const cost=p.n?error/(1+dt):5+Math.abs(mean-20)/10
        pairs.push({p,q,cost,mean,dx,dy})
      }
    }
    const used=new Set()
    for(const {p,q,mean,dx,dy} of pairs.sort((a,b)=>a.cost-b.cost)){
      if(used.has(p)||q.n)continue
      const w=p.n?.38:0
      // Convert an interval average to the velocity near its endpoint.
      const speed=mean+(14.5-mean)*(1-.9**((dt-1)/2))
      const x=w*p.u/(p.speed||1)+(1-w)*dx/(mean*dt)
      const y=w*p.v/(p.speed||1)+(1-w)*dy/(mean*dt)
      const m=norm(x,y)||1
      Object.assign(q,{speed,u:speed*x/m,v:speed*y/m,n:p.n+1})
      used.add(p)
    }
    time=t
    return previous=next
  }
}
