// Additional inputs for the second PPO experiment. Both swarms are
// reconstructed from the same rounded screen as the base controller.
export function context(o){
  const {nx,ny,x,y,ux,uy,vx,vy,edge,d,t,allies,scale,bullets,period}=o
  let a=0,b=0,friend=0,threat=0,dist=1500,mine=1500
  let closeX=0,closeY=0,fx=0,fy=0,sx=0,sy=0,big=0,pressure=0
  for(const q of allies){
    if(q.sides!==3||q.radius*scale>16)continue
    const u=q.x*scale,v=q.y*scale
    const rx=nx*u+ny*v,ry=nx*v-ny*u,r=Math.hypot(rx-d,ry)
    friend++;a+=rx;b+=ry
    if(r<mine){mine=r;fx=rx-d;fy=ry}
  }
  for(const q of bullets){
    const u=q[0]-x,v=q[1]-y,h=Math.hypot(u,v)
    const rx=nx*u+ny*v,ry=nx*v-ny*u
    if(h<dist){dist=h;closeX=rx;closeY=ry}
    if(q[3]===3){threat++;sx+=rx;sy+=ry}
    if(q[2]>20)big=Math.max(big,1-h/1000)
    if(h<d&&rx>0&&Math.abs(ry)<95)pressure++
  }
  const ex=x+nx*d,ey=y+ny*d
  const phase=2*Math.PI*(t%period)/period
  const side=(nx*y-ny*x)/edge
  return [
    Math.cos(phase),Math.sin(phase),friend/4,threat/4,
    a/(friend||1)/600,b/(friend||1)/300,sx/(threat||1)/600,sy/(threat||1)/300,
    mine/350,fx/350,fy/220,dist/350,closeX/300,closeY/200,
    big,pressure/5,Math.sin(2*Math.atan2(ny,nx)),Math.cos(2*Math.atan2(ny,nx)),
    (vx*ux+vy*uy)/80,(vx*uy-vy*ux)/80,
    (edge-Math.max(Math.abs(x),Math.abs(y)))/250,
    (edge-Math.max(Math.abs(ex),Math.abs(ey)))/250,
    (Math.abs(ny)*(edge-Math.abs(x))+Math.abs(nx)*(edge-Math.abs(y)))/edge,
    (Math.abs(x)-Math.abs(y))*nx*ny/edge,side*Math.sign(nx*ny||1),d/edge
  ]
}
