import {wrap} from './playable.js'
import {createAgent} from '../../season4/agents.js'
import {build} from '../builds.js'
import {read} from '../../season6/common.js'
export const Vortex=read('models/vortex.json')
export function gear(speed,movement=0,regen=0){
 let best=-1,stats
 for(let body=0;body<=7;body++){
  const hp=12-speed-movement-regen-body
  if(hp<0||hp>7)continue
  const value=(body+5)*(138+20*hp)
  if(value>best){best=value;stats=[movement,7,7,7,speed,body,hp,regen]}
 }
 return build(42,stats)
}
export function actor(p){
 if(p.model)return read('models/'+p.model+'.json')
 const b=gear(p.speed??5,p.move??0,p.regen??0)
 const base=p.family?read('models/'+p.family+'.json'):Vortex.pilot
 const ballast={...base.ballast,lead:p.lead??0,close:p.close??0,range:p.range??265,turn:p.turn??0}
 if(p.family)return {...base,build:b,ballast}
 return {...Vortex,build:b,pilot:{...base,build:b,ballast}}
}
export function create(p,side){
 const base=createAgent(actor(p),side)
 return wrap(p,side,base)
}
