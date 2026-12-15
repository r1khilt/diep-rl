// Choose a mirror specialist once, at exactly the instant PrismArc
// recognizes a regular camera feed. No game identifier enters the model.
import {gauge} from '../knot/gauge.js'
import {z} from '../builds.js'

const norm=Math.hypot
const quant=x=>Math.round(Math.max(-4,Math.min(4,x))*1000)+0
const target=f=>f.entities.find(q=>!q.self&&q.color===15&&q.radius===34&&q.sides===1)
export const names=['speed','speedKnown','votes','support','age','distance','closing','side',
  'across','travel','opponentSpeed','ourSpeed','ourWall','theirWall','map','health',
  'seen','incoming','nearby','heading','lateral','outgoing','central','ratio']
export function features(prefix,f,side){
  const read=gauge(),edge=side*z/2
  let seen=0,first,prev,travel=0,q
  for(const a of prefix){
    read(a)
    const b=target(a)
    if(!b)continue
    seen++
    const t={x:a.gridX+b.x,y:a.gridY+b.y,t:a.tick}
    if(prev&&t.t===prev.t+1)travel+=norm(t.x-prev.x,t.y-prev.y)
    first??=t
    prev=t
  }
  const b=target(f)
  if(!b)throw Error('Foil needs a visible opposing body')
  q=read(f)
  const known=q?.accepted>=2,px=f.gridX,py=f.gridY,tx=px+b.x,ty=py+b.y
  const wall=(x,y)=>(edge-Math.max(Math.abs(x),Math.abs(y)))/600
  const d=Math.max(1,norm(b.x,b.y)),nx=b.x/d,ny=b.y/d
  const previous=prefix.at(-1)
  const u=previous?px-previous.gridX:0,v=previous?py-previous.gridY:0
  const dt=prev?f.tick-prev.t:1,du=dt<=5&&prev?(tx-prev.x)/dt:0,dv=dt<=5&&prev?(ty-prev.y)/dt:0
  let shots=0,near=0,angle=0,across=0,allies=0,central=0
  for(const o of f.entities){
    if(o.self||o.sides!==1||![10,14].includes(o.radius))continue
    if(o.color!==15){allies++;continue}
    shots++;near+=+(norm(o.x,o.y)<220)
    const x=o.x-b.x,y=o.y-b.y,r=norm(x,y)
    if(o.radius===14)central++
    if(r>30){angle-=(nx*x+ny*y)/r;across+=(ny*x-nx*y)/r}
  }
  const values=[known?q.level/7:-1,+known,(q?.n??0)/12,(q?.accepted??0)/12,
    first?(f.tick-first.t)/48:0,d/660,((du-u)*nx+(dv-v)*ny)/9,
    (nx*v-ny*u)/8,(nx*dv-ny*du)/8,travel/250,norm(du,dv)/9,norm(u,v)/9,
    wall(px,py),wall(tx,ty),side/6000,f.healthFraction,seen/64,shots/15,near/6,
    angle/(shots||1),across/(shots||1),allies/15,central/4,central/(shots||1)]
  if(values.length!==names.length||!values.every(Number.isFinite))throw Error('Bad Foil features')
  return values.map(quant)
}
export function choose(p,x){
  if(!x)return false
  if(p.cut!==undefined)return x[1]?x[0]>=p.cut:p.fallback
  if(p.coefficients){
    let y=p.intercept
    for(let j=0;j<x.length;j++)y+=x[j]*p.coefficients[j]
    return y>=p.margin
  }
  if(p.trees){
    let value=0
    for(let r of p.trees){
      while(Array.isArray(r))r=x[r[0]]<=r[1]?r[2]:r[3]
      value+=r
    }
    return value>=p.margin*p.trees.length
  }
  throw Error('Invalid Foil choice')
}

// Both specialists run the exact prefix used by PrismArc after selection.
export function route(p,prefix,f,side){
  const decision=choose(p,features(prefix,f,side))
  return decision?'Gyreregular':'Orbit'
}
