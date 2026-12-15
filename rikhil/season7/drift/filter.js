import {shot,calibrator} from '../phase/lock.js'

const angleError=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))
const max=16
const table=()=>new Float64Array(max+1)

// Estimate which prior command produced each observed pair. Conditioning
// on camera gaps distinguishes a fresh catch-up image from regular arrivals.
export function lagFilter(){
 const clock=calibrator(),commands=[],hist=[table(),table(),table(),table()]
 let first,prior,firstGap,irregular=false,changes=0,matches=0
 const observe=f=>{
   const t=f.tick-(first??=f.tick),x=f.gridX,y=f.gridY
   const dt=prior?t-prior.t:0
   if(dt){
     firstGap??=dt
     if(dt!==firstGap)irregular=true
     if(dt!==1)changes++
   }
   const ux=dt?(x-prior.x)/dt:0,uy=dt?(y-prior.y)/dt:0
   prior={x,y,t}
   const row=[]
   for(const q of f.entities){
     if(q.self||q.color!==2||q.sides!==1||q.radius!==10&&q.radius!==14)continue
     const u=q.x+ux,v=q.y+uy
     if(u*u+v*v<71**2)row.push({x:u,y:v,radius:q.radius})
   }
   const c=clock.observe(t,row),q=shot(row)
   if(q){
     let norm=0
     for(const cmd of commands){
       const h=t-cmd.t
       cmd.weight=0
       if(h<2||h>max)continue
       const bearing=Math.atan2(cmd.y-y+uy,cmd.x-x+ux)
       const e=angleError(q.angle,bearing)
       if(e>.3)continue
       const bandwidth=.087+.009*Math.min(4,dt-1)
       norm+=cmd.weight=Math.exp(-.5*(e/bandwidth)**2)
     }
     if(norm>.08){
       for(const list of hist)for(let h=2;h<=max;h++)list[h]*=.98
       for(const cmd of commands)if(cmd.weight){
         const h=t-cmd.t,w=cmd.weight/norm
         hist[0][h]+=w
         hist[cmd.gap][h]+=w
       }
       matches++
     }
   }
   const gap=Math.min(3,Math.max(1,dt)),mass=table()
   let total=0,mean=0
   for(let h=2;h<=max;h++){
     const prior=.85*Math.exp(-.5*((h-5.1)/1.65)**2)
     const evidence=hist[0][h]*.4+hist[gap][h]
     const w=mass[h]=prior+evidence
     total+=w;mean+=h*w
   }
   for(let h=2;h<=max;h++)mass[h]/=total
   return {t,x,y,ux,uy,dt,gap,c,mass,mean:mean/total,matches,observed:q?.group,
     active:irregular&&changes>=3&&t>=36&&c.points>=4}
 }
 const remember=(s,a)=>{
   if(a.fire)commands.unshift({x:s.x+a.aimX*960,y:s.y+a.aimY*540,t:s.t,gap:s.gap})
   while(commands.length&&s.t-commands.at(-1).t>=max)commands.pop()
   return a
 }
 return {observe,remember}
}

// Rank every group that the next command could control. An observation
// two ticks after a command is the earliest possible visible release.
export function slots(s,p){
 const {t,c,mass}=s
 const list=[]
 for(let h=2;h<mass.length;h++){
   const g=c.times.indexOf((t+h-c.offset+c.period)%c.period)
   if(g<0)continue
   const weight=p.fixed?Math.exp(-.5*((h-p.fixed)/p.width)**2):mass[h]**p.sharp
   list.push({h,g,weight:weight*(g?1:p.center)})
 }
 return list.sort((a,b)=>b.weight-a.weight)
}
