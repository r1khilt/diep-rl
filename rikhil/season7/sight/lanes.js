// Project a committed movement followed by a bend. Penalize intrusions
// into the body corridor nearly at full weight, near misses more softly.
// Replan from the next camera frame so a parried round can disappear.
const coast=Array.from({length:50},(_,i)=>9*(1-.9**i))
const directions=Array.from({length:8},(_,i)=>{
  const dx=Math.round(Math.cos(i*Math.PI/4)),dy=Math.round(Math.sin(i*Math.PI/4))
  const n=Math.hypot(dx,dy)
  return {dx,dy,x:dx/n,y:dy/n}
})
const clamp=(x,d=1)=>Math.min(d,Math.max(-d,x))
export const option={
  weight:2.5,safety:9,prefer:.6,drive:1,side:.5,turn:45,delay:9,margin:50,keep:345,curve:1,edge:.25
}
export function plan(p,s,t,edge,speed,base){
  const {x,y,ux,uy,a,b,vx,vy,tracks}=s
  const d=Math.max(1,Math.hypot(a,b)),nx=a/d,ny=b/d
  const threats=[]
  for(const q of tracks){
    if(q.ally)continue
    const rx=q.x-x,ry=q.y-y,v=Math.sqrt(q.u*q.u+q.v*q.v)
    if(v<5||rx*q.u+ry*q.v>=0)continue
    const fall=Math.min(1,18/v)
    const path=[]
    for(let h=3;h<=27;h+=3){
      const k=coast[h],step=k+(h-k)*fall
      const sx=rx+q.u*step-ux*k,sy=ry+q.v*step-uy*k
      const first=Math.max(h-2,0),last=Math.max(first-p.delay,0)
      const travel=speed*(first-coast[first])
      if(sx*sx+sy*sy>(travel+125)**2)continue
      const end=speed*(last-coast[last])
      path.push([sx,sy,travel-end,end,(1-h/36)])
    }
    if(path.length)threats.push({path,danger:q.r===14?1.4:1})
  }
  const spin=Math.floor(t/p.turn)%2?1:-1
  const pull=clamp((d-p.keep)/145)
  const forward=p.drive*pull,side=p.side*spin
  const mx=nx*forward-ny*side+p.prefer*base.dx+.06*vx-p.edge*(x/edge)**3
  const my=ny*forward+nx*side+p.prefer*base.dy+.06*vy-p.edge*(y/edge)**3
  let best=-Infinity,chosen
  for(let j=0;j<8;j++){
    const u=directions[j]
    for(let b=-p.curve;b<=p.curve;b++){
      const v=directions[(j+b+8)%8]
      let score=mx*(u.x+v.x*.48)+my*(u.y+v.y*.48)-.14*Math.abs(b)
      const endX=x+ux*8.3+u.x*40+v.x*45,endY=y+uy*8.3+u.y*40+v.y*45
      score-=p.edge*Math.max(0,Math.abs(endX)-edge+25,Math.abs(endY)-edge+25)/30
      for(const q of threats){
        let near=0
        for(const [rx,ry,first,last,w] of q.path){
          const rr=((rx-u.x*first-v.x*last)**2+(ry-u.y*first-v.y*last)**2)
          const hit=clamp((p.margin**2-rr)/(p.margin*24)+.5,.5)+.5
          const proximity=Math.max(0,1-rr/(p.margin+27)**2)
          near=Math.max(near,w*(hit*p.safety+proximity*p.weight))
        }
        score-=near*q.danger
        if(score<best)break
      }
      if(score>best){best=score;chosen=u}
    }
  }
  return chosen
}
