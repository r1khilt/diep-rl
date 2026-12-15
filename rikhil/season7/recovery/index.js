import {z} from '../builds.js'
import {fanClock} from '../striker/index.js'
import {turn} from './turn.js'
import {trail} from './trail.js'

export const defaults={after:195,blind:580,memory:390,width:.65,height:.82,start:0,
  gap:410,health:.5,orbit:1.5,turn:54,wall:1.8,aim:true,lead:.56}

export function createRecovery({recovery,build},side,pilot){
  if(build.tank!==42||build.stats[1]!==7)throw Error('Recovery requires full reload Spread Shot')
  const p={...defaults,...recovery},edge=side*z/2
  const clock=fanClock(),find=trail(edge,p),escape=turn(edge,p)
  let first,prev,action
  return f=>{
    if(!f?.alive)return pilot(f)
    if(prev===f.tick)return action
    first??=f.tick
    const t=f.tick-first,dt=prev===undefined?1:f.tick-prev,x=f.gridX,y=f.gridY
    prev=f.tick
    let center=false,wings=0,body
    const objects=[]
    for(const o of f.entities){
      if(o.self)continue
      if(o.color===2&&o.x**2+o.y**2<76**2){
        if(o.radius===14)center=true
        if(o.radius===10)wings++
      }
      if(o.color!==15)continue
      if(o.sides===1&&o.radius===34||o.sides===4&&o.radius===31)body=o
      else objects.push(o)
    }
    const {group}=clock(t,dt,center,wings)
    const base=pilot(f)
    const roam=find(t,dt,x,y,body,objects,group)
    const dodge=!p.trapsOnly&&escape(t,x,y,f,body,objects,group,base)
    return action=dodge||roam||base
  }
}
