import {z,accel} from '../builds.js'
import {clip} from '../intercept/network.js'
import {muzzle} from '../breakwater/fan.js'
import {travel} from '../squint/vision.js'
import {select} from '../squint/aim.js'
const coast=Array.from({length:31},(_,i)=>9*(1-.9**i))
const speed=10*accel(0)
const dirs=Array.from({length:9},(_,i)=>{
 const dx=i%3-1,dy=Math.floor(i/3)-1,m=Math.hypot(dx,dy)||1
 return {dx,dy,u:dx/m,v:dy/m}
})
export const defaults={drive:3,gap:100,slide:.43,hold:.25,turn:43,avoid:3.8,margin:16,
  steer:true,aim:true,visible:true,hidden:true,tie:.012,block:0,protect:0}

export function risk(s,delay,margin){
 const risk=new Float64Array(9),row=new Float64Array(9)
 const safe=(48+margin)**2
 for(const q of s.shots){
   if(!q.link||q.d>760)continue
   const x=q.x-s.x,y=q.y-s.y
   if(x*q.u+y*q.v>0)continue
   const ratio=41*z*1.5/Math.hypot(q.u,q.v)
   row.fill(0)
   for(let h=delay+1;h<=26;h+=2){
     const k=coast[h]+ratio*(h-coast[h])
     const reach=speed*(h-delay-coast[h-delay])
     const a=x+q.u*k-s.ux*coast[h],b=y+q.v*k-s.uy*coast[h]
     if(a*a+b*b>(reach+120)**2)continue
     for(const [i,d] of dirs.entries()){
       const r=((a-reach*d.u)**2+(b-reach*d.v)**2)/safe
       if(r<2)row[i]=Math.max(row[i],(1-h/42)*(2-r)/(.6+r))
     }
   }
   for(let i=0;i<9;i++)risk[i]+=row[i]
 }
 return risk
}

// Try to meet one high-risk incoming round with a staggered fan shot.
// Use discrete crossing frames so passing between samples can still miss.
export function parry(s,geo,a){
 const {delay,g,dx,dy,tilt}=geo
 for(const q of s.shots){
   if(!q.link||q.d>810)continue
   const x=q.x-s.x,y=q.y-s.y
   if(x*q.u+y*q.v>=0)continue
   const ratio=41*z*1.5/Math.hypot(q.u,q.v)
   let near=Infinity,error=Infinity,angle
   for(let h=delay;h<=26;h++){
     const k=coast[h]+ratio*(h-coast[h]),u=x+k*q.u,v=y+k*q.v
     near=Math.min(near,Math.hypot(u-s.ux*coast[h],v-s.uy*coast[h]))
     const diff=Math.abs(Math.hypot(u-dx,v-dy)-muzzle[g]-travel[h-delay])
     if(diff<error&&(u-dx)*q.u+(v-dy)*q.v<0){error=diff;angle=Math.atan2(v-dy,u-dx)}
   }
   if(near<80&&error<(g?22:26)){
     return {...a,aimX:clip((dx+435*Math.cos(angle+tilt))/960),aimY:clip((dy+435*Math.sin(angle+tilt))/540)}
   }
 }
 return a
}

export function decide(s,a,shot,l,p){
 if(s.age?!p.hidden:!p.visible)return a
 let result=a
 if(p.aim&&shot)result=select(s,shot.geo,shot.probs,{foes:[]},p,a)
 if(p.parry&&shot)result=parry(s,shot.geo,result)
 if(!p.steer)return result
 const {nx,ny,d,t}=s
 const delay=l.active?Math.round(l.mean):l.c.half?4:2
 const cost=p.avoid?risk(s,delay,p.margin):null
 const drive=p.drive*clip((d-p.gap)/135)
 const beat=p.beat&&s.mark?Math.floor((s.mark.born+p.beat)/16):Math.floor(t/p.turn)
 const slide=p.slide*(beat%2?1:-1)
 const mx=nx*drive-ny*slide+p.hold*a.dx,my=ny*drive+nx*slide+p.hold*a.dy
 let best=-Infinity,pick
 for(const [i,q] of dirs.entries()){
   const score=q.u*mx+q.v*my-p.avoid*(cost?.[i]??0)
   if(score>best){best=score;pick=q}
 }
 if(pick.dx===a.dx&&pick.dy===a.dy)return result
 return {...result,dx:pick.dx,dy:pick.dy}
}
