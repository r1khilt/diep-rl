import {z,accel} from '../builds.js'
// Each candidate commits through the first horizon and then takes one
// of three turns. Future movement is clamped to the map. Only visible
// projectiles enter the risk map.
const dirs=Array.from({length:8},(_,i)=>{
 const dx=Math.round(Math.cos(i*Math.PI/4))||0,dy=Math.round(Math.sin(i*Math.PI/4))||0
 const d=Math.hypot(dx,dy)
 return {dx,dy,x:dx/d,y:dy/d}
})
const clip=(x,m)=>Math.max(-m,Math.min(m,x))
const drag=Array.from({length:65},(_,i)=>9*(1-.9**i))
export const base={commit:10,horizon:26,margin:8,risk:12,mass:.52,smooth:.1,cover:.7,
 side:2,retreat:4,pull:2,center:1,turn:36,spin:1,wall:1,zone:602,range:760,lead:15,
 drift:.35,along:.75,bait:0,period:50,heavy:1.6,blend:.3,late:.9}
export function escape(build,side,params){
 const p={...base,...params},edge=side*z/2,max=10*accel(build.stats[0])
 let prev,irregular=false,prior=0,first=true
 const plans=[]
 for(let i=0;i<8;i++)for(const turn of [-2,0,2]){
  const a=dirs[i],b=dirs[(i+turn+8)%8],xs=[],ys=[]
  for(let h=0;h<=p.horizon;h++){
   const second=Math.max(0,h-p.commit),s=max*(second-drag[second]),r=max*(h-drag[h])-s
   xs.push(a.x*r+b.x*s);ys.push(a.y*r+b.y*s)
  }
  plans.push({i,a,xs,ys})
 }
 const sums=new Float64Array(plans.length),peak=new Float64Array(plans.length)
 const X=new Float64Array(plans.length*65),Y=new Float64Array(X.length)
 return (s,cmd)=>{
  const {t,x,y,u,v,nx,ny,team,rounds}=s
  if(prev!==undefined&&t-prev>1)irregular=true
  prev=t
  if(s.age>36)return cmd
  const delay=irregular?4:2,H=p.horizon
  sums.fill(0)
  for(let h=delay+1;h<=H;h++){
   const ox=x+drag[h]*u,oy=y+drag[h]*v
   for(let j=0;j<plans.length;j++){
    const k=h*plans.length+j
    X[k]=clip(ox+plans[j].xs[h-delay],edge)
    Y[k]=clip(oy+plans[j].ys[h-delay],edge)
   }
  }
  for(const b of rounds){
   const dx=b.x-x,dy=b.y-y
   if(!b.known||dx*dx+dy*dy>700**2||dx*b.u+dy*b.v>0)continue
   peak.fill(0)
   const ratio=Math.min(1,18/Math.max(1,Math.hypot(b.u,b.v)))
   let mass=b.r===13?p.heavy:1
   const safe=34+b.r/.9+p.margin
   for(let h=delay+1;h<=H;h+=2){
    const k=drag[h]+ratio*(h-drag[h]),ax=b.x+k*b.u,ay=b.y+k*b.v
    const r=drag[h]
    if(p.cover>0)for(const q of team){
     if((q.x+r*q.u-ax)**2+(q.y+r*q.v-ay)**2<28**2){mass*=1-p.cover;break}
    }
    if((ax-x-r*u)**2+(ay-y-r*v)**2>(max*(h-r)+110)**2)continue
    const w=mass*(1-p.mass*h/H)
    for(let j=0;j<plans.length;j++){
     const pos=h*plans.length+j
     const d=((ax-X[pos])**2+(ay-Y[pos])**2)/(safe*safe)
     if(d<2.25)peak[j]=Math.max(peak[j],w*(2.25-d)/(.5+d))
    }
   }
   for(let j=0;j<plans.length;j++)sums[j]+=peak[j]
  }
  const ax=clip(s.a+s.vx*p.lead,edge),ay=clip(s.b+s.vy*p.lead,edge)
  const spin=(Math.floor(t/p.turn)%2?1:-1)*s.sign.y*(nx>0?1:-1)
  const range=p.range+p.bait*Math.sin(t/p.period*Math.PI*2)
  let best=-Infinity,choice
  for(let j=0;j<plans.length;j++){
   const {a,i}=plans[j]
   let score=p.blend*(a.x*cmd.dx+a.y*cmd.dy)+p.spin*spin*(nx*a.y-ny*a.x)
      +p.along*Math.abs(nx*a.y-ny*a.x)-p.risk*sums[j]
   if(!first)score+=p.smooth*(a.x*dirs[prior].x+a.y*dirs[prior].y)
   for(const h of [p.commit+delay,H]){
    const k=h*plans.length+j,A=X[k],B=Y[k],dy=(B-ay)*s.sign.y,dx=A-ax
    const distance=Math.hypot(dx,dy)
    const wall=Math.max(0,Math.max(Math.abs(A),Math.abs(B))-edge+60)
    const flank=Math.min(200,Math.abs(dx))
    const vertical=p.zone-dy
    score-=(h===H?p.late:1)*((vertical>0?p.retreat:p.pull)*Math.abs(vertical)/125+
      p.side*Math.abs(distance-range)/160+p.wall*wall/50+p.drift*flank/170+
      p.center*Math.abs(A)/400)
   }
   if(score>best){best=score;choice=i}
  }
  first=false;prior=choice
  return {...cmd,dx:dirs[choice].dx,dy:dirs[choice].dy}
 }
}
