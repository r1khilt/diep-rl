import {shot} from '../phase/lock.js'
import {muzzle,launch,cruise,travel} from '../breakwater/fan.js'

// Keep the camera anchor from the frame before each observed release.
// Reacquire an expanding shot by radius and its bearing from that anchor.
export function monitor(){
 const votes=Array.from({length:6},()=>new Float64Array(18))
 const times=launch.slice(),lastSeen=Array(6),cycles=new Uint16Array(18)
 let period=16,offset=2
 let last,follow=[],sum=0,n=0,gap=false,seen=0
 return (f,t)=>{
   if(last&&last.t!==t-1)gap=true
   const x=f.gridX,y=f.gridY,a=last?.x??x,b=last?.y??y
   last={x,y,t}
   const own=[],row=[]
   for(const q of f.entities){
     if(q.self||q.color!==2||q.sides!==1||q.radius!==10&&q.radius!==14)continue
     const u=x+q.x,v=y+q.y
     if((u-a)**2+(v-b)**2<71**2)row.push({x:u-a,y:v-b,radius:q.radius})
     if((u-x)**2+(v-y)**2<245**2)own.push({x:u,y:v,r:q.radius})
   }
   const newShot=shot(row)
   const next=[]
   for(const q of follow){
     const h=t-q.t
     if(h<1||h>4)continue
     if(h<4){next.push(q);continue}
     // The first camera appearance already includes a small forward step.
     const drag=1-.9**(h+1),length=muzzle[q.g]+travel[h]+cruise*drag
     let error=9**2,step
     for(const o of own){
       if(o.r!==q.r)continue
       const dx=o.x-q.x,dy=o.y-q.y,d2=(dx-q.u*length)**2+(dy-q.v*length)**2
       if(d2<error){error=d2;step=(Math.hypot(dx,dy)-length)/(h+drag)}
     }
     if(step!==undefined){sum+=step;n++}
   }
   if(newShot){
     const g=newShot.group
     for(const o of row){
       const m=Math.hypot(o.x,o.y)
       if(Math.abs(m-muzzle[g]-cruise*.1)<2.3)next.push({x:a,y:b,t,g,r:o.radius,u:o.x/m,v:o.y/m})
     }
     const span=t-lastSeen[g]
     if(span===16||span===17){
       cycles[span]++
       period=cycles[17]>cycles[16]?17:16
     }
     lastSeen[g]=t
     if(g===0)offset=t%period
     const position=(t-offset+period)%period
     // Independent estimates allow a single wing to move one tick.
     if(g>0){
       const v=votes[g]
       if(++v[position]>=v[times[g]])times[g]=position
     }
     seen++
   }
   follow=next

   const nominal=period===16&&times.every((v,i)=>v===launch[i])&&offset===2
   return {t,times:times.slice(),period,offset,nominal,group:times.indexOf((t+2-offset+period)%period),
      match:newShot?.group,ready:!gap&&seen>=12&&cycles[period]>=5&&offset===2&&times.every((v,i)=>!i||v>times[i-1]&&v<period&&votes[i][v]>=2),
      speed:n?sum/n:0,scale:1+(n?sum/n/cruise:0),n}
 }
}
