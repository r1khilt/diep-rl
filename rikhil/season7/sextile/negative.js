import {entireField} from '../sextant/panel.js'
import {run,schedule,file} from './games.js'
import {rocketLock} from './lock.js'
import {survey} from './observe.js'
import {save} from '../../season6/common.js'

export const others=Object.fromEntries(Object.entries(entireField).filter(([,w])=>w.build.tank!==55))
// Compare detector behavior directly on ordinary Windrose trajectories.
// A missed gate means the wrapper would emit the same commands every tick.
export function screen(){
 const hit=[]
 const data=run('negative',{Windrose:null},others,1775400000,['center','near','burst','uneven'],1,1500,q=>{
   const view=survey(),lock=rocketLock()
   let activated=false
   return f=>{
     if(activated||!f?.alive)return
     if(lock(view(f))){activated=true;hit.push({...q,t:f.tick})}
   }
 })
 const total=schedule(data.config).length
 save(file('negative'),{...data,hit})
 console.log(total,hit.length,[...new Set(hit.map(q=>q.enemy))])
}
if(import.meta.main)screen()
