// Compare eight initial moves and five possible bends against projected
// projectile paths and a player taking a shortcut across the turn.
const dirs=Array.from({length:8},(_,i)=>{
  const dx=Math.round(Math.cos(i*Math.PI/4))||0,dy=Math.round(Math.sin(i*Math.PI/4))||0
  const n=Math.hypot(dx,dy)
  return {dx,dy,x:dx/n,y:dy/n}
})
const coast=Array.from({length:81},(_,i)=>9*(1-.9**i))
const clamp=(v,k=1)=>Math.min(k,Math.max(-k,v))
export const routeDefaults={
  range:705,avoid:3.5,margin:19,clear:.7,side:1.05,under:1.4,pace:6,match:.12,bind:.6,curve:14,keep:.2
}
function objects(f,old,dt){
  const row=[]
  for(const o of f.entities){
    if(o.self||o.color!==15||o.sides!==1||o.radius>=28)continue
    const x=(f.gridX+o.x)/.9,y=(f.gridY+o.y)/.9
    let best=(44*dt)**2,match
    for(const q of old){
      if(q.used||o.radius!==q.r)continue
      const cost=(q.x+q.u*dt-x)**2+(q.y+q.v*dt-y)**2
      if(cost<best){best=cost;match=q}
    }
    if(match)match.used=true
    row.push({x,y,r:o.radius,u:match?(x-match.x)/dt:0,v:match?(y-match.y)/dt:0})
  }
  return row
}
export function route(edge,speed){
  let old=[],prev,side,memory=0
  return (f,params,s,ordinary)=>{
    const {x,y,ux,uy,a,b,vx,vy,t}=s
    const p={...routeDefaults,...params}
    const dt=prev===undefined?1:t-prev
    old=objects(f,dt>3?[]:old,dt)
    prev=t
    const paths=[]
    for(const q of old){
      const rx=q.x-x,ry=q.y-y,m=Math.hypot(q.u,q.v)
      if(m<4||rx*q.u+ry*q.v>0||rx*rx+ry*ry>690**2)continue
      const path=[],rate=Math.min(1,18/m)
      for(let h=3;h<=30;h+=3){
        const step=coast[h]+(h-coast[h])*rate
        const ax=rx+q.u*step-ux*coast[h],ay=ry+q.v*step-uy*coast[h]
        const k=h-2,travel=speed*(k-coast[k])
        if(ax*ax+ay*ay>(travel+135)**2)continue
        const l=Math.max(0,k-p.curve),end=speed*(l-coast[l])
        path.push([ax,ay,travel-end,end,1-h/42])
      }
      if(path.length)paths.push({path,safe:(34+q.r/.9+p.margin)**2})
    }
    const d=Math.max(1,Math.hypot(a-x,b-y)),nx=(a-x)/d,ny=(b-y)/d
    side??=Math.sign(nx*uy-ny*ux)||Math.sign(ny*x-nx*y)||1
    let best=-Infinity,pick
    for(let i=0;i<8;i++){
      const u=dirs[i]
      for(let j=-2;j<=2;j++){
        const v=dirs[(8+i+j)%8]
        const angle=nx*u.y-ny*u.x
        let score=p.side*side*angle+p.match*(u.x*ordinary.dx+u.y*ordinary.dy)-.12*Math.abs(j)
        for(const {path,safe} of paths){
          let cost=0
          for(const [rx,ry,h,k,w] of path){
            const e=((rx-u.x*h-v.x*k)**2+(ry-u.y*h-v.y*k)**2)/safe
            if(e<1.9)cost=Math.max(cost,w*(1.9-e)/(.45+e))
          }
          score-=p.avoid*cost
        }
        for(const h of [22,44,68]){
          const end=Math.max(0,h-p.curve)
          const h2=speed*(end-coast[end]),h1=speed*(h-coast[h])-h2
          const ax=x+ux*coast[h]+h1*u.x+h2*v.x,ay=y+uy*coast[h]+h1*u.y+h2*v.y
          const ox=clamp(ax,edge),oy=clamp(ay,edge)
          const mx=a+vx*coast[h],my=b+vy*coast[h]
          const dir=Math.atan2(y+(oy-y)*p.bind-my,x+(ox-x)*p.bind-mx)
          const forward=p.pace*(h-coast[h])
          const tx=mx+forward*Math.cos(dir),ty=my+forward*Math.sin(dir)
          const r=Math.hypot(ox-tx,oy-ty)
          const border=Math.max(Math.abs(ax),Math.abs(ay))-edge
          score-=p.clear*Math.max(0,border+80)/100
          score+=p.under*Math.min(0,(r-p.range)/170)
          score+=p.keep*Math.min(1,Math.abs(oy-ty)/570)
        }
        if(score>best){best=score;pick=u}
      }
    }
    memory=.9*memory+.1*(nx*pick.y-ny*pick.x)
    if(memory*side<-.4)side=-side
    return {dx:pick.dx,dy:pick.dy}
  }
}
