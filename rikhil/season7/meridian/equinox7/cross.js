import {run,train,Linear,tasks,baseline} from './bench.js'
import {outfit} from './variants.js'
import {pilot} from './motion.js'
import {box} from './box.js'
import {options} from './boxscreen.js'
export const primary={large:'Block',gun:'Block',swarm:'Dodge',exact:true}
export const set={
 Lean:['Lean'],Plate:['Shield'],Fast:['Step'],
 Mixed:['A',primary,'Slip'],Shift:['Lean',primary,'Slip'],Fleet:['Step',primary,'Slip'],
 Sturdy:['Shield',primary,'Slip'],Heavy:['Lean',{...primary,large:'Dodge',swarm:'Close',gun:'Close'},'Attack'],
 Arc:['Lean',{...primary,large:'Skirt',swarm:'Surge',gun:'Sweep'},'Close']
}
export function arm([k,rules,f]){
 const [p,wrap]=outfit(k)
 return [p,(a,s)=>{
  const main=wrap(a,s),b=rules?pilot(main,s,rules):main
  if(!f)return b
  const c=box(b,options[f]),counter=c.usage
  c.usage=()=>counter()+b.usage()
  return c
 }]
}
export const arms={...baseline,...Object.fromEntries(Object.entries(set).map(([k,p])=>[k,arm(p)]))}
export const selection=tasks(2008810000,2,train,['center','open','clean','jitter'])
if(import.meta.main)run('cross',selection,arms,train)
