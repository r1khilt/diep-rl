import {isDeepStrictEqual as equal} from 'node:util'
import {capture,duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {room,snapshot} from './headless.js'

const make=duelWorker()
export const input=t=>({dx:t%40<20?-1:1,dy:t%20<10?-1:1,fire:true,aimX:.15,aimY:.1})
export function view(e,client,tick){
  const {observation,camera:{x,y,zoom}}=capture(client,tick,e)
  return {...observation,gridX:Math.round(x*zoom),gridY:Math.round(y*zoom)}
}

export function paired(seed,weights,limit=150){
  const a=room(seed,weights),b=make({seed,side:3000},'arena',[undefined,weights.build])
  const pilot=createAgent(weights,3000)
  const first={}
  const check=(key,x,y,t)=>{if(!equal(x,y))first[key]??=t}
  check('premature',a.observations.length,0,-1)
  a.step()
  let checks=0,damage=0
  for(let t=0;t<=limit;t++){
    const frames=b.observe()
    const active=a.inspect().round!==null
    const raw=b.audit()
    const alive=raw.every(p=>p.health>0)
    check('alive',active,alive,t)
    if(active!==alive)break
    const clients=b.server().clients
    for(const i of [0,1]){
      const aa=snapshot(a.clients[i]),bb=snapshot(clients[i])
      if(aa&&bb)for(const k of Object.keys(aa))check(k,aa[k],bb[k],t)
      else check('present',!!aa,!!bb,t)
      if(aa&&aa.hp<aa.max)damage++
    }
    if(!active){
      const log=a.logs[0]
      const hp=clients.map(c=>snapshot(c)).map(q=>q&&q.hp>0?q.hp/q.max:0)
      check('finalHP',log.health,hp,t)
      check('outcome',log.result,hp[0]>0?'win':hp[1]>0?'loss':'draw',t)
      check('roundSeconds',log.seconds,(t+1)*a.ms/1000,t)
      break
    }
    const last=a.observations.at(-1)
    check('clock',last.frame.tick,t+2,t)
    check('camera',{...last.frame,tick:t},frames[1],t)
    check('humanCamera',view(a.e,a.clients[0],t),frames[0],t)
    const bot=pilot(frames[1])
    check('action',last.input,bot,t)
    checks++
    if(t===limit)break
    const command=input(t)
    a.step(command)
    b.step([command,bot])
  }
  return {seed,first,checks,damage,finished:a.logs.length>0}
}
