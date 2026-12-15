// Forecast displacement on each axis conditioned on prior pilot commands,
// visible escort positions and recent motion. No future actions are inputs.
export function state(s,a,edge){
 const {x,y,a:X,b:Y,u,v,vx,vy,ax,ay,nx,ny,d,units}=s
 let ex=0,ey=0,eu=0,ev=0
 for(const q of units){ex+=q.x-X;ey+=q.y-Y;eu+=q.u;ev+=q.v}
 const n=units.length||1
 const side=a.dy*nx-a.dx*ny,pressure=a.dx*nx+a.dy*ny
 return [[vx,ax,X/edge,nx,u,a.dx,ex/n,eu/n,-ny*side,pressure,d,vy],
 [vy,ay,Y/edge,ny,v,a.dy,ey/n,ev/n,nx*side,pressure,d,vx]]
}
export function inputs([v,a,x,r,u,move,e,g,l,p,d,b],h){
 const t=h/30
 return [v,a,v*t,a*t,x,x**3,x**7,r,v*Math.abs(v)/6,v*Math.abs(b)/6,
  v*x*x,r*d/600,u,move,e/400,g,l,p*r,u*t,move*t,e*t/400,g*t,l*t,p*r*t]
}
