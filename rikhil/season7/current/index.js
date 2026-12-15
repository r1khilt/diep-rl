// Continuous residuals in the moving line-of-sight basis. A single tiny
// recurrent net processes the real and reflected histories with tied weights.
import {camera} from '../parallax/index.js'

export const inputs=20,hidden=4,outputs=4
export const head=hidden*(inputs+hidden+1)
export const size=head+outputs*(hidden+1)
export const defaults={radial:.56,lateral:.62,lead:40,spread:32,memory:true,warm:80}
const clamp=(v,b=1)=>Math.max(-b,Math.min(b,v))
const odd=new Set([2,3,11,12,13,15,17,18,19])
export const reflect=x=>x.map((v,i)=>odd.has(i)?-v:v)
export function features(s,a,turn){
  const q=s.features(0,0),{nx,ny,t,d,group}=s,m=Math.hypot(a.dx,a.dy)||1
  const spin=Math.floor(t/8)%2?1:-1
  return [(d-430)/220,q[7]-q[9],q[8],q[10],q[15]-.65,q[16]-.65,
    q[28]-1,q[29]-1,q[32],q[33],q[34]-q[35],
    q[30]-q[31],q[36]-q[38]+q[39]-q[41],q[42]-q[44]+q[45]-q[47],
    (nx*a.dx+ny*a.dy)/m,(nx*a.dy-ny*a.dx)/m,group/5,spin*group/5,turn,q[14]
  ].map(v=>clamp(v,2))
}

// Parameters live on roughly unit scales for isotropic ES noise. Four time
// constants span an instant, a few frames, about one volley and a longer turn.
const rates=[1,.47,.16,.055]
export function compile(weights,memory=true){
  if(weights.length!==size||!weights.every(Number.isFinite))throw Error('Invalid Current weights')
  const w=Float64Array.from(weights)
  function branch(){
    const h=new Float64Array(hidden),old=h.slice(),out=new Float64Array(outputs)
    return (x,reset)=>{
      if(reset||!memory)h.fill(0)
      old.set(h)
      let k=0
      for(let i=0;i<hidden;i++){
        let y=w[k++]*.4
        for(let j=0;j<inputs;j++)y+=w[k++]*x[j]*.35
        for(let j=0;j<hidden;j++)y+=w[k++]*old[j]*.24
        h[i]+=(memory?rates[i]:1)*(Math.tanh(y)-h[i])
      }
      for(let i=0;i<outputs;i++){
        let y=w[k++]*.7
        for(let j=0;j<hidden;j++)y+=w[k++]*h[j]*.75
        out[i]=y
      }
      return out
    }
  }
  const left=branch(),right=branch()
  return (x,reset=false)=>{
    const a=left(x,reset),b=right(reflect(x),reset)
    // Radial speed and fan width are even. Strafe and aim offset are odd.
    return [0,1,2,3].map(i=>Math.tanh((a[i]+(i===1||i===2?-b[i]:b[i]))*.5))
  }
}

const directions=Array.from({length:9},(_,i)=>{
  const dx=i%3-1,dy=Math.floor(i/3)-1,m=Math.hypot(dx,dy)||1
  return {dx,dy,x:dx/m,y:dy/m}
})
// Preserve sub-key corrections across frames. Residual errors are measured
// in unit heading coordinates so diagonals never gain an unintended speedup.
export function quantizer(){
  let rx=0,ry=0
  return (x,y,reset=false)=>{
    if(reset)rx=ry=0
    const m=Math.max(1,Math.hypot(x,y))
    const u=x/m+.985*rx,v=y/m+.985*ry
    let best=Infinity,pick
    for(const a of directions){
      const d=(u-a.x)**2+(v-a.y)**2
      if(d<best){pick=a;best=d}
    }
    rx=clamp(u-pick.x,.55);ry=clamp(v-pick.y,.55)
    return pick
  }
}
export function residual(base,s,u,p,keys,reset){
  const {nx,ny,d,t,group}=s
  let a=base
  const forward=p.radial*u[0],side=p.lateral*u[1]
  if(forward||side){
    const m=Math.hypot(base.dx,base.dy)||1
    const {dx,dy}=keys(base.dx/m+nx*forward-ny*side,base.dy/m+ny*forward+nx*side,reset)
    if(dx!==base.dx||dy!==base.dy)a={...base,dx,dy}
  }
  const spin=Math.floor(t/8)%2?1:-1
  const offset=p.lead*u[2]+spin*group/5*p.spread*u[3]
  if(base.fire&&offset){
    const angle=clamp(offset/Math.max(180,d),.19),c=Math.cos(angle),b=Math.sin(angle)
    const x=base.aimX,y=base.aimY*540/960
    a={...a,aimX:clamp(x*c-y*b),aimY:clamp((x*b+y*c)*960/540)}
  }
  return a
}
export function createCurrent({build,current},side,base){
  if(build.tank!==42||build.stats.join()!=='0,7,7,7,7,3,2,0')throw Error('Expected Tidal build')
  const p={...defaults,...current},net=compile(p.weights,p.memory),keys=quantizer(),read=camera(side)
  const stats={frames:0,active:0,move:0,aim:0,changed:0,abs:[0,0,0,0]}
  let first,last,action,previous
  const act=f=>{
    if(!f?.alive)return base(f)
    if(f.tick===last)return action
    last=f.tick
    const t=f.tick-(first??=f.tick),a=base(f),s=read(f,t)?.s
    if(p.collect)stats.frames++
    if(!s||t<p.warm)return action=a
    const reset=!previous||t-previous.t>1
    const turn=reset?0:s.nx*(s.vy-previous.vy)-s.ny*(s.vx-previous.vx)
    previous={t,vx:s.vx,vy:s.vy}
    const u=net(features(s,a,turn),reset)
    action=residual(a,s,u,p,keys,reset)
    if(p.collect){
      stats.active++
      for(let i=0;i<outputs;i++)stats.abs[i]+=Math.abs(u[i])
      const move=action.dx!==a.dx||action.dy!==a.dy,aim=action.aimX!==a.aimX||action.aimY!==a.aimY
      stats.move+= +move;stats.aim+= +aim;stats.changed+= +(move||aim)
    }
    return action
  }
  if(p.collect)act.sample=()=>stats
  return act
}
