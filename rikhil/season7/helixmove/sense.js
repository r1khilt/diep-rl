import {z,accel} from '../builds.js'
const cruise=z*41,run=10*accel(0)
const coast=Array.from({length:32},(_,i)=>9*(1-.9**i))
const clamp=x=>Math.max(-2,Math.min(2,x))
export const dirs=Array.from({length:9},(_,i)=>{
 const dx=i%3-1,dy=Math.floor(i/3)-1,m=Math.hypot(dx,dy)||1
 return {dx,dy,u:dx/m,v:dy/m}
})
// Estimate velocity in camera-compensated world coordinates. Separate
// sizes and colors before matching. Use recent velocity for crossings.
export function camera(){
 let prev,body,center=-Infinity,pair=-Infinity,sparse=false
 return (f,t)=>{
   const x=f.gridX,y=f.gridY,dt=t-prev?.t
   if(dt>1)sparse=true
   const ux=dt?(x-prev.x)/dt:0,uy=dt?(y-prev.y)/dt:0
   let target
   const row=[]
   for(const q of f.entities){
     if(q.self||q.sides!==1||q.color!==15&&q.color!==2)continue
     if(q.radius===34&&q.color===15){target=q;continue}
     if(q.radius!==10&&q.radius!==14)continue
     const shot={x:x+q.x,y:y+q.y,r:q.radius,foe:q.color===15}
     row.push(shot)
     let cost=42**2,best
     if(dt===1)for(const p of prev.row){
       if(p.used||p.r!==shot.r||p.foe!==shot.foe)continue
       const u=shot.x-p.x,v=shot.y-p.y,s=u*u+v*v
       if(s<12**2||s>44**2)continue
       const c=p.u===undefined?(Math.sqrt(s)-27)**2:(u-p.u)**2+(v-p.v)**2
       if(c<cost){cost=c;best=p}
     }
     if(best){best.used=true;shot.u=shot.x-best.x;shot.v=shot.y-best.y}
   }
   prev={x,y,row,t}
   if(!target||sparse)return
   const {x:rx,y:ry}=target,d=Math.hypot(rx,ry),nx=rx/d,ny=ry/d
   const vx=body?.t===t-1 ? .4*body.vx+.6*(x+rx-body.x):0
   const vy=body?.t===t-1 ? .4*body.vy+.6*(y+ry-body.y):0
   body={x:x+rx,y:y+ry,t,vx,vy}
   const near=[]
   for(const p of row){
     if(!p.foe||Math.hypot(p.x-body.x,p.y-body.y)>88)continue
     if(p.r===14)center=t
     else {
       if(near.some(a=>Math.hypot(p.x-a.x,p.y-a.y)>34))pair=t
       near.push(p)
     }
   }
   if(t-center>32||t-pair>32||d<190||d>790)return
   return {t,x,y,rx,ry,nx,ny,d,ux,uy,vx,vy,row,phase:t-center,hp:f.healthFraction}
 }
}

// Candidate path is an eight-tick impulse, followed by unforced drag.
// Unlike constant acceleration, the displacement saturates after release.
export function options(s,a,edge){
 const {x,y,ux,uy,vx,vy,rx,ry,nx,ny,d}=s
 const risk=new Float64Array(9),peak=new Float64Array(9)
 let incoming=0,outgoing=0
 for(const q of s.row){
   if(q.u===undefined)continue
   const dx=q.x-x-(q.foe?0:rx),dy=q.y-y-(q.foe?0:ry)
   if(dx*q.u+dy*q.v>=0)continue
   const speed=cruise/Math.hypot(q.u,q.v)
   peak.fill(0)
   let threat=0
   for(let h=2;h<=25;h++){
     const k=coast[h]+speed*(h-coast[h])
     const bx=dx+q.u*k-(q.foe?ux:vx)*coast[h]
     const by=dy+q.v*k-(q.foe?uy:vy)*coast[h]
     if(bx*bx+by*by>160**2)continue
     const reach=run*(h-2-coast[h-2]-(h>10?h-10-coast[h-10]:0))
     const mass=(q.r===14?1:.62)*(1-h/40)
     threat=Math.max(threat,mass*(1-(bx*bx+by*by)/10000))
     if(!q.foe)continue
     for(const [i,p] of dirs.entries()){
       const dist=((bx-p.u*reach)**2+(by-p.v*reach)**2)/63**2
       if(dist<2)peak[i]=Math.max(peak[i],mass*(2-dist)/(.55+dist))
     }
   }
   if(q.foe){incoming+=threat;for(let i=0;i<9;i++)risk[i]+=peak[i]}
   else outgoing+=threat
 }
 const forward=q=>q.u*nx+q.v*ny,side=q=>q.v*nx-q.u*ny
 const frozen=dirs.findIndex(q=>q.dx===a.dx&&q.dy===a.dy)
 const base=dirs[frozen]??dirs[4]
 const pick=score=>dirs.reduce((best,q,i)=>score(q,i)>score(dirs[best],best)?i:best,0)
 // One size-aware dodge, one step into space and one outward step.
 const choices=[frozen,
   pick((q,i)=>-risk[i]-.035*(q.u*ux+q.v*uy)+.07*(q.u*base.u+q.v*base.v)),
   pick((q,i)=>forward(q)-.68*risk[i]-.13*side(q)*(vy*nx-vx*ny)),
   pick((q,i)=>-forward(q)-.68*risk[i]+.13*side(q)*(vy*nx-vx*ny))]
 const features=[(d-430)/150,s.hp,s.phase/10-1,(ux*nx+uy*ny)/5,(uy*nx-ux*ny)/5,
   (vx*nx+vy*ny)/5,(vy*nx-vx*ny)/5,forward(base),side(base),incoming,outgoing,
   (x*nx+y*ny)/edge,(y*nx-x*ny)/edge,Math.min(edge-Math.abs(x),edge-Math.abs(y))/150,
   Math.cos(4*Math.atan2(ny,nx)),Math.sin(4*Math.atan2(ny,nx)),risk[frozen],risk[4]]
 for(const i of choices.slice(1)){
   const q=dirs[i]
   features.push(forward(q),side(q),risk[i],risk[frozen]-risk[i],q.u*base.u+q.v*base.v)
 }
 return {choices,features:features.map(v=>Math.round(60*clamp(v)))}
}
