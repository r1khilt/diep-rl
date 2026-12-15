// Keep raw outcomes tiny while retaining every paired seat for reanalysis.
import assert from 'node:assert/strict'
import {save,read} from '../../season6/common.js'
import {transitions} from '../duelist/diagnose.js'

export function expand({n,tasks,games},name){
  assert.equal(games[name].length,n*2*tasks.length)
  return games[name].map((result,i)=>{
    const q=tasks[Math.floor(i/(2*n))]
    assert.ok([-1,0,1].includes(result))
    return {...q,result,seed:q.seed+Math.floor(i/2)%n,seat:i%2}
  })
}
export function compact({n,tasks,records,usage}){
  const games={}
  const output={n,tasks,usage,games}
  for(const [name,rows] of Object.entries(records)){
    games[name]=rows.map(g=>g.result)
    const projected=rows.map(({seed,seat,condition,enemy,result})=>({seed,seat,condition,enemy,result}))
    assert.deepEqual(expand(output,name),projected)
  }
  return output
}
export function report(output,policy='Helm'){
  const names=Object.keys(output.games)
  const records=Object.fromEntries(names.map(name=>[name,expand(output,name)]))
  const comparisons={}
  const {tasks}=output
  const score=rows=>[1,-1,0].map(k=>rows.filter(g=>g.result===k).length)
  for(const id of names)if(id!==policy)comparisons[id]=transitions(records[policy],records[id],tasks[0].seed)
  const by=key=>Object.fromEntries([...new Set(tasks.map(q=>q[key]))].map(v=>[v,
    Object.fromEntries(names.map(id=>[id,score(records[id].filter(g=>g[key]===v))]))]))
  return {scores:Object.fromEntries(names.map(id=>[id,score(records[id])])),enemies:by('enemy'),conditions:by('condition'),comparisons}
}
if(import.meta.main){
  const [name='ripple-confirm',policy='Helm']=process.argv.slice(2)
  if(!/^ripple[\w.-]*$/.test(name))throw Error('Bad report name')
  const q=read('runs/s7/'+name+'.json')
  const out=compact(q)
  console.log(JSON.stringify(report(out,policy),null,2))
  save('runs/s7/'+name+'-compact.json',out)
}
