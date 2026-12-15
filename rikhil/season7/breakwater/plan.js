import {coast,group,H,muzzle,travel,rad} from './fan.js'
export const dirs=Array.from({length:9},(_,i)=>{
 const dx=i%3-1,dy=(i/3|0)-1,m=Math.hypot(dx,dy)||1
 return {dx,dy,x:dx/m,y:dy/m}
})
const clip=(v,r=1)=>Math.max(-r,Math.min(r,v))
const turn=coast.map((_,h)=>h<2?0:h-2-coast[h-2])

// Compare eight acceleration directions plus coasting. Penalize predicted
// movement past a wall in the rival's probability distribution.
export function paths(s,shots,enemy,p,speed,edge){
 const x=enemy?s.rx:0,y=enemy?s.ry:0,u=enemy?s.vx:s.ux,v=enemy?s.vy:s.uy
 const scores=new Float64Array(9),worst=new Float64Array(9)
 let pressure=0
 for(const q of shots){
   const r=34+q.r+(enemy?24:p.margin),safe=r*r
   worst.fill(0)
   let weight=0
   for(let h=Math.max(q.start,1);h<=H;h++){
     const a=q.x[h]-x-u*coast[h],b=q.y[h]-y-v*coast[h]
     const d2=a*a+b*b,k=speed*turn[h]
     if(d2>(k+1.42*r)**2)continue
     const mass=(q.bank[h]+p.floor*(q.power-q.bank[h]))*(1-h/39)
     weight=Math.max(weight,mass*(1-d2/(r+k)**2))
     for(let i=0;i<9;i++){
       const dir=dirs[i],dx=a-k*dir.x,dy=b-k*dir.y,d=(dx*dx+dy*dy)/safe
       if(d<2)worst[i]=Math.max(worst[i],mass*(2-d)/(.4+d))
     }
   }
   if(!enemy&&p.move&&p.couple){
     q.risks??=new Float64Array(9)
     q.risks.set(worst)
   }
   q.threat=weight
   pressure+=weight
   for(let i=0;i<9;i++)scores[i]+=worst[i]
 }
 if(enemy){
   let max=-Infinity
   for(let i=0;i<9;i++){
     const dir=dirs[i],motion=(dir.x*u+dir.y*v)/speed
     const outside=Math.max(Math.abs(s.x+x+u*5+dir.x*22),Math.abs(s.y+y+v*5+dir.y*22))-edge
     const acceleration=dir.x*s.ax+dir.y*s.ay
     scores[i]=p.inertia*motion-p.avoid*scores[i]-Math.max(0,outside)*.04+p.momentum*acceleration
     max=Math.max(max,scores[i])
   }
   let sum=0
   for(let i=0;i<9;i++)sum+=scores[i]=Math.exp(scores[i]-max)
   for(let i=0;i<9;i++)scores[i]/=sum
 }
 return {scores,pressure}
}

