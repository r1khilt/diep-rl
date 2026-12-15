// Bilinear policy in the radial / tangential frame. Predict if the
// advancing front will wrap to one side, or split around us. Give each
// side its own mass. A positive split term speeds passage through a gap.
const clip=v=>Math.min(1,Math.max(-1,v))
export function pursue(s,base,edge,w){
  const {x,y,nx,ny,d,vx,vy,u,v,units}=s
  let left=0,right=0
  for(const q of units){
    const X=q.x-x+9*(q.u-u),Y=q.y-y+9*(q.v-v)
    const weight=1/(1+(X*X+Y*Y)/40000)
    const cross=clip((nx*Y-ny*X)/76)
    left+=weight*(1+cross)/2
    right+=weight*(1-cross)/2
  }
  const spread=Math.min(left,right,1)
  const mass=Math.min(1,(left+right)/1.3)
  const far=clip((d-280)/230)
  const retreat=clip((vx*nx+vy*ny)/6)
  const side=clip((nx*vy-ny*vx)/6)
  const drift=clip((nx*v-ny*u)/6)
  const wall=nx*(y/edge)**5-ny*(x/edge)**5
  const axial=clip((d-50)/100)+w[0]*mass+w[1]*spread+w[2]*retreat+w[3]*far
  const tangent=(w[4]+w[5]*far+w[6]*mass)*side+w[7]*drift-w[8]*wall+
    clip(right-left)*(w[9]+w[10]*far+w[11]*retreat)
  const trust=w[12]+w[13]*mass
  const X=nx*axial-ny*tangent+trust*base.dx,Y=ny*axial+nx*tangent+trust*base.dy
  return {...base,dx:Math.abs(X)>.414*Math.abs(Y)?Math.sign(X):0,
    dy:Math.abs(Y)>.414*Math.abs(X)?Math.sign(Y):0}
}
