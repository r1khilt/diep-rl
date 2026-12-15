import {fan} from '../../prismarc/fan.js'
export function tracker(exact=false){
 const mirror=fan()
 let prev=[],body,prior,box=false,drone=false,heavy=false,narrow=0,blocked=false,first
 return f=>{
  if(blocked||mirror(f)){blocked=true;return}
  const t=f.tick-(first??=f.tick),x=f.gridX,y=f.gridY,dt=t-prior?.t
  const ux=dt?(x-prior.x)/dt:0,uy=dt?(y-prior.y)/dt:0
  prior={t,x,y}
  let target
  const shots=[]
  for(const o of f.entities){
    if(o.self||o.color!==15)continue
    const {sides,radius:r}=o
    if(sides===4&&r===31){box=true;target=o;continue}
    if(sides===1&&r===34){target=o;continue}
    if(sides===3&&(exact?r===14:r>=16))drone=true
    if(sides===1&&[24,33].includes(r))heavy=true
    if(sides===1&&[7,8,9].includes(r))narrow++
    const q={x:x+o.x,y:y+o.y,r,sides,u:0,v:0,steps:0}
    let best=Infinity,p
    if(dt<=6)for(const a of prev){
      if(a.used||a.r!==r||a.sides!==sides)continue
      const du=(q.x-a.x)/dt,dv=(q.y-a.y)/dt
      const err=(du-a.u)**2+(dv-a.v)**2
      if(err<best){best=err;p=a}
    }
    if(p&&best<(p.steps?12:46)**2){
      p.used=true;q.steps=p.steps+1;q.u=(q.x-p.x)/dt;q.v=(q.y-p.y)/dt
    }
    shots.push(q)
  }
  prev=shots
  if(target){
   const X=target.x+x,Y=target.y+y,h=t-body?.t,w=h<=5?.55**h:0
   const u=w?w*body.u+(1-w)*(X-body.x)/h:0,v=w?w*body.v+(1-w)*(Y-body.y)/h:0
   body={t,x:X,y:Y,u,v}
  }
  const family=box?'factory':drone?'swarm':heavy?'large':narrow>=4?'gun':null
  if(!family||!body||t-body.t>25||!dt)return
  const coast=9*(1-.9**(t-body.t))
  const dx=body.x+coast*body.u-x,dy=body.y+coast*body.v-y,d=Math.max(1,Math.hypot(dx,dy))
  return {t,x,y,dt,ux,uy,family,body,nx:dx/d,ny:dy/d,d,shots}
 }
}
