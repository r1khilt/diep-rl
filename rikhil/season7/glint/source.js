import {z} from '../builds.js'
import {clip} from '../intercept/network.js'

const cruise=1.5*41*z,muzzle=120*1.01**44*z
const coast=h=>9*(1-.9**h)
const norm=Math.hypot
export const travel=h=>muzzle+cruise*(h+1-.9**(h+1))+coast(h)*15.7
const mix=(a,b,w)=>a+w*(b-a)

// Track different single rounds concurrently. Compare positions in world
// coordinates after removing the observed camera motion.
export function link(shots,old,dt,t){
 const edges=[]
 if(dt>=1&&dt<=7)for(const q of shots)for(const a of old){
   const u=(q.x-a.x)/dt,v=(q.y-a.y)/dt,m=norm(u,v)
   if(m<20||m>48)continue
   const gap=a.link?(u-a.u)**2+(v-a.v)**2:45+.7*(m-36)**2
   if(gap<155)edges.push({a,q,u,v,m,gap})
 }
 edges.sort((a,b)=>a.gap-b.gap)
 for(const {q,a,u,v,m} of edges){
   if(a.used||q.link)continue
   q.link=a.used=true
   q.first=a.first;q.startX=a.startX;q.startY=a.startY
   const end=cruise+(m-cruise)*dt*.9**dt/coast(dt)
   q.u=end*u/m;q.v=end*v/m;q.measured=m
 }
 for(const q of shots)if(!q.link){q.first=t;q.startX=q.x;q.startY=q.y}
}

// Every possible flight age implies a launch origin. A likelihood over
// these ages uses displacement over the whole track, arena bounds, and
// whether the resulting position agrees with the last visible body.
export function invert(q,t,edge,body,previous){
 const span=t-q.first
 if(span<1||span>10)return
 const dx=q.x-q.startX,dy=q.y-q.startY,dist=norm(dx,dy)
 if(dist<20)return
 const u=dx/dist,v=dy/dist
 const candidates=[]
 let best=Infinity
 for(let age=0;age<=24&&age<=q.first;age++){
   const before=travel(age),d=travel(age+span)-before
   const x=q.startX-before*u,y=q.startY-before*v,born=q.first-age-1
   const excess=Math.max(0,Math.max(Math.abs(x),Math.abs(y))-edge)
   let cost=((d-dist)/(1.15+.85*span))**2+(excess/16)**2
   if(body&&Math.abs(body.t-born)<40){
     const h=born-body.t,k=h>0?coast(h):Math.max(-5,h)
     const residual=norm(x-body.x-body.u*k,y-body.y-body.v*k)
     cost+=(residual/(10+4*Math.abs(h)))**2
   }
   if(previous&&born-previous.born>6&&born-previous.born<45){
     const h=born-previous.born
     cost+=(norm(x-previous.x,y-previous.y)/(45+4*h))**2
   }
   candidates.push({x,y,born,cost});best=Math.min(best,cost)
 }
 let total=0,x=0,y=0,born=0
 for(const q of candidates){
   const w=Math.exp(-.5*(q.cost-best))
   total+=w;x+=w*q.x;y+=w*q.y;born+=w*q.born
 }
 return {x:clip(x/total,edge),y:clip(y/total,edge),born:born/total,t,first:q.first,rx:-u,ry:-v,cost:best}
}

export function tracker(edge,crop=1,p={}){
 let prior=[],last,body,mark,older,fast=-Infinity,excluded=false
 const history=[]
 return (f,t)=>{
   const x=f.gridX,y=f.gridY,dt=t-last
   last=t
   const shots=[]
   let target
   for(const o of f.entities){
     if(o.self||o.color!==15)continue
     if(crop<1&&(Math.abs(o.x)>960*crop+o.radius||Math.abs(o.y)>540*crop+o.radius))continue
     if(o.sides===1&&o.radius===34)target=o
     else if(o.sides===1&&o.radius===14)shots.push({x:x+o.x,y:y+o.y,d:norm(o.x,o.y)})
     else if(o.sides!==1||o.radius<14||o.radius>=26)excluded=true
   }
   if(excluded)return
   link(shots,prior,dt,t);prior=shots
   if(target){
     const a=x+target.x,b=y+target.y,h=t-body?.t
     const u=h<=7?mix(body.u,(a-body.x)/h,1-.45**h):0
     const v=h<=7?mix(body.v,(b-body.y)/h,1-.45**h):0
     body={x:a,y:b,u,v,t}
   }
   for(const q of shots){
     if(!q.link||q.measured<34||q.first<mark?.first||(q.x-x)*q.u+(q.y-y)*q.v>0)continue
     if(q.measured>=35.8)fast=t
     if(t-q.first>5)continue
     const m=invert(q,t,edge,body,mark)
     if(!m||m.cost>40)continue
     if(!mark||q.first>mark.first+5)older=mark
     if(p.simple){
       m.x=clip(x+(q.x-x)*740/Math.max(q.d,1),edge)
       m.y=clip(y+(q.y-y)*740/Math.max(q.d,1),edge)
     }
     mark=m
   }
   if(t-fast>125)return
   const age=body?t-body.t:Infinity,fresh=t-mark?.t<68
   if(age>40&&!fresh)return
   let vx=0,vy=0
   if(mark&&older&&mark.born-older.born>6&&mark.born-older.born<55){
     vx=clip((mark.x-older.x)/(mark.born-older.born),6)
     vy=clip((mark.y-older.y)/(mark.born-older.born),6)
   }
   const w=fresh?clip(age/16):0
   const lead=mark?Math.min(12,t-mark.born):0
   const a=clip((1-w)*((body?.x??0)+coast(age)*(body?.u??0))+w*((mark?.x??0)+lead*vx),edge)
   const b=clip((1-w)*((body?.y??0)+coast(age)*(body?.v??0))+w*((mark?.y??0)+lead*vy),edge)
   const d=Math.max(1,norm(a-x,b-y)),nx=(a-x)/d,ny=(b-y)/d
   const state={x,y,t,d,rx:a-x,ry:b-y,nx,ny,age,body,mark,shots,history:history.slice(),
      vx:(1-w)*(body?.u??0)*.9**age+w*.4*vx,vy:(1-w)*(body?.v??0)*.9**age+w*.4*vy}
   history.unshift({x:a,y:b,t,mark})
   if(history.length>50)history.pop()
   return state
 }
}
