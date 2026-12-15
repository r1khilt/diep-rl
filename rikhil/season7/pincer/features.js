// Only the first received view of the two bodies is used. Signed bearing
// and wall room account for directional bias in the minion spawn.
export function geometry(s,edge){
  const {x,y,a,b,nx,ny,d,t}=s
  return [nx,ny,d/520,Math.abs(nx),Math.abs(ny),nx*ny,
    Math.abs(a-x)/500,Math.abs(b-y)/500,(edge-Math.abs(x))/500,(edge-Math.abs(y))/500,
    x/edge,y/edge,(x*ny-y*nx)/edge,t/45].map(x=>+x.toFixed(5))
}
export function predict(m,x){
  const scores=m.bias.slice()
  for(const tree of m.trees){
    let node=tree
    while(node.at!==undefined)node=x[node.at]<node.cut?node.left:node.right
    for(let j=0;j<scores.length;j++)scores[j]+=node.gain[j]
  }
  return scores.indexOf(Math.max(...scores))
}
// Context for a single decision at the first threatened reinforcement.
// Pressure on both wings is measured in the body-to-rival frame.
export function pressure(s,f,edge){
  const {x,y,u,v,a,b,nx,ny,d,t,team,rounds,vx,vy}=s
  const lanes=[0,0,0],wings=[0,0]
  let close=480,urgent=0,support=820
  for(const q of rounds){
    const dx=q.x-x,dy=q.y-y,A=dx*nx+dy*ny,L=dy*nx-dx*ny
    if(A<0||A>510)continue
    const closing=(u-q.u)*nx+(v-q.v)*ny
    const target=L+Math.min(12,A/Math.max(8,closing))*((q.v-v)*nx-(q.u-u)*ny)
    const load=(q.r===13?1.35:1)*(closing>0?1:.4)/(1+A/270)
    lanes[target< -45?0:target>45?2:1]+=load
    if(Math.abs(target)<60)close=Math.min(close,A)
    if(A<170&&Math.abs(target)<70)urgent+=load
  }
  for(const q of team){
    const side=(q.y-y)*nx-(q.x-x)*ny
    wings[side<=0?0:1]+=1
    support=Math.min(support,Math.hypot(a-q.x,b-q.y))
  }
  return [...geometry(s,edge),f.healthFraction,(u*nx+v*ny)/8,(v*nx-u*ny)/8,(vx*nx+vy*ny)/8,(vy*nx-vx*ny)/8,
    close/480,urgent,support/520,...lanes,lanes[0]-lanes[2],...wings,wings[0]-wings[1],team.length]
    .map(x=>+x.toFixed(5))
}
