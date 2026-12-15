import {accel,size} from '../builds.js'

const directions=Array.from({length:9},(_,i)=>{
  const dx=i%3-1,dy=Math.floor(i/3)-1,r=Math.hypot(dx,dy)||1
  return {dx,dy,x:dx/r,y:dy/r}
})
const coast=Array.from({length:34},(_,i)=>9*(1-.9**i))
const run=coast.map((c,i)=>10*accel(0)*(i-c))
const sq=x=>x*x
function follow(now,old,h){
  for(const q of now){
    let best=Infinity,match
    for(const b of old){
      if(b.used)continue
      const u=(q.x-b.x)/h,v=(q.y-b.y)/h
      const speed=Math.hypot(u,v)
      if(speed<3||speed>42)continue
      const err=b.known?sq(u-b.u)+sq(v-b.v):54+.25*sq(speed-16)
      if(err<best){best=err;match=b}
    }
    if(match&&best<180){
      match.used=true
      q.u=(q.x-match.x)/h;q.v=(q.y-match.y)/h
      q.known=true
    }
  }
}
export function wake(){
  let prev=[],last
  const risk=new Float64Array(9),penalty=new Float64Array(9)
  return (s,p,base,edge)=>{
    const {pellets,t,sync,x,y,u,v,nx,ny,vx,vy,units,d}=s
    const dt=t-last
    if(dt>0&&dt<=5)follow(pellets,prev,dt)
    prev=pellets;last=t
    if(s.age>p.stale)return base
    const delay=sync.broken?5:sync.step===2?sync.delay:2
    risk.fill(0)
    function account(q,unit){
      if(!q.known)return
      const dx=q.x-x,dy=q.y-y
      const range=unit?245:530
      if(dx*dx+dy*dy>range**2)return
      if(!unit&&dx*q.u+dy*q.v>0)return
      penalty.fill(0)
      for(let h=delay+2;h<=p.horizon;h+=2){
        // A recently spawned pellet is still slowing down. Minion courses
        // change faster, so progressively temper the velocity projection.
        const c=coast[h],advance=unit?.55*h+.45*c:p.speed*h
        const px=dx+q.u*advance-u*c,py=dy+q.v*advance-v*c
        const radius=size+(unit?17:9)+h*.44
        const radius2=radius*radius,shift=run[h-delay]
        if(px*px+py*py>sq(1.7*radius+shift))continue
        for(let i=0;i<9;i++){
          const a=directions[i]
          const e=(sq(px-shift*a.x)+sq(py-shift*a.y))/radius2
          if(e>2.89)continue
          penalty[i]=Math.max(penalty[i],(1-h/44)/(1+e*e))
        }
      }
      for(let i=0;i<9;i++)risk[i]+=penalty[i]*(unit?p.unit:1)
    }
    for(const q of pellets)account(q,false)
    if(p.unit)for(const q of units)account(q,true)
    const clamp=a=>Math.max(-1,Math.min(1,a))
    const chase=clamp((d-50)/110)*p.chase
    const mx=nx*chase+vx*p.cut+base.dx*p.trust-.7*(x/edge)**7
    const my=ny*chase+vy*p.cut+base.dy*p.trust-.7*(y/edge)**7
    let best=-Infinity,action
    for(const [i,q] of directions.entries()){
      const v=mx*q.x+my*q.y-risk[i]*p.risk
      if(v>best){best=v;action=q}
    }
    return {...base,dx:action.dx,dy:action.dy}
  }
}
