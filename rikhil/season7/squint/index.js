import {z} from '../builds.js'
import {observe} from '../vtrace/index.js'
import {recognize} from '../pulse/index.js'
import {lagFilter} from '../drift/filter.js'
import {timing} from '../swell/clock.js'
import {tracks} from '../swell/track.js'
import {forecast} from '../ripple/lanes.js'
import {release,geometry,pressure,encode,recorder} from './vision.js'
import {compile} from '../intercept/network.js'
import {select,defaults} from './aim.js'

// Use only differences between delivered frame timestamps. A single lost
// packet and the regular half-rate camera both produce two-tick gaps.
export function recovery({gap,wait,repeat=1}){
 if(!Number.isInteger(gap)||gap<3||!Number.isInteger(wait)||wait<1||
    !Number.isInteger(repeat)||repeat<1)throw Error('Invalid recovery window')
 let until=0,strikes=0
 return ({t,dt})=>{
   if(dt>=gap&&++strikes>=repeat)until=t+wait
   return t<until
 }
}

export function createSquint({build,squint:p},side,base){
 if(build.tank!==42||build.stats.join()!=='0,7,7,7,7,3,2,0')throw Error('Expected Northstar build')
 if(!['record','learned','coast'].includes(p.mode))throw Error('Invalid Squint mode')
 p={...defaults,...p}
 const edge=side*z/2,watch=observe(edge),seen=recognize(),lag=lagFilter(),clock=timing()
 const net=p.mode==='learned'?compile(p.net):null,log=p.mode==='record'?recorder():null
 const pause=p.recovery?recovery(p.recovery):null
 const previous=[],past=[]
 let last,command,old=[],tick,active=0,changed=0
 const act=f=>{
   if(!f?.alive)return base(f)
   if(last===f.tick)return command
   last=f.tick
   const a=base(f),l=lag.observe(f),{t}=l,c=clock.observe(f,t),s=watch(f,t,a)
   const skipped=pause?.(l)
   function finish(out){
     const m=Math.hypot(out.dx,out.dy)||1
     previous.unshift({t,dx:out.dx/m,dy:out.dy/m})
     if(previous.length>18)previous.pop()
     return command=clock.remember(t,lag.remember(l,out))
   }
   const visible=seen(f,t)&&s
   log?.observe(visible)
   if(!visible||(!l.active&&c?.kind!=='stable'&&l.c.offset===2)){past.length=0;return finish(a)}
   const dt=t-tick
   old=tracks(f,old,dt,s,{fresh:true});tick=t
   const rows=forecast(old,.56)
   s.out=pressure(s,rows.allies,true);s.incoming=pressure(s,rows.foes,false)
   const when=release(l,c)
   let out=a
   if(!skipped&&when&&t>=56&&a.fire&&s.d>120&&s.d<865&&(!p.only||p.only===when.kind)){
     const geo=geometry(s,when,a,edge,previous),input=encode(s,geo,past,edge)
     active++
     if(log)log.add(s,geo,input)
     else out=select(s,geo,net?.(input),rows,p,a)
     if(out!==a)changed++
   }
   past.unshift({x:s.x+s.rx,y:s.y+s.ry,vx:s.vx,vy:s.vy,t,out:s.out})
   if(past.length>36)past.pop()
   return finish(out)
 }
 if(log||p.collect)act.sample=()=>({active,changed,...log?.sample()})
 return act
}
