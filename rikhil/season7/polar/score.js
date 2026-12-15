import assert from 'node:assert/strict'
import {rng} from '../../sim/engine.js'

// Average seats, starts and conditions per opponent. For class weighting,
// each class gets equal weight regardless of how many pilots represent it.
// Draw a fresh bootstrap sample inside each fixed opponent and condition.
export function estimate(rows,control=null,byClass=true,seed=1340000000,reps=4000){
  assert.ok(rows.length&&rows.length%2===0&&(!control||rows.length===control.length))
  const cells=new Map(),sizes=new Map(),starts=new Set()
  const key=({seed,condition,seat,enemy,tank})=>[seed,condition,seat,enemy,tank]
  let w=0,l=0,d=0
  for(let i=0;i<rows.length;i++){
    const g=rows[i],other=control?.[i]
    if(other)assert.deepEqual(key(g),key(other))
    assert.ok([-1,0,1].includes(g.result)&&(!other||[-1,0,1].includes(other.result)))
    const k=g.condition+'/'+g.enemy,group=byClass?g.tank:g.enemy
    if(!cells.has(k)){
      cells.set(k,{group,values:[]})
      sizes.set(group,(sizes.get(group)||0)+1)
    }
    const cell=cells.get(k)
    assert.equal(cell.group,group)
    assert.equal(g.seat,i%2)
    if(!g.seat){
      assert.ok(!starts.has(g.seed))
      starts.add(g.seed)
      cell.values.push(0)
    }else assert.deepEqual(key({...g,seat:0}),key(rows[i-1]))
    const value=other?g.result-other.result:g.result+1
    cell.values[cell.values.length-1]+=value/4
    if(g.result===1)w++
    else if(g.result===-1)l++
    else d++
  }
  const random=rng(seed),boot=new Float64Array(reps)
  let mean=0
  for(const {values,group} of cells.values()){
    const weight=1/(sizes.size*sizes.get(group)*values.length)
    mean+=weight*values.reduce((s,x)=>s+x,0)
    for(let j=0;j<reps;j++){
      let sum=0
      for(let i=0;i<values.length;i++)sum+=values[Math.floor(random()*values.length)]
      boot[j]+=weight*sum
    }
  }
  boot.sort()
  if(!control&&!byClass)assert.ok(Math.abs(mean-(w+d/2)/rows.length)<1e-10)
  return {mean,lo:boot[Math.floor(.025*reps)],hi:boot[Math.ceil(.975*reps)-1],starts:starts.size,
    ...(!control?{w,l,d}:{})}
}
export function compare(all,reference='Aurora',candidate='Polar',seed=1340000000){
  const a=all[candidate],b=all[reference]
  const table=(f,weight=true)=>{
    const own=a.filter(f),prior=b.filter(f)
    return {candidate:estimate(own,null,weight,seed),reference:estimate(prior,null,weight,seed),
      delta:estimate(own,prior,weight,seed)}
  }
  const group=k=>Object.fromEntries([...new Set(a.map(g=>g[k]))].map(id=>[id,table(g=>g[k]===id)]))
  return {classes:table(()=>true),opponents:table(()=>true,false),byClass:group('tank'),
    byEnemy:group('enemy'),byMode:group('condition')}
}
