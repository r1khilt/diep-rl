// Estimate what a Cross-style opponent would aim at us. Only the mutual
// line of sight, our own position history and public fan geometry are used.
import {steer} from '../vtrace/index.js'
import {z} from '../builds.js'

const error=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))
export function shadow(edge){
  const plans=new Map()
  let prev,vx=0,vy=0,n=0,sum=0,outliers=0
  return (f,t,s)=>{
    if(!s||s.lag)return
    const {x,y,rx,ry}=s,a=x+rx,b=y+ry,dt=prev?t-prev.t:100
    if(dt>6)vx=vy=0
    else{
      vx+=.52*((x-prev.x)/dt-vx)
      vy+=.52*((y-prev.y)/dt-vy)
      const ux=(a-prev.a)/dt,uy=(b-prev.b)/dt
      const aim=steer({...s,x:a,y:b,rx:-rx,ry:-ry,vx,vy,ux,uy},0,3,{},edge,z*41,false)
      plans.set(t,{ax:a+960*aim.aimX,ay:b+540*aim.aimY,group:s.group})
    }
    const origin=prev
    prev={x,y,a,b,t}
    const plan=plans.get(t-2)
    plans.delete(t-2)
    if(plan?.group&&dt===1){
      // Match visible pellets independently. A wing may be lost to an
      // immediate collision. Skip the wide central round.
      const spread=plan.group*Math.PI/12
      const angle=Math.atan2(plan.ay-origin.b,plan.ax-origin.a)
      for(const o of f.entities){
        if(o.color!==15||o.sides!==1||o.radius!==10)continue
        const dx=o.x+x-origin.a,dy=o.y+y-origin.b,r=Math.hypot(dx,dy)
        if(Math.abs(r-(95-6*plan.group)*1.01**44*z)>2)continue
        const ang=Math.atan2(dy,dx)
        const deviation=Math.min(error(ang,angle+spread),error(ang,angle-spread))
        n++
        sum+=Math.min(.25,deviation)
        if(deviation>.116)outliers++
      }
    }
    return {n,error:n?sum/n:0,outliers}
  }
}

// Require repeated large deviations, and stay conservative with low HP.
export function allow(evidence,health){
  return health>=.45&&evidence?.n>=8&&evidence.outliers>=2&&
    evidence.outliers>=.09*evidence.n&&evidence.error>=.054
}
