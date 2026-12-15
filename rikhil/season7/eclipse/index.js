// Short tactical options for the large circular objects in the delivered
// camera. A new option must earn an improvement over the frozen pilot.
import {z,accel} from '../builds.js'
import {padding} from '../aster/trajectory.js'
import {dirs} from '../breakwater/plan.js'
import {transit} from '../cassini/flight.js'
import {clock} from '../kittiwake/clock.js'
import {optimize} from '../kittiwake/index.js'
import {sensor} from '../sextant/sense.js'
import {scene,predictor,decode,decide} from '../gust/index.js'
import {compile} from '../memory/network.js'

export const stride=92
export const actions=['Pilot','Dodge','Follow','Flank','Close','Glide','Retreat','Inside','Apex','Short','Long']
// radius, radial drive, tangential drive, danger, pilot weight, retiming
const menu=[null,
  [370,0,0,16,3,0],[310,3.2,1.2,18,1.8,0],[360,2.7,4,16,.6,.8],
  [180,4.3,.8,10,.6,.63],[480,3,.3,20,.6,.87],[650,5,.1,21,.9,0],
  [132,5,2.5,8,.4,.8],[435,3.4,2.6,18,1.2,1.1],
  [0,0,0,0,0,.5],[0,0,0,0,0,1.16]]
const clip=(x,n=1)=>Math.min(n,Math.max(-n,x))
const coast=Array.from({length:53},(_,i)=>9*(1-.9**i))
const reach=coast.map((c,h)=>10*accel(0)*(h-c))

// Project from the time the next controllable input can first affect
// movement. The three drift hypotheses account for uncertain object speed.
export function exposure(s,motion){
  const risk=new Float64Array(9),one=new Float64Array(9)
  const {delay,adjusted:p}=motion
  for(const o of s.shots){
    const large=o.sides===1&&(o.r===24||o.r===33)
    if(!o.steps||!large&&o.r!==9&&o.sides!==3)continue
    const dx=o.x-s.x,dy=o.y-s.y
    if(dx*o.u+dy*o.v>20)continue
    const speed=Math.max(1,Math.hypot(o.u,o.v))
    const scale=34+o.r+(large?14:6)
    const peak=large?1:o.sides===3?.18:.04
    one.fill(0)
    for(const ratio of large?[1,Math.min(1,13/speed),Math.min(1,8/speed)]:[1]){
      for(let t=1;t<=(large?34:16);t+=2){
        const h=delay+t
        const k=coast[h]+(h-coast[h])*ratio
        const x=o.x+o.u*k-p.x-p.u*coast[t],y=o.y+o.v*k-p.y-p.v*coast[t]
        if(x*x+y*y>(reach[t]+2.2*scale)**2)continue
        for(let i=0;i<9;i++){
          const r=dirs[i]
          const g=((x-reach[t]*r.x)**2+(y-reach[t]*r.y)**2)/(scale*scale)
          one[i]=Math.max(one[i],peak*(1-t/53)/(1+g*g*g))
        }
      }
    }
    for(let j=0;j<9;j++)risk[j]+=one[j]
  }
  return risk
}
function apply(s,l,a,motion,risk,code,sign){
  if(!code)return a
  const [gap,drive,around,penalty,trust,lead]=menu[code]
  let result=a
  if(penalty){
    const {d,nx,ny,edge}=s,p=motion.adjusted
    const front=clip((d-gap)/128)*drive
    const u=front*nx-around*sign*ny+trust*a.dx,v=front*ny+around*sign*nx+trust*a.dy
    let best=-Infinity,chosen
    for(const [i,q] of dirs.entries()){
      const wx=p.x+coast[32]*p.u+reach[32]*q.x,wy=p.y+coast[32]*p.v+reach[32]*q.y
      const wall=Math.max(0,Math.max(Math.abs(wx),Math.abs(wy))-edge+66)/85
      const score=u*q.x+v*q.y-penalty*risk[i]-4*wall-(i===4?.06:0)
      if(score>best){best=score;chosen=q}
    }
    if(a.dx!==chosen.dx||a.dy!==chosen.dy)result={...a,dx:chosen.dx,dy:chosen.dy}
  }
  if(!lead||l.c.points<3||s.age>16)return result
  const weights=l.mass.slice(2)
  if(!l.irregular&&l.c.offset>=2&&l.c.offset<=16){
    weights.fill(0)
    weights[l.c.offset-2]=1
    if(l.half&&l.c.offset<16)weights[l.c.offset-1]=1
  }
  const aim={spin:0,stay:.12,min:.04,noise:1.85,center:1.4,lead}
  const target={x:s.x+s.rx,y:s.y+s.ry,t:s.t,u:s.vx,v:s.vy}
  return optimize(aim,l,target,result,s.edge,weights,{shift:true},2)
}
export function pack(s,l,a,health,heat,prior,risk,radius){
  const x=scene(s,l,a,health,heat,prior,l.peak)
  const extra=[s.t/1050,+(radius===33),+(s.family==='spin'),Math.min(...risk),
    Math.max(...risk)-Math.min(...risk),risk[4]]
  for(const [i,k] of [4,24,25,26,27,28].entries())x[k]=Math.round(60*clip(extra[i],2))
  return x
}