const offsets=[0,-16,16,-32,32,-48,48,-68,68]
export function fire(s,a,field,map,p,speed,edge,near){
 const {t,d,ux,uy,rx,ry,vx,vy}=s,g=group[t%16]
 if(!p.aim||!a.fire||g<0||d>625||d<115)return a
 const tilt=(t%16>=8?1:-1)*g*rad
 const original=Math.atan2(a.aimY*540,a.aimX*960)
 const power=g ? .6 : 1,r=g?10:14
 const arc=field.arc??travel
 let h=2
 while(h<H&&muzzle[g]+arc[h-2]<d)h++
 const mid=Math.atan2(ry+vy*coast[h]-uy,rx+vx*coast[h]-ux)
 const tx=new Float64Array(9),ty=new Float64Array(9)
 for(let k=0;k<9;k++){
   const dir=dirs[k],dist=p.drift*speed*turn[h]
   tx[k]=clip(s.x+rx+vx*coast[h]+dir.x*dist,edge)-s.x-ux
   ty[k]=clip(s.y+ry+vy*coast[h]+dir.y*dist,edge)-s.y-uy
 }
 const reserved=new Float64Array(field.foes.length)
 const paid=p.move&&p.couple?new Float64Array(reserved.length):null
 // Include direct interceptions outside the narrow offensive fan. Pick the
 // closest integer-time crossing of each threat with our outgoing arc.
 const blocks=[]
 if(p.intercept)for(const q of field.foes){
   if(q.threat<.1)continue
   let closest=r+q.r,angle
   for(let z=Math.max(2,q.start);z<=h;z++){
     const distance=muzzle[g]+arc[z-2]
     const x=q.x[z]-ux,y=q.y[z]-uy,miss=Math.abs(Math.hypot(x,y)-distance)
     if(miss<closest&&q.bank[z]>0){closest=miss;angle=Math.atan2(y,x)}
   }
   if(angle!==undefined)blocks.push(angle)
 }
 let top=-Infinity,best=original
 for(let j=-1;j<offsets.length+blocks.length;j++){
   const block=j>=offsets.length
   const angle=block?blocks[j-offsets.length]:j<0?original-tilt:mid+clip(offsets[j]/d,.33)
   const cx=Math.cos(angle),cy=Math.sin(angle)
   let hit=0,save=0,left=power
   reserved.fill(0)
   for(let k=0;k<9;k++){
     const miss=cx*ty[k]-cy*tx[k]
     if(!block||cx*tx[k]+cy*ty[k]>0)hit+=map.scores[k]*Math.exp(-.5*miss*miss/(p.width*p.width))
   }
   for(let z=2;z<=Math.min(h,H)&&left>0;z++){
     const distance=muzzle[g]+arc[z-2]
     if(distance>d-25)break
     const ax=ux+distance*cx,ay=uy+distance*cy
     for(let k=0;k<field.foes.length;k++){
       const q=field.foes[k]
       if(q.start>z||q.bank[z]<=reserved[k])continue
       const dx=q.x[z]-ax,dy=q.y[z]-ay
       if(dx*dx+dy*dy>(q.r+r+2)**2)continue
       const cost=Math.min(left,q.bank[z]-reserved[k],p.rate*power*q.power)
       reserved[k]+=cost;left-=cost;save+=cost*q.threat
     }
   }
   const value=hit*(1-p.block*(1-left/power))+p.protect*save/power+(j<0?p.tie:0)-(block?1-p.intercept:0)
   if(value>top){top=value;best=angle+tilt;paid?.set(reserved)}
 }
 // Credit only the fraction of an incoming threat we expect the selected
 // shot to absorb. Recompute all contacts from new observations next tick.
 if(paid)for(let k=0;k<paid.length;k++){
   if(!paid[k])continue
   const q=field.foes[k],share=p.couple*paid[k]/q.power
   for(let i=0;i<9;i++)near.scores[i]-=share*q.risks[i]
   near.pressure-=share*q.threat
 }
 if(best===original)return a
 return {...a,aimX:.55*Math.cos(best),aimY:.55*960/540*Math.sin(best)}
}

export function move(s,a,near,far,p,edge){
 if(!p.move)return a
 const {x,y,nx,ny,vx,vy,d,t}=s
 const forward=clip((d-p.gap)/130)*p.drive+p.attack*clip(far.pressure-near.pressure)
 const slide=(Math.floor(t/p.turn)%2?1:-1)*p.slide+.4*clip((ny*x-nx*y)/400)+(p.lateral??0)
 const mx=nx*forward-ny*slide+.1*vx+p.hold*a.dx-.45*(x/edge)**3
 const my=ny*forward+nx*slide+.1*vy+p.hold*a.dy-.45*(y/edge)**3
 let value=-Infinity,best
 for(let i=0;i<9;i++){
   const dir=dirs[i],score=mx*dir.x+my*dir.y-p.danger*near.scores[i]
   if(score>value){value=score;best=dir}
 }
 return {...a,dx:best.dx,dy:best.dy}
}
