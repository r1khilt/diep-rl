// Let the opponent's visible commitment and our escape options control
// spacing. A short memory stops a single clear frame from ending a retreat.
const clip=(v,r=1)=>Math.max(-r,Math.min(r,v))
export function mirror(settings){
  const q={distance:370,press:55,fall:75,slide:1,protect:2.6,hold:.65,...settings}
  let until=-Infinity,hp=1
  return (frame,s,near,far,base)=>{
    const {t,nx,ny,vx,vy,ux,uy}=s
    if(frame.healthFraction<hp)until=t+30
    hp=frame.healthFraction
    const committed=clip((nx*(ux-vx)+ny*(uy-vy))/7)
    const crowded=near.scores.filter(cost=>cost>1).length/9
    const danger=clip(.5*near.pressure+.4*crowded+.5*Math.max(0,committed)+(t<until?.55:0))
    const window=clip(far.pressure-.8*near.pressure,1)
    const opening=Math.max(0,window)*(1-danger)
    const gap=q.distance+q.fall*danger-q.press*opening
    const protect=q.protect*(1+(q.care??0)*danger)
    const slide=q.slide*(1+(q.breakaway??0)*crowded)
    return {...base,gap,protect,slide,hold:q.hold,intercept:q.intercept??0,
      danger:q.danger??base.danger,turn:q.turn??base.turn,drive:q.drive??base.drive}
  }
}
