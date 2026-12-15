import assert from 'node:assert/strict'
import {read} from '../../../season6/common.js'
import {digest} from '../../matched.js'

const data=k=>read('season7/argos/closing/'+k+'.json')
export function ledger(){
  return Object.fromEntries(['train','test'].map(k=>{
    const out=data(k).flatMap(r=>r.out)
    assert.equal(out.length,k==='test'?720:800)
    return [k,{jobs:out.length,ticks:out.reduce((s,r)=>s+r[1],0)}]
  }))
}
export function comparison(rows=data('test')){
  const names=['Vortex','Haven2','Auriga','Slow','Heavy']
  const conditions=['standard A','arena','open','standard B']
  const spec={seed:1798930000,n:9,conditions,bench:Object.fromEntries(names.map(k=>[k,k])),
    players:{Lumen:'Lumen',Closing:digest(data('model'))}}
  const games={Lumen:[],Closing:[]},step=names.length*conditions.length
  assert.equal(rows.length,spec.n*step*2)
  for(const [i,condition] of conditions.entries())for(const [j,enemy] of names.entries()){
    for(let n=0;n<spec.n;n++)for(const seat of [0,1]){
      const k=step*n+i*names.length+j,row=rows[k*2+seat],seed=spec.seed+k
      assert.deepEqual([row.seed,row.seat,row.condition,row.name],[seed,seat,condition.split(' ')[0],enemy])
      assert.equal(row.out.length,2)
      for(const [a,id] of Object.keys(games).entries()){
        const [result,ticks,hp,rival]=row.out[a]
        assert.equal(result,+(hp>0)-+(rival>0))
        assert.ok(Number.isSafeInteger(ticks)&&ticks>0&&ticks<=1500)
        games[id].push({seed,seat,enemy,condition,result,ticks})
      }
    }
  }
  return {spec,games,step}
}