// Separate predictors estimate win and loss probabilities for all eleven
// actions at a shared decision. A draw is the reference logit (zero).
export function expected(win,loss,penalty=1){
  if(![win,loss,penalty].every(Number.isFinite)||penalty<0)throw Error('Invalid Eclipse logits')
  const mx=Math.max(0,win,loss),w=Math.exp(win-mx),l=Math.exp(loss-mx)
  return (w-penalty*l)/(w+l+Math.exp(-mx))
}
// Check portable tensors at the policy boundary. Some fields (e.g.
// mix.bias) are deliberately absent in the PyTorch export.
export function checkNetwork(net){
  if(!net||net.stride!==stride||net.hidden!==32||
    ![net.attention,net.recurrent,net.depth].every(v=>typeof v==='boolean')||
    net.depth&&(!net.attention||!net.recurrent))throw Error('Invalid Eclipse encoder')
  const keys={'stem.weight':1280,'stem.bias':32,'ff.weight':1024,'ff.bias':32,
    'policy.weight':352,'policy.bias':11,'critic.weight':32,'critic.bias':1}
  if(net.attention)Object.assign(keys,{'kv.weight':1024,'kv.bias':64,'query.weight':1024,'query.bias':32,'mix.weight':1024})
  if(net.recurrent)Object.assign(keys,{'gru.weight_ih_l0':3072,'gru.weight_hh_l0':3072,'gru.bias_ih_l0':96,'gru.bias_hh_l0':96})
  if(net.depth)keys.depth_query=32
  const w=net.weights
  if(!w||Object.keys(w).length!==Object.keys(keys).length||
    Object.entries(keys).some(([k,n])=>!Array.isArray(w[k])||w[k].length!==n||!w[k].every(Number.isFinite)))
    throw Error('Invalid Eclipse weights')
  return net
}
export function distribution({pairs,margin=.04,penalty=1,pessimism=0}){
  if(!Array.isArray(pairs)||!pairs.length||pairs.length>6||
    ![margin,penalty,pessimism].every(v=>Number.isFinite(v)&&v>=0&&v<=4))throw Error('Invalid Eclipse ensemble')
  const models=pairs.map(row=>{
    if(!Array.isArray(row)||row.length!==2)throw Error('Invalid Eclipse pair')
    return row.map(w=>compile(checkNetwork(w)))
  })
  return data=>{
    const x=decode(data),sum=new Float64Array(actions.length),sq=sum.slice()
    for(const [win,loss] of models){
      const w=win(x).logits,l=loss(x).logits
      const base=expected(w[0],l[0],penalty)
      for(let j=1;j<sum.length;j++){
        const d=expected(w[j],l[j],penalty)-base
        sum[j]+=d/models.length
        sq[j]+=d*d/models.length
      }
    }
    return decide(sum.map((m,j)=>m-pessimism*Math.sqrt(Math.max(0,sq[j]-m*m))),margin)
  }
}
export function createEclipse(cfg,side,base,stats,policy){
  if(cfg?.stride!==stride||stats?.join()!=='0,7,7,7,2,6,4,0'||typeof base!=='function'||
     ['constant','nets','pairs'].filter(k=>cfg[k]!==undefined).length!==1||
     cfg.constant!==undefined&&(!Number.isSafeInteger(cfg.constant)||!actions[cfg.constant])||
     Object.keys(cfg).some(k=>!['stride','rule',...(
       cfg.constant!==undefined?['constant']:cfg.nets!==undefined?['nets','margin']:['pairs','margin','penalty','pessimism']
     )].includes(k))||
     !['always','first','once'].includes(cfg.rule??'always'))throw Error('Invalid Eclipse policy')
  if(cfg.nets!==undefined){
    if(!Array.isArray(cfg.nets)||!cfg.nets.length||cfg.nets.length>6)throw Error('Invalid Eclipse ensemble')
    cfg.nets.forEach(checkNetwork)
  }
  const choose=policy??(cfg.constant!==undefined?()=>cfg.constant:cfg.pairs?distribution(cfg):predictor(cfg))
  const size=side*z/2+padding,timer=clock(),see=sensor(size),path=transit(side)
  let last,out,kind=0,hp=1,heat=0,visits=0,changes=0,code=0,sign=1,next=32,used=false,first=null
  const act=f=>{
    if(!f?.alive)return base(f)
    if(f.tick===last)return out
    last=f.tick
    const a=base(f),l=timer.observe(f),s=see(f,l)
    const delay=Math.max(1,Math.min(16,Math.round((l.irregular?l.mean:l.c.offset)-1)))
    const motion=path.observe(l,delay)
    const finish=q=>{
      if(q!==a)changes++
      return out=timer.remember(l,path.remember(l,q))
    }
    heat=heat*.96**l.dt+Math.max(0,hp-f.healthFraction)
    hp=f.healthFraction
    if(!s||!a.fire||s.age>42)return finish(a)
    if(!kind)for(const q of s.shots)
      if(q.sides===1&&(q.r===33||q.r===24)&&q.steps>=2&&Math.hypot(q.u,q.v)>5){kind=q.r;break}
    if(!kind)return finish(a)
    const due=l.t>=next&&s.age<=12
    if(!due&&(!code||l.t>=next))return finish(a)
    const risk=exposure(s,motion)
    if(due){
      const x=pack(s,l,a,hp,heat,visits?code:-1,risk,kind)
      const selected=choose(x,l.t,visits)
      if(!Number.isSafeInteger(selected)||!actions[selected])throw Error('Unknown Eclipse action')
      code=cfg.rule==='once'&&used||cfg.rule==='first'&&visits?0:selected
      used||=code!==0
      sign=Math.sign(s.nx*a.dy-s.ny*a.dx+.15*(s.nx*s.vy-s.ny*s.vx))||1
      first??=l.t
      visits++
      next=l.t+stride
    }
    return finish(apply(s,l,a,motion,risk,code,sign))
  }
  act.sample=()=>({visits,changes,first,kind})
  return act
}
export const equip=(pilot,options)=>({build:pilot.build,pilot,eclipse:{stride,...options}})
export function create({build,pilot,eclipse},side,factory){
  if(build?.tank!==42||pilot?.build?.tank!==42||pilot.eclipse||
    build.stats?.join()!==pilot.build.stats?.join())throw Error('Invalid Eclipse pilot')
  return createEclipse(eclipse,side,factory(pilot,side),build.stats)
}
