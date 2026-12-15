import {lagFilter,slots} from '../drift/filter.js'
const rad=Math.PI/12
const sq=x=>x*x
const gap=a=>Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))
// Each release time generates a weighted mixture over two possible barrel
// directions per target. Choose a mode of the joint density only if it
// improves predicted angular coverage over the actual pilot command.
export function fan(edge){
  const lag=lagFilter()
  return (f,s,p,base)=>{
    const l=lag.observe(f)
    const {c}=l
    if(!s||s.age>4||s.d<150||!base.fire||!c.jitter&&!c.half&&p.noClean)
      return lag.remember(l,base)
    const {x,y,u,v,vx,vy,a,b,units}=s
    const center=Math.atan2(base.aimY*540,base.aimX*960)
    const beams=[]
    const clamp=x=>Math.min(edge,Math.max(-edge,x))
    const fixed=c.half?(c.offset===2?2.5:4.5):c.jitter?null:2
    const releases=slots(l,{fixed,sharp:p.sharp,width:c.half?.6:.33,center:1.55})
    const weight=releases[0]?.weight??0
    if(!weight)return lag.remember(l,base)
    function target(X,Y,U,V,r,w,k){
      for(const release of releases){
        const {g,h,weight:z}=release
        if(z<weight*.22)break
        let dx=X-x,dy=Y-y,t
        for(let i=0;i<2;i++){
          t=h+k*Math.max(0,(Math.hypot(dx,dy)-100)/18)
          dx=clamp(X+t*U)-x-u*(h-1)
          dy=clamp(Y+t*V)-y-v*(h-1)
        }
        const d=Math.hypot(dx,dy)
        if(d<40)continue
        const phi=Math.atan2(dy,dx),sigma=Math.min(.6,(r+.75*t)/d)
        const gain=w*z/weight*r/(r+.7*t)
        beams.push({angle:phi-g*rad,sigma,gain})
        if(g)beams.push({angle:phi+g*rad,sigma,gain})
      }
    }
    target(a,b,vx,vy,39,1,p.lead)
    for(const q of units){
      const dx=q.x-x,dy=q.y-y
      const du=q.u-u,dv=q.v-v
      const t=Math.min(14,Math.max(0,-(dx*du+dy*dv)/(1+du*du+dv*dv)))
      const near=Math.hypot(dx+du*t,dy+dv*t)
      target(q.x,q.y,q.u,q.v,25,p.focus*(.24+1/(1+sq(near/145))),.8)
    }
    function utility(phi){
      let score=0
      for(const q of beams){
        const e=gap(phi-q.angle)/q.sigma
        score+=q.gain/(1+e*e*e*e)
      }
      return score
    }
    let best=utility(center)+p.margin,theta
    for(const q of beams){
      const value=utility(q.angle)-p.bias*gap(q.angle-center)
      if(value>best){best=value;theta=q.angle}
    }
    if(theta===undefined)return lag.remember(l,base)
    return lag.remember(l,{...base,aimX:.55*Math.cos(theta),aimY:.55*960/540*Math.sin(theta)})
  }
}
