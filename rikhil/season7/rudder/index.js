export function detector(){
 let hits=[],last=-100,blocked=false
 return (f,b)=>{
   if(blocked||!b)return false
   if(hits.length>=3)return true
   const d=Math.hypot(b.x,b.y)
   if(d<205||f.tick-last<6)return false
   const shots=[]
   for(const q of f.entities){
     if(q.self||q.color!==15||q===b)continue
     const x=q.x-b.x,y=q.y-b.y,r=Math.hypot(x,y)
     if(r<42||r>105)continue
     if(q.sides!==1||q.radius!==14||-(x*b.x+y*b.y)<.52*r*d){blocked=true;return false}
     shots.push({x,y,r})
   }
   if(shots.length!==2)return false
   const [u,v]=shots,h=Math.hypot(u.x-v.x,u.y-v.y)
   if(h<31||h>47||Math.abs(u.r-v.r)>10)return false
   hits=hits.filter(t=>f.tick-t<=100)
   hits.push(f.tick);last=f.tick
   return hits.length>=3
 }
}
const clip=x=>Math.min(1,Math.max(-1,x))
export function createRudder(p,side,base){
 const trigger=detector()
 let prev,last,out,first,at,id,q,sign,damage=-1e4,hp=1,regular=true,half=true
 const stats={at:null,changed:0,id:null}
 const act=f=>{
   if(!f?.alive)return base(f)
   if(f.tick===last)return out
   if(last!==undefined){
     if(f.tick-last!==1)regular=false
     if(f.tick-last!==2)half=false
   }
   last=f.tick
   const a=base(f),t=f.tick-(first??=f.tick)
   if(f.healthFraction<hp-.02)damage=t
   hp=f.healthFraction
   const b=f.entities.find(o=>!o.self&&o.color===15&&o.sides===1&&o.radius===34)
   if(!b)return out=a
   const x=f.gridX+b.x,y=f.gridY+b.y,dt=t-prev?.t
   const vx=dt<=6?(x-prev.x)/dt:0,vy=dt<=6?(y-prev.y)/dt:0
   prev={x,y,t}
   if(!q){
     if(!trigger(f,b))return out=a
     id=regular?'regular':half?'sampled':'irregular'
     q=p[id]??p
     at=stats.at=t;stats.id=id
   }
   if(q.keep||t-at<q.wait||t-damage<q.rest)return out=a
   const d=Math.max(1,Math.hypot(b.x,b.y)),nx=b.x/d,ny=b.y/d
   const turn=t-at-q.wait
   if(turn%(q.on+q.off)>=q.on)return out=a
   sign??=Math.sign(nx*a.dy-ny*a.dx)||1
   let spin=(q.turn&&Math.floor(turn/q.turn)%2?-1:1)*sign
   // Shift along the side opposite the leading group, or cross the line
   // while the opponent commits to a strafe. Stay on one side per epoch.
   if(q.track){
     const lateral=nx*vy-ny*vx
     if(Math.abs(lateral)>1.5)spin=q.track*Math.sign(lateral)
   }
   const dynamicGap=q.gap+(q.surge&&t-damage>100?-q.surge:0)
   const drive=clip((d-dynamicGap)/100)
   const axis=(u,v)=>Math.abs(u+q.hold*v)<.32?0:Math.sign(u+q.hold*v)
   const dx=axis(nx*drive-ny*q.orbit*spin+vx*q.lead,a.dx)
   const dy=axis(ny*drive+nx*q.orbit*spin+vy*q.lead,a.dy)
   if(dx===a.dx&&dy===a.dy)return out=a
   stats.changed++
   return out={...a,dx,dy}
 }
 act.sample=()=>stats
 return act
}
