import {accel,z} from '../builds.js'

// Evaluate the *same* command against several possible arrival times.
// Each hypothesis includes inertia while a prior input is still active.
// Revert to the original pilot whenever the improvement is too small.
const dirs=Array.from({length:9},(_,i)=>{
 const dx=i%3-1,dy=Math.floor(i/3)-1,d=Math.hypot(dx,dy)||1
 return {dx,dy,x:dx/d,y:dy/d}
})
const drag=Array.from({length:58},(_,i)=>9*(1-.9**i))
const clip=(x,r=1)=>Math.max(-r,Math.min(r,x))
const norm=({dx,dy})=>(1+dx)+3*(1+dy)
export const defaults={horizon:34,margin:14,cruise:19,spread:4,turn:.06,stick:.1,
 reserve:.12,lag:5,uncertain:2,prior:.7,worst:.35,wall:.4,flare:.08,escape:0,safety:1}
export function robust(params,side){
 const p={...defaults,...params},edge=side*z/2,vmax=10*accel(0)
 let prev
 return (s,a)=>{
  const {x,y,u,v}=s
  const chosen=norm(a),wind=dirs[chosen],last=prev??wind
  const tracks=[]
  for(const q of s.row){
    if(q.r!==18||q.count<2)continue
    const A=q.x-x,B=q.y-y
    const sp=Math.hypot(q.u,q.v)
    if(sp<2||sp>48||A*q.u+B*q.v>0||A*A+B*B>830**2)continue
    const growth=(q.du*q.u+q.dv*q.v)/sp
    const est=clip(sp+growth*(q.dt-1)*.5,36)
    tracks.push({A,B,ex:q.u/sp,ey:q.v/sp,est})
  }
  if(!tracks.length){prev=wind;return a}
  const risk=new Float64Array(9),maxRisk=new Float64Array(9)
  const hypothesis=new Float64Array(9),peak=new Float64Array(9)
  const arrivals=s.irregular?[p.lag-p.uncertain,p.lag,p.lag+p.uncertain]:[2]
  const speeds=p.spread?[p.cruise-p.spread,p.cruise+p.spread]:[p.cruise]
  for(const delay of arrivals)for(const speed of speeds){
   hypothesis.fill(0)
   for(const {A,B,ex,ey,est} of tracks){
    peak.fill(0)
    for(let h=delay+1;h<=p.horizon;h++){
     const c=drag[h],d=c*est+(h-c)*speed
     const move=vmax*(h-delay-drag[h-delay])
     const lag=(vmax*(h-c)-move)*p.prior
     const ax=x+u*c+last.x*lag,ay=y+v*c+last.y*lag
     const bx=x+A+ex*d,by=y+B+ey*d
     const width=52+p.margin+p.flare*h
     if((bx-ax)**2+(by-ay)**2>(move+2*width+20)**2)continue
     for(let j=0;j<9;j++){
      const q=dirs[j],dx=bx-clip(ax+q.x*move,edge),dy=by-clip(ay+q.y*move,edge)
      const e=(dx*dx+dy*dy)/(width*width)
      if(e>2.5)continue
      const danger=(2.5-e)/(1+e)*(1-h/60)
      peak[j]=Math.max(peak[j],danger)
     }
    }
    for(let j=0;j<9;j++)hypothesis[j]+=peak[j]
   }
   for(let j=0;j<9;j++){
     risk[j]+=hypothesis[j]/(speeds.length*arrivals.length)
     maxRisk[j]=Math.max(maxRisk[j],hypothesis[j])
   }
  }
  for(let j=0;j<9;j++)risk[j]+=(maxRisk[j]-risk[j])*p.worst
  if(risk[chosen]<p.reserve){prev=wind;return a}
  let pick=chosen,best=p.reserve
  for(let j=0;j<9;j++){
   const q=dirs[j]
   if(j===chosen||j===4)continue
   const align=q.x*wind.x+q.y*wind.y
   const hold=(q.x-wind.x)*last.x+(q.y-wind.y)*last.y
   const wall=Math.max(0,Math.abs(x+u*8+q.x*80)-edge+30,Math.abs(y+v*8+q.y*80)-edge+30)
   const lateral=Math.abs(q.x*tracks[0].ey-q.y*tracks[0].ex)
   const gain=(risk[chosen]-risk[j])*p.safety-(1-align)*p.turn+p.stick*hold-p.wall*wall/100+p.escape*lateral
   if(gain>best){best=gain;pick=j}
  }
  prev=dirs[pick]
  return pick===chosen?a:{...a,dx:prev.dx,dy:prev.dy}
 }
}
