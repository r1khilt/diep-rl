import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {digest} from '../matched.js'

const get=id=>read('season7/argos/'+id+'.json')
export function ledger(){
  return Object.fromEntries(['train','aim','late','test'].map(k=>{
    // The hold arm in late is the original training result.
    const games=get(k).flatMap(({out})=>out.slice(k==='late'?1:0))
    return [k,{jobs:games.length,ticks:games.reduce((s,r)=>s+r[1],0)}]
  }))
}
export function comparison(data=get('test')){
  const names=['Auriga','Vortex','Haven2','Echo','Class','Cover']
  const conditions=['standard A','arena','open','standard B']
  const spec={seed:1798950000,n:5,conditions,bench:Object.fromEntries(names.map(k=>[k,k])),
    players:{Lumen:'Lumen',Argos:digest(get('model'))}}
  assert.equal(data.length,240)
  const games={Lumen:[],Argos:[]}
  // Two standard starts per cycle. Retain the original seed and the
  // two schedule positions for equal-count cells on the dashboard.
  for(const [j,condition] of conditions.entries())for(const [k,enemy] of names.entries())
    for(let i=0;i<spec.n;i++)for(const seat of [0,1]){
      const p=24*i+j*6+k,seed=spec.seed+p,r=data[2*p+seat]
      assert.deepEqual([r.seed,r.seat,r.name,r.condition],[seed,seat,enemy,condition.split(' ')[0]])
      assert.equal(r.out.length,4)
      for(const [a,arm] of Object.keys(games).entries()){
        assert.deepEqual(r.out[a],r.out[3-a])
        const [result,ticks,x,y]=r.out[a]
        assert.equal(result,+(x>0)-+(y>0))
        assert.ok(Number.isSafeInteger(ticks)&&ticks>0&&ticks<=1500)
        games[arm].push({seed,condition,enemy,seat,result,ticks})
      }
    }
  return {spec,games,step:24}
}
