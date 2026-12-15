// Learn the other player's lateral motion from past predictions whose
// horizons have elapsed. Distances and angles are always measured in
// the observer's own rounded coordinates.
const clamp=(x,v=1)=>Math.min(v,Math.max(-v,x))
const dot=(w,x)=>w.reduce((s,a,i)=>s+a*x[i],0)
export function curve(params,edge,speed){
  const p={rate:.17,blend:1,width:52,pattern:0,lead:.35,tilt:0,range:85,...params}
  const w=new Float64Array(18),pending=[]
  let tx=0,ty=0,prev
  return (base,{t,body,last,x,y,vx,vy,ux,uy,group})=>{
    const {a,b}=last
    const r=Math.max(1,Math.hypot(body.x,body.y))
    const h=Math.min(60,Math.round(2+Math.max(0,(r-65+group*4-115*(1-Math.exp(-r/275)))/speed)))
    const nx=body.x/r,ny=body.y/r
    const cross=(u,v)=>nx*v-ny*u
    while(pending.length&&pending[0].when<=t){
      const m=pending.shift()
      if(m.when<t-2)continue
      const observed=((b-m.b)*m.nx-(a-m.a)*m.ny-m.expected)/70
      const delta=p.rate*clamp(observed-dot(w,m.row),1.8)/(1+dot(m.row,m.row))
      for(let i=0;i<w.length;i++)w[i]=w[i]*.9995+delta*m.row[i]
    }
    if(!prev||t-prev.t>3)tx=ty=0
    tx+=.095*(vx-tx)
    ty+=.095*(vy-ty)
    const accel=prev&&t-prev.t===1?cross(vx-prev.vx,vy-prev.vy):0
    prev={vx,vy,t}
    const v=cross(vx,vy),z=cross(tx,ty)
    const wall=q=>Math.sign(q)*clamp(Math.max(0,Math.abs(q)+165-edge)/165)
    const s=cross(wall(a),wall(b)),dist=(r-600)/340
    const row=[1,v/5,z/4,accel,v/5-z/4,s,cross(a,b)/edge,cross(ux,uy)/5,dist,
      nx*ny,Math.sin(t*Math.PI/23),Math.cos(t*Math.PI/23),Math.sin(t*Math.PI/54),
      Math.cos(t*Math.PI/54),dist*v/5,dist*z/4,dist*s,(nx*vx+ny*vy)/5]
    const expected=(2+.35*(h-2))*v
    const sample={when:t+h,a,b,nx,ny,expected,row}
    let at=pending.length
    while(at&&pending[at-1].when>sample.when)at--
    pending.splice(at,0,sample)
    const residual=clamp(p.blend*70*dot(w,row),p.range)
    const wing=Math.floor(t/8)%2?1:-1
    const flip=p.pattern===1?(group%2?1:-1):p.pattern===2?(Math.floor(t/16)%2?1:-1):
      p.pattern===3?Math.sign(z):p.pattern===4?Math.sign(v-z):wing
    const offset=flip*group/5*p.width+p.tilt*s
    const lead=2+p.lead*(h-2)
    const angle=Math.atan2(clamp(b+vy*lead,edge)-y-uy,clamp(a+vx*lead,edge)-x-ux)+
      wing*group*Math.PI/12+clamp((residual+offset)/r,.3)
    return {...base,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)}
  }
}
