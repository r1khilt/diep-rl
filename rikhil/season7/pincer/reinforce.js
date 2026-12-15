// A Factory can use the same cursor to seed a new unit off the firing
// line. Reserve one command for that purpose near its estimated release.
export function reinforce(s,p,move){
  const {t,x,y,nx,ny,team,rounds}=s
  if(team.length>=6||t<14||t>(p.end??148)||s.age>5||(t+(p.delay??2))%24)return move
  const slots=[0,0,0]
  for(const q of rounds){
    const A=q.x-x,B=q.y-y
    const ahead=A*nx+B*ny,side=B*nx-A*ny
    if(ahead<0||ahead>355)continue
    const incoming=(q.u*nx+q.v*ny)<0?1:.35
    const dt=Math.min(10,ahead/20)
    const lateral=side+dt*(q.v*nx-q.u*ny)
    for(let i=0;i<3;i++)
      slots[i]+=incoming*(q.r===13?1.4:1)/(1+((lateral-72*(i-1))/43)**2)
  }
  for(const q of team){
    const side=(q.y-y)*nx-(q.x-x)*ny
    slots[side>0?2:0]+=(p.disperse??.5)/(1+Math.abs(side)/200)
  }
  const sign=slots[0]<slots[2]?-1:1
  const steer=p.rule==='shield'?0:p.rule==='follow'?-sign:p.rule==='alternate'?(t%48>24?-1:1):sign
  if(p.gate&&slots[1]<p.gate)return move
  const angle=Math.atan2(ny,nx)+(p.arc??.96)*steer
  return {...move,aimX:.46*Math.cos(angle),aimY:.46*960/540*Math.sin(angle)}
}
