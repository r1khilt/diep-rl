const cap=x=>Math.min(1,Math.max(-1,x))
export function features(s){
 const {x,y,nx,ny,vx,vy,u,v}=s
 const lateral=u*ny-v*nx
 const side=Math.sign(lateral)||1
 let cover=0,flank=0,depth=0,danger=0,skew=0
 for(const q of s.team){
  const a=q.x-x,b=q.y-y
  cover+=Math.exp(-Math.abs(a*ny-b*nx)/85)
  flank+=cap((a*ny-b*nx)/170)*side
  depth+=cap((a*nx+b*ny)/250)
 }
 for(const q of s.rounds){
  const a=q.x-x,b=q.y-y
  if(!q.known||a*q.u+b*q.v>=0)continue
  const t=-(a*q.u+b*q.v)/Math.max(1,q.u*q.u+q.v*q.v)
  const miss=(a+t*(q.u-u))*ny-(b+t*(q.v-v))*nx
  const m=Math.max(0,1-t/34)*Math.exp(-Math.abs(miss)/80)
  danger+=m;skew+=m*Math.sign(miss)*side
 }
 const slow=cap((5-s.level)/4),sparse=Number(s.rate===2),odd=Number(s.rate===3)
 const d=cap((s.d-600)/320),vert=Math.abs(ny)
 const behind=cap((u*nx+v*ny)/7),closing=cap(-(vx*nx+vy*ny)/7)
 const team=Math.max(1,s.team.length)
 return [1,slow,slow**2,Number(s.certainty<2),sparse,odd,d,vert,Math.abs(lateral)/9,behind,closing,
  cap((vx*ny-vy*nx)*side/6),cover/team,flank/team,depth/team,cap(danger/2),cap(skew),cap(s.team.length/3),
  cap(s.age/8),1-s.hp,cap(s.rounds.length/32),cap(Math.max(Math.abs(x),Math.abs(y))/900),
  slow*d,slow*vert,slow*sparse,slow*odd,d*vert,sparse*vert,odd*vert,slow*closing,slow*behind].map(x=>+x.toFixed(5))
}
export function choose(policy,x){
 let best=0,id='Restored'
 for(const [name,w] of Object.entries(policy.weights)){
  const value=w.reduce((sum,v,i)=>sum+v*x[i],0)-policy.penalty
  if(value>best){best=value;id=name}
 }
 return id
}
