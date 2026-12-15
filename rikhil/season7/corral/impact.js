// Score a whole drone cloud against a moving disk. Concentrating projected
// contacts on the same few ticks is rewarded more than isolated approaches.
const coast=Array.from({length:64},(_,i)=>9*(1-.9**i))
const clip=(v,r=1)=>Math.max(-r,Math.min(r,v))
export const impact={radius:410,delay:4,flight:14.5,horizon:26,follow:.72,run:2,concentrate:1.4,
                     extension:100,arc:93,minimum:1,width:47,keep:0,phase:0}
export function converge(s,params,base,edge){
  const p={...impact,...params}
  const {x,y,a,b,vx,vy,team}=s
  let min=p.radius,leader
  const active=[]
  for(const q of team){
    const r=Math.hypot(q.x-a,q.y-b)
    if(!q.known||r>p.radius+110)continue
    if(r<min){min=r;leader=q}
    active.push(q)
  }
  if(!leader||active.length<p.minimum)return base
  const angle=Math.atan2(b-leader.y,a-leader.x),nx=Math.cos(angle),ny=Math.sin(angle)
  const A=a+vx*p.delay,B=b+vy*p.delay
  const candidates=[[x+base.aimX*(960/.9),y+base.aimY*(540/.9)]]
  const time=Math.min(23,min/p.flight+4)
  const cx=A+vx*p.follow*time,cy=B+vy*p.follow*time
  for(const ahead of [0,p.extension])for(const lateral of [0,-p.arc,p.arc])
    candidates.push([cx+ahead*nx-lateral*ny,cy+ahead*ny+lateral*nx])
  const future=[]
  for(let j=2;j<=p.horizon;j+=2){
    const r=coast[j],d=j-r
    future.push([clip(A+vx*(r+p.follow*d)+nx*p.run*d,edge),clip(B+vy*(r+p.follow*d)+ny*p.run*d,edge),r,p.flight*d])
  }
  let best=-Infinity,choice=base
  for(const [i,[ax,ay]] of candidates.entries()){
    const tx=clip(ax-x,960/.9)+x,ty=clip(ay-y,540/.9)+y
    let score=i===0?p.keep:0
    const hits=new Float64Array(future.length)
    for(const q of active){
      const px=q.x+q.u*(p.delay-1),py=q.y+q.v*(p.delay-1)
      const h=Math.max(1,Math.hypot(tx-px,ty-py)),dx=(tx-px)/h,dy=(ty-py)/h
      let most=0
      for(let j=0;j<future.length;j++){
        const r=future[j]
        const miss=(r[0]-px-q.u*r[2]-dx*r[3])**2+(r[1]-py-q.v*r[2]-dy*r[3])**2
        const value=1/(1+miss/(p.width*p.width))
        most=Math.max(most,value)
        hits[j]+=value
      }
      score+=most
    }
    let peak=0
    for(let j=0;j<hits.length;j++)peak=Math.max(peak,hits[j])
    score+=p.concentrate*peak
    if(score>best){best=score;choice={...base,aimX:clip((tx-x)*.9/960),aimY:clip((ty-y)*.9/540),fire:true}}
  }
  return choice
}
