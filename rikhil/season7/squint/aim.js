import {utility} from '../intercept/index.js'
import {clip,bins,mid} from '../intercept/network.js'
import {muzzle} from '../breakwater/fan.js'
import {horizon,coast} from '../ripple/lanes.js'
import {travel} from './vision.js'

const coasting=Float64Array.from({length:bins},(_,i)=>Number(i===mid))
const offsets=[0,-10,10,-20,20,-30,30,-44,44,-60,60,-80,80]
export const defaults={block:.84,protect:.46,rate:.56,tie:.025}

export function select(s,geo,probs,rows,params,a){
 const p=probs??coasting,{delay,h,g,r,line,base,tilt,dx,dy}=geo
 const {block,protect,rate,tie}=params
 const power=g?.6:1,radius=g?10:14
 const foes=(block||protect)?rows.foes:[]
 const paid=new Float64Array(foes.length)
 // Reward intercepting the pellets most likely to hit a coasting pilot.
 if(protect)for(const q of foes){
   let peak=0
   for(let k=delay;k<=horizon;k++){
     const x=q.px[k]-s.ux*coast[k],y=q.py[k]-s.uy*coast[k]
     if(q.bank[k]>0)peak=Math.max(peak,(1-(x*x+y*y)/(q.r+69)**2)*(1-k/38))
   }
   q.threat=peak
 }
 function score(angle){
   if(Math.abs(angle)>.64)return -1
   const u=Math.cos(line+angle),v=Math.sin(line+angle)
   let left=power,save=0
   paid.fill(0)
   if(foes.length)for(let k=delay;k<=Math.min(h,horizon)&&left>0;k++){
     const z=muzzle[g]+travel[k-delay]
     if(z>r-25)break
     const x=dx+z*u,y=dy+z*v
     for(let i=0;i<foes.length;i++){
       const q=foes[i]
       if(q.bank[k]<=paid[i]||(q.px[k]-x)**2+(q.py[k]-y)**2>(q.r+radius+2)**2)continue
       const cost=Math.min(left,q.bank[k]-paid[i],rate*power*q.power)
       left-=cost;paid[i]+=cost
       if(protect)save+=cost*q.threat
     }
   }
   return utility(geo,p,angle)*(1-block*(1-left/power))+protect*save/power
 }
 let best=score(base)+tie,pick=base
 for(const offset of offsets){
   const angle=clip(offset/r,.32),value=score(angle)
   if(value>best){best=value;pick=angle}
 }
 if(pick===base)return a
 const target=line+tilt+pick,x=dx+500*Math.cos(target),y=dy+500*Math.sin(target)
 const scale=Math.max(1,Math.abs(x)/960,Math.abs(y)/540)
 return {...a,aimX:clip(x/960/scale),aimY:clip(y/540/scale)}
}
