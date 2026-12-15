// A normal-zoom opponent can see a level-45 body up to ~574 units
// vertically, Streamliner to ~670. Keep one axis inside that interval
// while allowing the other axis to vary. Axis selection has hysteresis.
const clip=(x,r=1)=>Math.min(r,Math.max(-r,x))
export function band(options,edge){
  const p={gap:620,predict:8,pad:65,gain:2,mix:.46,cross:.9,strafe:.7,period:32,axis:0,wall:1.4,enter:190,...options}
  let horizontal=false,sign=0
  return (command,s)=>{
    const {t,x,y,ux,uy,last}=s
    if(!last||t-last.t>15)return command
    const {a,b,vx,vy}=last
    const rx=a-x,ry=b-y
    if(Math.hypot(rx,ry)<p.enter)return command
    if(p.axis===2)horizontal=true
    if(p.axis===1){
      if(Math.abs(rx)>860&&Math.abs(ry)<355)horizontal=true
      if(Math.abs(rx)<540||Math.abs(ry)>505)horizontal=false
    }
    const [r,c,v,w,u,j]=horizontal?[rx,ry,vx,vy,ux,uy]:[ry,rx,vy,vx,uy,ux]
    if(!sign||Math.abs(r)>160)sign=Math.sign(r)||1
    const age=t-last.t
    const spacing=(horizontal?1080:p.gap)-(age?60:0)
    const future=r+v*age+(v-u)*p.predict
    const primary=p.gain*clip((future-sign*spacing)/p.pad)
    const cross=p.cross*clip((c+(w-j)*p.predict)/220)+p.strafe*(Math.floor(t/p.period)%2?1:-1)
    const border=a=>p.wall*Math.sign(a)*Math.max(0,(Math.abs(a)+95-edge)/95)
    const mx=(horizontal?primary:cross)+p.mix*command.dx-border(x)
    const my=(horizontal?cross:primary)+p.mix*command.dy-border(y)
    const d=Math.max(.01,Math.hypot(mx,my))
    return {...command,dx:Math.round(mx/d)||0,dy:Math.round(my/d)||0}
  }
}
