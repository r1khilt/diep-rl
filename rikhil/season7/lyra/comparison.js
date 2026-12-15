import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {digest} from '../matched.js'
import {table} from '../polar/paired.js'
import {Lumen} from '../lumen/recipe.js'
import {model,path,plan,specs} from './scout.js'
import {menu} from './aim.js'

export function comparison(key,data=read(path(key))){
  const c=specs[key],list=plan(c)
  assert.equal(data.hash,digest({spec:c,Lumen,model,menu}))
  assert.equal(data.rows.length,list.length)
  const games=Object.fromEntries(c.arms.map(id=>[id,[]]))
  let ticks=0
  for(const [j,row] of data.rows.entries()){
    const {task,scores}=row
    assert.deepEqual(task,list[j])
    assert.equal(scores.length,c.arms.length)
    for(const [i,v] of scores.entries()){
      const [result,t,changes]=v
      assert.ok(v.length===3&&v.every(Number.isSafeInteger)&&[-1,0,1].includes(result))
      assert.ok(t>0&&t<=1500&&changes>=0&&changes<=t)
      ticks+=t
      games[c.arms[i]].push({...task,tank:c.bench[task.enemy].build.tank,condition:task.mode,result,ticks:t})
    }
  }
  const spec={...c,players:Object.fromEntries(c.arms.map(k=>[k,menu[k]])),hash:data.hash}
  return {spec,games,usage:{jobs:c.arms.length*list.length,ticks}}
}
if(import.meta.main)for(const k of ['full','gaps']){
  const {spec,games,usage}=comparison(k)
  console.log(k,usage)
  for(const [id,g] of Object.entries(games)){
    const {after:a,delta:d}=table(g,games.Keep,spec.seed,false)
    console.log(k,id,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(s=>(100*s).toFixed(2)))
  }
}
