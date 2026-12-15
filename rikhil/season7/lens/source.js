import {clip,quantize} from '../intercept/network.js'
const norm=Math.hypot
const smooth=(a,b,w)=>a+w*(b-a)

// Match the small rounds using world positions and recent velocity. Work
// across modest gaps. Leave uncertain matches as single observations.
export function match(shots,prior,dt){
 if(!Number.isInteger(dt)||dt<1||dt>5)return
 const pairs=[]
 for(const q of shots)for(const a of prior){
   const u=(q.x-a.x)/dt,v=(q.y-a.y)/dt,m=norm(u,v)
   if(m<14||m>39)continue
   const cost=a.u||a.v?(u-a.u)**2+(v-a.v)**2:45+.3*(m-26)**2
   if(cost<120)pairs.push({a,q,u,v,cost})
 }
 pairs.sort((a,b)=>a.cost-b.cost)
 for(const {a,q,u,v} of pairs){
   if(q.link||a.taken)continue
   q.link=a.taken=true
   const w=a.link?.68:1
   q.u=smooth(a.u,u,w);q.v=smooth(a.v,v,w)
 }
}

// The latest shots are often farthest from the camera. Trace them backward
// to the current depth hypothesis rather than assuming a fixed bearing from
// our body. Discard rays pointing away from the camera or crossing a side.
export function trace(shots,x,y,depth){
 let total=0,bx=0,by=0,links=0,rx=0,ry=0
 const far=shots.reduce((m,q)=>Math.max(q.d,m),0)
 if(far<165)return
 const r=Math.max(far+45,depth)
 for(const q of shots){
   if(q.d<Math.max(145,far-225))continue
   const a=(q.x-x)/q.d,b=(q.y-y)/q.d
   const m=norm(q.u,q.v)
   if(m&&a*q.u+b*q.v>-.65*m)continue
   const u=m?-q.u/m:a,v=m?-q.v/m:b
   const step=Math.min(445,Math.max(0,r-q.d))
   const w=(m?1:.26)*Math.exp((q.d-far)/135)
   bx+=w*(q.x+step*u);by+=w*(q.y+step*v);total+=w
   rx+=w*u;ry+=w*v
   if(m)links++
 }
 const agreement=norm(rx,ry)/total
 if(!total||agreement<.8)return
 return {x:bx/total,y:by/total,links,far,agreement,rx:rx/total,ry:ry/total}
}

export function tracker(edge,crop=1){
 let previous=[],last,body,mark,seen=-Infinity,good=0,excluded=false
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
     else if(o.sides===1&&o.radius===10)shots.push({x:x+o.x,y:y+o.y,d:norm(o.x,o.y),u:0,v:0})
     // Fading small rounds pass through radii 11, 12, 13, 15 and 16.
     else if(o.sides!==1||o.radius===14||o.radius>=18)excluded=true
   }
   if(excluded)return
   match(shots,previous,dt);previous=shots
   if(target){
     const a=x+target.x,b=y+target.y,h=t-body?.t
     let u=0,v=0
     if(h<=6){
       const w=1-.46**h
       u=smooth(body.u,(a-body.x)/h,w)
       v=smooth(body.v,(b-body.y)/h,w)
     }
     body={x:a,y:b,t,u,v}
   }
   const age=body?t-body.t:Infinity,coast=9*(1-.9**age)
   const ax=body&&clip(body.x+body.u*coast,edge),ay=body&&clip(body.y+body.v*coast,edge)
   const depth=age<45?norm(ax-x,ay-y):crop*745
   const q=trace(shots,x,y,depth)
   if(q){
     const w=t-mark?.t<14?1-.72**Math.min(4,t-mark.t):1
     const a=clip(q.x,edge),b=clip(q.y,edge)
     mark={x:smooth(mark?.x??a,a,w),y:smooth(mark?.y??b,b,w),t,...{rx:q.rx,ry:q.ry,far:q.far}}
   }
   if(shots.length>=3&&q&&q.links>=2){
     if(++good>=3)seen=t
   }else good=Math.max(0,good-1)
   const fresh=t-mark?.t<38
   if(age>45&&!fresh||t-seen>=84)return
   const w=!fresh?0:clip(age/22)
   const a=smooth(ax??mark.x,mark?.x??ax,w),b=smooth(ay??mark.y,mark?.y??ay,w)
   const d=Math.max(1,norm(a-x,b-y)),nx=(a-x)/d,ny=(b-y)/d
   const state={x,y,t,d,rx:a-x,ry:b-y,nx,ny,age,body,mark,shots,history:history.slice(),
     vx:body&&age<18?body.u*.9**age:0,vy:body&&age<18?body.v*.9**age:0}
   history.unshift({x:a,y:b,t,mark})
   if(history.length>50)history.pop()
   return state
 }
}

export function encode(s,g,edge){
 const {x,y,nx,ny,d,rx,ry,age,t,body,mark}=s,a=x+rx,b=y+ry
 const data=[(d-530)/325,(g.h-25)/14,Math.min(2,age/24),(g.delay-4)/2]
 const vector=(u,v,k)=>data.push((u*nx+v*ny)/k,(v*nx-u*ny)/k)
 vector(s.ux,s.uy,6)
 vector(s.vx,s.vy,6)
 vector(a,b,edge)
 vector(Math.sign(a)*Math.max(0,Math.abs(a)+168-edge),Math.sign(b)*Math.max(0,Math.abs(b)+168-edge),115)
 vector(Math.sign(nx)*Math.max(0,Math.abs(rx)-740),Math.sign(ny)*Math.max(0,Math.abs(ry)-405),160)
 vector(body?.u??0,body?.v??0,6)
 vector((body?.x??a)-a,(body?.y??b)-b,90)
 vector((mark?.x??a)-a,(mark?.y??b)-b,105)
 vector(mark?.rx??0,mark?.ry??0,1)
 for(const n of [4,10,21,34]){
   const old=s.history.find(q=>t-q.t>=n)
   if(old)vector((a-old.x)/(t-old.t),(b-old.y)/(t-old.t),6)
   else vector(0,0,6)
 }
 for(const n of [5,15,27]){
   const old=s.history.find(q=>t-q.t>=n)
   if(old?.mark&&mark)vector((mark.x-old.mark.x)/(t-old.t),(mark.y-old.mark.y)/(t-old.t),7)
   else vector(0,0,1)
 }
 return data.map(quantize)
}
