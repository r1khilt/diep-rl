import {targets,run,schedule} from './games.js'
export const conditions=['center','arena','open','half','jitter','loss','near','sampled','burst','uneven']
export function scout(){
 const sight={}
 const data=run('scout',{Windrose:null},targets,1770000000,conditions,12,1500,q=>{
  const seen=new Set()
  return f=>{
   if(!f)return
   for(const o of f.entities)if(o.color===15&&!o.self&&!seen.has(o.sides+'/'+o.radius)){
    const k=o.sides+'/'+o.radius
    seen.add(k);const counts=sight[q.enemy]??={}
    counts[k]=(counts[k]??0)+1
   }
  }
 })
 const slots=schedule(data.config)
 for(const enemy of Object.keys(targets))for(const condition of conditions){
   const rows=data.rows.Windrose.filter((_,i)=>slots[i].enemy===enemy&&slots[i].condition===condition)
   console.log(enemy,condition,[1,0,-1].map(r=>rows.filter(q=>q[0]===r).length))
 }
 console.log(sight)
}
if(import.meta.main)scout()
