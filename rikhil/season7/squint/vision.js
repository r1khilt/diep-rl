import {z,accel} from '../builds.js'
import {quantize,clip} from '../intercept/network.js'
import {cruise,rad,muzzle} from '../breakwater/fan.js'
import {slots} from '../drift/filter.js'
import {mirror} from '../drift/index.js'

const coast=Array.from({length:65},(_,h)=>9*(1-.9**h))
export const travel=coast.map((c,h)=>cruise*h+c*29.5*z/.9)
const step=accel(0)
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export function release(s,half){
 if(half?.kind==='stable'){
   if(half.active)return {g:half.group,delay:half.delay,kind:'half',certainty:1}
   return
 }
 if(s.active){
   const list=slots(s,mirror),q=list[0]
   if(q)return {g:q.g,delay:q.h,kind:'variable',certainty:q.weight/list.reduce((v,r)=>v+r.weight,0)}
 }else if(!s.c.half&&!s.c.jitter&&s.c.offset>=3&&s.c.offset<=10&&s.c.points>=8){
   const g=s.c.times.indexOf(s.t%s.c.period)
   if(g>=0)return {g,delay:s.c.offset,kind:'fixed',certainty:1}
 }
}

// Estimate the launch origin from the last camera and already issued motions.
export function geometry(s,when,a,edge,history){
 const {g,delay}=when
 const {x,y,rx,ry,vx,vy,ux,uy,t}=s
 let dx=0,dy=0,sx=ux,sy=uy
 for(let j=1;j<delay;j++){
   const action=history.find(q=>q.t<=t+j-delay)
   sx=.9*sx+step*(action?.dx??0);sy=.9*sy+step*(action?.dy??0)
   dx+=sx;dy+=sy
 }
 dx=clip(x+dx,edge)-x;dy=clip(y+dy,edge)-y
 let h=delay,ax,ay
 for(;h<=52;h++){
   ax=clip(x+rx+vx*coast[h],edge)-x-dx
   ay=clip(y+ry+vy*coast[h],edge)-y-dy
   if(h===52||muzzle[g]+travel[h-delay]>=Math.hypot(ax,ay))break
 }
 const line=Math.atan2(ay,ax),original=Math.atan2(a.aimY*540-dy,a.aimX*960-dx)
 const tilt=(wrap(original-line)<0?-1:1)*g*rad
 const scale=2+.94*(h-coast[h])
 return {...when,dx,dy,h,line,tilt,scale,r:Math.hypot(ax,ay),base:wrap(original-line-tilt),tx:x+dx+ax,ty:y+dy+ay}
}

// Predict lanes that remain after visible contacts, including how recent
// pressure changed as the opposing body began turning.
export function pressure(s,shots,enemy){
 const bins=[0,0,0,0,0]
 const x=enemy?s.rx:0,y=enemy?s.ry:0,u=enemy?s.vx:s.ux,v=enemy?s.vy:s.uy
 for(const q of shots){
   let lane=0,peak=0
   for(let h=1;h<q.bank.length;h++){
     const dx=q.px[h]-x-u*coast[h],dy=q.py[h]-y-v*coast[h]
     const value=q.bank[h]*(1-(dx*dx+dy*dy)/165**2)*(1-h/38)
     if(value>peak){
       lane=2+clip(Math.round((s.nx*dy-s.ny*dx)/44),2)
       peak=value
     }
   }
   bins[lane]+=peak
 }
 return [bins[2],bins[3]-bins[1],bins[1]+bins[3],bins[4]-bins[0]]
}

export function encode(s,geo,past,edge){
 const {nx,ny,ux,uy,vx,vy,d,x,y,rx,ry,t}=s,a=x+rx,b=y+ry
 const data=[(d-420)/300,(geo.h-18)/13,(geo.delay-5)/3,geo.certainty]
 const vector=(u,v,k)=>data.push((u*nx+v*ny)/k,(v*nx-u*ny)/k)
 vector(vx,vy,6);vector(ux,uy,6)
 for(const n of [4,9,18,30]){
   const prev=past.find(q=>t-q.t>=n)
   if(prev)vector((a-prev.x)/(t-prev.t),(b-prev.y)/(t-prev.t),6)
   else vector(vx,vy,6)
 }
 const prev=past.find(q=>t-q.t>=5)
 if(prev)vector(vx-prev.vx*.9**(t-prev.t),vy-prev.vy*.9**(t-prev.t),2.5)
 else vector(0,0,1)
 vector(a,b,edge)
 vector(Math.sign(a)*Math.max(0,Math.abs(a)+122-edge),Math.sign(b)*Math.max(0,Math.abs(b)+122-edge),90)
 data.push(...s.out,...s.incoming,...(prev?.out??s.out))
 data.push(Math.cos(4*Math.atan2(ny,nx)),Math.sin(4*Math.atan2(ny,nx)))
 return data.map(quantize)
}

// Interpolate only at training time, after a visible crossing has arrived.
// A lost body or a long gap cancels all outstanding examples.
export function recorder(){
 const rows=[],pending=[]
 let prior,interpolated=0
 function observe(s){
   if(!s||!prior||s.t-prior.t>5)pending.length=0
   if(!s){prior=null;return}
   const x=s.x+s.rx,y=s.y+s.ry
   for(let i=pending.length-1;i>=0;i--){
     const q=pending[i]
     if(q.due>s.t)continue
     const w=(q.due-prior.t)/(s.t-prior.t)
     if(w<1)interpolated++
     const dx=prior.x+(x-prior.x)*w-q.tx,dy=prior.y+(y-prior.y)*w-q.ty
     const offset=dy*Math.cos(q.line)-dx*Math.sin(q.line)
     rows.push({x:q.input,offset,scale:q.scale,r:q.r,base:q.base,g:q.g,h:q.h})
     pending.splice(i,1)
   }
   prior={x,y,t:s.t}
 }
 return {observe,add:(s,geo,input)=>pending.push({...geo,input,due:s.t+geo.h}),
    sample:()=>({rows,interpolated})}
}
