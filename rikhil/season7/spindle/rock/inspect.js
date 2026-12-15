import {survey} from '../../sextile/observe.js'
import {rocketLock} from '../../sextile/lock.js'
import {game} from './game.js'
import {design,load,Rapid5} from './run.js'
const {bench}=design('full')
for(const [task,g] of load('full').rows){
 if(task.mode!=='clean')continue
 const see=survey(),lock=rocketLock()
 let first=-1,body=-1,visible=0,tracks=0,hits=[]
 let hp=1
 game(Rapid5,bench.Rock,task,1500,f=>{
   const s=see(f)
   if(lock(s)&&first<0)first=f.tick
   if(s.visible){visible++;if(body<0)body=f.tick}
   if(s.row.some(b=>b.r===18))tracks++
   if(f.healthFraction<hp-.03)hits.push([f.tick,s.body?f.tick-s.body.t:null,Math.round(100*f.healthFraction)])
   hp=f.healthFraction
 })
 console.log(task.seed,g[0][0],g[0][1],first,body,visible,tracks,JSON.stringify(hits.slice(-6)))
}
