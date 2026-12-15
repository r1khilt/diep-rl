// Seek the narrow vertical band in which a wider camera can see a round
// rival without being seen. Reverse early if cornered.
const clip=(v,r=1)=>Math.max(-r,Math.min(r,v))
export function shadow(p,edge){
  let side
  return (s,base)=>{
    const {x,y,u,v,a,b,vx,vy,t}=s
    side??=Math.sign(y-b)||1
    if(Math.abs(y-b)>295)side=Math.sign(y-b)
    const goal=b+side*p.high
    const error=goal-y+vy*p.follow-v*p.damp
    const reach=a+vx*8-x-u*5
    const rim=clip(Math.sign(x)*(Math.abs(x)-edge+210)/145)
    const spin=Math.abs(x)>edge-150?-Math.sign(x):Math.floor(t/p.switch)%2?1:-1
    const dx=clip(reach/450)*p.followX+p.weave*spin+p.mix*base.dx-.45*rim
    const dy=p.lift*clip(error/105)+p.mix*base.dy
    const h=Math.hypot(dx,dy)||1
    return {...base,dx:Math.round(dx/h)||0,dy:Math.round(dy/h)||0}
  }
}
