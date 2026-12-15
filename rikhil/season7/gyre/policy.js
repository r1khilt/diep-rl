// Small, evolved residual controller over visual state. The four outputs
// adjust approach, lateral pressure, avoidance and trust in the pilot.
export const features=12,units=6,out=4
export function residual(p,s,home,away,health,edge){
  const {d,nx,ny,ux,uy,vx,vy,x,y,t}=s
  const clip=v=>Math.min(2,Math.max(-2,v))
  const a=x+s.rx,b=y+s.ry
  const inputs=[1,clip((d-365)/120),clip((nx*(vx-ux)+ny*(vy-uy))/6),
    (nx*uy-ny*ux)/6,(nx*vy-ny*vx)/6,
    clip(home),clip(away),clip(home-away),health*2-1,
    clip((edge-Math.max(Math.abs(x),Math.abs(y)))/200),
    clip((edge-Math.max(Math.abs(a),Math.abs(b)))/200),Math.min(t/600,1)]
  const v=[0,0,0,0]
  for(let i=0;i<units;i++){
    const index=i*(features+out)
    let z=0
    for(let j=0;j<features;j++)z+=p[index+j]*inputs[j]
    const h=Math.tanh(z)
    for(let j=0;j<out;j++)v[j]+=p[index+features+j]*h
  }
  return {gap:115*Math.tanh(v[0]),lateral:1.65*Math.tanh(v[1]),
    avoid:Math.exp(1.3*Math.tanh(v[2])),trust:1.25*Math.tanh(v[3])}
}
