// The base movement law and its trained Gyre network remain frozen.
// This second residual sees only public camera tracks and the pressures
// already computed by the pilot. Its four recurrent cells have independent
// time constants. No match metadata or simulator state is available here.
import {gauge} from '../knot/gauge.js'

export const families=['fixed','blind','instant','memory']
const features=10,units=4,outputs=4,row=features+2+outputs
const size=id=>id==='fixed'?outputs:outputs+units*row
const clip=x=>Math.max(-1,Math.min(1,x))

export function initial(id){
  if(!families.includes(id))throw Error('Unknown Veer family')
  const theta=new Array(size(id)).fill(0)
  if(id!=='fixed')for(let i=0;i<units;i++){
    const j=outputs+row*i
    // Initially encode range, closing velocity, pressure and distance
    // to the nearest wall. Output projections start at zero.
    theta[j+[1,2,4,6][i]]=1
    theta[j+features]=.25
    theta[j+features+1]=[-1,0,1,2][i]
  }
  return {id,theta}
}
export function valid(g){
  return !!g&&families.includes(g.id)&&Array.isArray(g.theta)&&g.theta.length===size(g.id)&&
    g.theta.every(x=>Number.isFinite(x)&&Math.abs(x)<=6)
}
export function policy(g){
  if(!valid(g))throw Error('Invalid Veer residual')
  const {id,theta:w}=g
  const state=new Float64Array(units)
  const recurrent=id==='memory'||id==='blind'
  const observe=id==='memory'||id==='instant'?gauge():null
  let prior,last,hp=1,heat=0,slow=0
  function see(f){
    if(!f?.alive||last>=f.tick)return
    const gap=last===undefined?1:f.tick-last
    last=f.tick
    heat=Math.min(1,heat*.96**gap+Math.max(0,hp-f.healthFraction)*4)
    hp=f.healthFraction
    if(observe){
      const q=observe(f)
      if(q?.confirmed&&q.accepted>=3)slow=(7-Math.round(q.level))/7
    }
  }
  function adjust(p,s,home,away,edge){
    if(prior!==undefined&&s.t<=prior)throw Error('Veer requires increasing movement ticks')
    const dt=prior===undefined?1:Math.min(200,s.t-prior)
    prior=s.t
    const y=w.slice(0,outputs)
    if(id!=='fixed'){
      const {x,y:py,d,nx,ny,ux,uy,vx,vy}=s
      const a=[1,clip((d-395)/170),clip(((vx-ux)*nx+(vy-uy)*ny)/8),
        clip((vy*nx-vx*ny)/6),clip(away-home),clip(home),
        clip((edge-Math.max(Math.abs(x),Math.abs(py)))/210-.8),2*hp-1,heat,slow]
      for(let i=0;i<units;i++){
        let j=outputs+i*row,v=0
        for(const x of a)v+=w[j++]*x
        const carry=w[j++],period=w[j++]
        const retention=recurrent?Math.exp(-dt/(2+17*Math.exp(clip(period/2)*2))):0
        const h=Math.tanh(v+(recurrent?Math.tanh(carry)*state[i]:0))
        const m=state[i]=h+retention*(state[i]-h)
        for(let k=0;k<outputs;k++)y[k]+=m*w[j++]
      }
    }
    return {...p,gap:p.gap+136*Math.tanh(y[0]),danger:p.danger*Math.exp(1.25*Math.tanh(y[1])),
      lateral:(p.lateral??0)+2.1*Math.tanh(y[2]),hold:p.hold+1.6*Math.tanh(y[3])}
  }
  return {see,adjust,sample:()=>({hp,heat,slow,prior,state:[...state]})}
}
export function attach(pilot,g){
  if(!valid(g)||pilot.build?.tank!==42)throw Error('Invalid Veer pilot')
  const arc=pilot.prismarc,key=arc?.rules.regular,old=arc?.experts[key]
  if(!old?.breakwater?.gyre||old.breakwater.veer)throw Error('Expected a frozen Gyre expert')
  const w={...old,breakwater:{...old.breakwater,veer:g}}
  return {...pilot,prismarc:{...arc,experts:{...arc.experts,[key]:w}}}
}
