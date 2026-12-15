import {z,accel} from '../builds.js'
const directions=Array.from({length:8},(_,i)=>{
 const dx=Math.round(Math.cos(i*Math.PI/4))||0,dy=Math.round(Math.sin(i*Math.PI/4))||0
 const r=Math.hypot(dx,dy)
 return {dx,dy,x:dx/r,y:dy/r}
})
const drag=Array.from({length:64},(_,i)=>9*(1-.9**i))
const speed=10*accel(0)
const clip=(x,m=1)=>Math.max(-m,Math.min(m,x))
const base={margin:20,trust:.45,stick:.4,danger:5,range:455,gap:3,orbit:1.7,turn:32,
 side:1,wall:2,lead:.68,extra:0,correction:.5,horizon:30,delay:5,drive:1}
export function forecast(b,h,p){
 const speed=Math.hypot(b.u,b.v)
 const target=b.r>=17?p.rocket??24:p.cruise??22
 const ratio=Math.min(1.7,target/Math.max(4,speed))
 const flight=drag[h]+ratio*(h-drag[h])
 return [b.x+flight*b.u,b.y+flight*b.v]
}
export function steer(params,side){
 const p={...base,...params},edge=side*z/2
 let last
 return (s,a)=>{
  const {x,y,u,v,body,t}=s
  const delay=s.irregular?p.delay:2
  const risk=new Float64Array(8),peak=new Float64Array(8)
  for(const b of s.row){
   const dx=b.x-x,dy=b.y-y
   if(p.core&&b.r!==18||b.count<2||dx*dx+dy*dy>810**2||dx*b.u+dy*b.v>=0)continue
   const width=34+b.r+p.margin
   peak.fill(0)
   for(let h=delay+1;h<=p.horizon;h++){
    const [ax,ay]=forecast(b,h,p)
    const A=ax-x-u*drag[h],B=ay-y-v*drag[h]
    const step=speed*(h-delay-drag[h-delay])
    if(A*A+B*B>(step+width*2)**2)continue
    for(let j=0;j<8;j++){
     const d=directions[j]
     const e=((A-step*d.x)**2+(B-step*d.y)**2)/(width*width)
     if(e<2)peak[j]=Math.max(peak[j],(1-h/55)*(2-e)/(.55+e))
    }
   }
   for(let j=0;j<8;j++)risk[j]+=peak[j]*(b.r>=17?2:1)
  }
  const ax=body.x-x,ay=body.y-y,d=Math.max(1,Math.hypot(ax,ay))
  const nx=ax/d,ny=ay/d,spin=(Math.floor(t/p.turn)%2?1:-1)*p.side
  let orbit=p.orbit*spin
  if(p.flip&&s.phase!==undefined)orbit=p.orbit*(s.phase<p.flip*s.period?1:-1)*p.side
  if(p.bait&&s.phase!==undefined)orbit=p.orbit*(Math.floor((t-s.phase)/(s.period||36))%2?1:-1)*p.side
  if(p.strafe){
    const along=u*(-ny)+v*nx
    if(Math.abs(along)>1)orbit=(along>0?1:-1)*p.orbit
  }
  const drive=clip((d-p.range)/120)*p.gap
  const future=28,coast=drag[future],reach=speed*(future-delay-drag[future-delay])
  let best=-Infinity,pick
  for(const [i,q] of directions.entries()){
    const A=x+u*coast+q.x*reach,B=y+v*coast+q.y*reach
    const wall=Math.max(0,Math.abs(A)-edge+60,Math.abs(B)-edge+60)
    const score=p.trust*(q.x*a.dx+q.y*a.dy)+(last?p.stick*(last.x*q.x+last.y*q.y):0)
      -risk[i]*p.danger-wall*p.wall/60+drive*(q.x*nx+q.y*ny)+orbit*(nx*q.y-ny*q.x)+(p.cross??0)*Math.abs(nx*q.y-ny*q.x)
    if(score>best){best=score;pick=q}
  }
  last=pick
  let out=p.drive?{...a,dx:pick.dx,dy:pick.dy}:a
  if(p.correction&&body.count>=2){
   const lead=delay+p.extra+p.lead*Math.max(0,(d-145)/18.1)
   const X=clip(body.x+body.u*lead,edge)-x-u*(delay-1)
   const Y=clip(body.y+body.v*lead,edge)-y-v*(delay-1)
   const phi=Math.atan2(a.aimY*540,a.aimX*960),target=Math.atan2(Y,X)
   const angle=phi+p.correction*Math.atan2(Math.sin(target-phi),Math.cos(target-phi))
   out={...out,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)}
  }
  return out
 }
}
