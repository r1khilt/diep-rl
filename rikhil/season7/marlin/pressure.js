// Estimate density and side imbalance eight camera ticks ahead.
// The selected negative brake commits through dense approaching waves.
export function pressure(s,p,base,edge){
  const {units,x,y,nx,ny,vx,vy,u,v,d}=s
  let mass=0,skew=0
  for(const q of units){
    const dx=q.x-x+8*(q.u-u),dy=q.y-y+8*(q.v-v)
    const threat=1/(1+(dx*dx+dy*dy)/p.range**2)
    mass+=threat
    skew+=threat*Math.max(-1,Math.min(1,(nx*dy-ny*dx)/85))
  }
  const brake=Math.min(1,mass/p.cap)
  const closing=Math.max(-1,Math.min(1,(d-50)/90))-brake*p.strength
  const tangent=(nx*vy-ny*vx)*.11-skew*p.evade
  const X=closing*nx-tangent*ny+p.blend*base.dx-.66*(x/edge)**7
  const Y=closing*ny+tangent*nx+p.blend*base.dy-.66*(y/edge)**7
  return {...base,dx:Math.abs(X)>.414*Math.abs(Y)?Math.sign(X):0,
    dy:Math.abs(Y)>.414*Math.abs(X)?Math.sign(Y):0}
}
