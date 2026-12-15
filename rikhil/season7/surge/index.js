// Two contextual experts. Error diffusion converts continuous steering
// into discrete key pulses while preserving the pilot's other outputs.
export const width=12
const clip=x=>Math.max(-1,Math.min(1,x))
export function createSurge({surge:w},side,base){
 if(w.length!==width||!w.every(Number.isFinite))throw Error('Surge weights')
 let tick,out,swarm=false,error=0,prior,closing=0,pressure=0
 return f=>{
   if(!f?.alive)return base(f)
   if(tick===f.tick)return out
   tick=f.tick
   const a=out=base(f)
   let body,near=420,left=0,right=0
   for(const q of f.entities){
     if(q.self||q.color!==15)continue
     if(q.sides===4&&q.radius===31){body=q;swarm=true;continue}
     if(q.sides!==1)continue
     if(q.radius===34){body=q;continue}
     if(q.radius===17)swarm=true
     const d=Math.hypot(q.x,q.y)
     near=Math.min(near,d)
     if(d<330){
       if(q.x*a.dy-q.y*a.dx>0)left+=1-d/330
       else right+=1-d/330
     }
   }
   const d=body&&Math.hypot(body.x,body.y)
   if(!d||!(a.dx||a.dy)){prior=null;error=0;return a}
   const x=body.x/d,y=body.y/d
   closing=.7*closing+.3*(prior?clip((prior.d-d)/(10*(tick-prior.tick))):0)
   prior={d,tick}
   const danger=1-near/420
   pressure=.82*pressure+.18*danger
   const cross=Math.sign(a.dx*y-a.dy*x)||1
   const features=[1,clip((d-410)/220),closing,danger,3*(danger-pressure),clip((left-right)*cross)]
   let score=0
   for(let i=0;i<6;i++)score+=features[i]*w[i+(swarm?6:0)]
   error+=1.8*Math.tanh(score)*cross
   const steps=Math.round(error)
   error-=steps
   if(!steps)return a
   const theta=Math.atan2(a.dy,a.dx)+steps*Math.PI/4
   return out={...a,dx:Math.round(Math.cos(theta))||0,dy:Math.round(Math.sin(theta))||0}
 }
}
