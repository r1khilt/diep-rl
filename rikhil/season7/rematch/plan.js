import {classes,fastClasses} from '../away.js'
import {entrants,controls} from './weights.js'
export const recipes={
  booster:{seed:1170100000,n:64,limit:2250},
  script:{seed:1170200000,n:4,limit:2250},
  switch:{seed:1170300000,n:24,limit:2250},
  camera:{seed:1170400000,n:24,limit:2250},
  settled:{seed:1170400000,n:24,limit:2250}
}
export function plan(kind,ids=Object.keys(entrants),p=recipes[kind]){
  if(!Object.hasOwn(recipes,kind)||!p||!Number.isInteger(p.seed)||p.seed<1170000000||
     !Number.isInteger(p.n)||p.n<1||!Number.isInteger(p.limit)||p.limit<2||p.limit%2||
     !ids.length||new Set(ids).size!==ids.length||ids.some(id=>!Object.hasOwn(entrants,id)))throw Error('Invalid rematch')
  const jobs=[]
  let start=p.seed
  function series(enemy,seats,fast=false){
    if(start+p.n>1180000000)throw Error('Outside rematch seed range')
    for(let j=0;j<p.n;j++)for(const seat of seats)for(const id of ids)
      jobs.push({kind,id,seed:start+j,seat,enemy,fast,limit:p.limit})
    if(kind==='script')start+=p.n
  }
  if(kind==='booster')series('Booster',[0,1])
  else if(kind==='script'){
    for(const enemy of classes)for(const fast of fastClasses.includes(enemy)?[false,true]:[false])
      series(enemy,[0],fast)
  }else if(kind==='switch'){
    series('Script',[0]);series('Cross',[0])
  }else for(const enemy of Object.keys(controls))series(enemy,[0,1])
  return jobs
}
