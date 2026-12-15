import {play,schedule} from './game.js'
import {roster} from '../equinox/recipe.js'
import {save} from '../../season6/common.js'
import {summarize} from '../league.js'
export const arms={Keep:{keep:true},Direct:{},Rush:{gap:40,lead:22},Dash:{gap:260,lead:35},
 Flank:{slide:1.3,turn:45},Sway:{gap:290,slide:.8,lead:24,turn:28},
 Hide:{hidden:true},Cut:{hidden:true,lead:32,tail:370},Search:{radius:490,hold:.51,tail:290},
 Out:{gap:540,slide:1,turn:60},Press:{hold:.68,lead:24,slide:.42},Follow:{hold:.9,slide:1.35,gap:315,lead:18}}
export function race(arms,seed,n,modes,enemies={GunnerTrapper:roster.GunnerTrapper}){
 const records={}
 for(const [id,p] of Object.entries(arms)){
   const rows=records[id]=[]
   for(const q of schedule(seed,n,enemies,modes))rows.push(play(q,enemies[q.enemy],p))
   const {w,l,d,points}=summarize(rows)
   console.log(seed,id,w,l,d,points,rows.filter(g=>g.changed).length)
 }
 save('runs/s7/weir-'+seed+'.json',records)
 return records
}
if(import.meta.main)race(arms,1930200000,4,['open','clean','short','burst','uneven','jitter','far'])
