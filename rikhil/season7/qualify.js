import {read,save} from '../season6/common.js'
import {opponents} from './league.js'
const [id,seed,runs,source='-']=process.argv.slice(2)
const base=read('runs/s7/probe.json')
const bench=source==='-'?base.bench:read(source)
const roster={}
const unique=new Set()
for(const name of runs.split(',')){
  const r=read('runs/s7/'+name+'.json')
  if(r.groups){
    for(const [i,group] of r.archive.entries())for(const p of group){
      const key=JSON.stringify(p)
      if(unique.has(key))continue
      unique.add(key)
      roster[name+'-'+i+'-'+p.build.tank]=p
    }
  }else{
    r.archive.forEach((p,i)=>{roster[name+'-'+i]=r.brain?{...p,brain:r.brain}:p})
  }
}
const stages=[
  {repeat:1,limit:650,modes:['standard','arena','standard','open','lag'],each:6},
  {repeat:3,limit:1150,modes:['standard','arena','lag'],each:2},
  {repeat:6,limit:1500,modes:['standard','standard','lag','open','arena','physics'],each:1}
]
save('runs/s7/'+id+'.json',{seed:+seed,roster,bench,stages})
console.log(id,Object.keys(roster).length,Object.keys(bench).length)
