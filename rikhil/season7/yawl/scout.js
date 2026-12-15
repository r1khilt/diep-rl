import {game,baseline,targets,run,file} from './games.js'
import {sense} from './index.js'
import {entireField} from '../sextant/panel.js'
import {save} from '../../season6/common.js'
import {opening} from '../wild/field.js'
export const modes=['center','sampled','burst','physics','far','clean']
export const pilots={...targets}
for(const [k,w] of Object.entries(targets))for(let j=0;j<3;j++)pilots[k+j]=opening(w.build.tank,j)
export function scout(coarse){
 let seed=coarse?1990010000:1990020000
 const rows={}
 for(const [k,w] of Object.entries({...entireField,...pilots})){
  const row=rows[k]=[]
  for(const condition of modes)for(const seat of [0,1]){
   const watch=sense(coarse,false)
   let seen
   const g=game({seed,seat,condition},baseline,w,1500,f=>{
    const id=watch(f)
    if(id&&!seen)seen=[id,f.tick]
   })
   row.push([seed,...g,seen]);seed+=seat
  }
  if(row.some(q=>q.at(-1))||pilots[k])console.log(k,row.filter(q=>q.at(-1)).length,row.filter(q=>q[1]===-1).length,row.find(q=>q.at(-1))?.at(-1))
 }
 save(file(coarse?'scout':'refined'),rows)
}
if(import.meta.main){scout(true);scout(false)}
