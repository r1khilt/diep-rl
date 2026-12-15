import {z,accel} from '../builds.js'
const dirs=Array.from({length:9},(_,i)=>{
 const dx=i%3-1,dy=Math.floor(i/3)-1,d=Math.hypot(dx,dy)||1
 return {dx,dy,x:dx/d,y:dy/d}
})
const drag=Array.from({length:48},(_,i)=>9*(1-.9**i))
const clip=(x,m=1)=>Math.max(-m,Math.min(m,x))
export const wind={range:685,vertical:612,drive:3,orbit:1.1,turn:33,hold:.5,wall:2,
 screen:2.5,cross:.25,margin:14,avoid:6,horizon:26,trail:18,delay:2,shield:0,stay:0,stick:0}
export function planner(stats,side,options){
 const p={...wind,...options},edge=side*z/2,run=10*accel(stats[0])
 let last,irregular=false,initial,prior=dirs[4]
 return (s,a)=>{
   if(last!==undefined&&s.t-last!==1)irregular=true
   last=s.t
   if(s.age>p.trail||s.t<(p.start??0)||s.t>(p.end??1e6))return a
   const {d,x,y,u,v,nx,ny}=s
   initial??=s.sign.y*(nx>0?1:-1)
   const risk=new Float64Array(9),peak=new Float64Array(9)
   const delay=irregular?4:p.delay
   for(const b of s.rounds){
     const ax=b.x-x,ay=b.y-y
     if(!b.known||ax*ax+ay*ay>690**2||ax*b.u+ay*b.v>=0)continue
     const ratio=Math.min(1,41*z/Math.hypot(b.u,b.v))
     const safe=(34+b.r/.9+p.margin)**2
     peak.fill(0)
     let mass=b.r===13?1:.72
     for(let h=delay+1;h<=p.horizon;h++){
       const c=drag[h],k=c+ratio*(h-c),m=run*(h-delay-drag[h-delay])
       const qx=ax+k*b.u,qy=ay+k*b.v
       if(p.shield)for(const q of s.team){
         if((q.x+q.u*c-x-qx)**2+(q.y+q.v*c-y-qy)**2<30**2)mass*=1-p.shield
       }
       const dx=qx-u*c,dy=qy-v*c
       if(dx*dx+dy*dy>(m+140)**2)continue
       for(let i=0;i<9;i++){
         const r=dirs[i],e=((dx-m*r.x)**2+(dy-m*r.y)**2)/safe
         if(e<2)peak[i]=Math.max(peak[i],mass*(1-h/44)*(2-e)/(.55+e))
       }
     }
     for(let i=0;i<9;i++)risk[i]+=peak[i]
   }
   const spin=(Math.floor(s.t/p.turn)%2?-1:1)*initial
   const forward=p.drive*clip((d-p.range)/130)
   const gap=(s.b-y)*(-s.sign.y)
   const retreat=p.screen*s.sign.y*clip((p.vertical-gap)/65)
   const mx=nx*forward-ny*spin*p.orbit+p.cross*clip((s.a-x)/280)
   const my=ny*forward+nx*spin*p.orbit+retreat
   const h=26,r=drag[h],travel=run*(h-delay-drag[h-delay])
   let best=-Infinity,pick
   for(const [i,q] of dirs.entries()){
     const cx=x+r*u+q.x*travel,cy=y+r*v+q.y*travel
     const border=Math.max(0,Math.max(Math.abs(cx),Math.abs(cy))-edge+72)
     const across=Math.abs(q.x*ny-q.y*nx)
     const score=q.x*mx+q.y*my+p.hold*(a.dx*q.x+a.dy*q.y)+p.stick*(q.x*prior.x+q.y*prior.y)
        -p.wall*border/50-p.avoid*risk[i]+p.stay*across
     if(score>best){pick=q;best=score}
   }
   prior=pick
   return {...a,dx:pick.dx,dy:pick.dy}
 }
}
