import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {player,allocation,sweep} from '../ballast/recipe.js'
import {stages,train,Kitehawk,schedule} from './run.js'
import {policy} from './fit.js'
import {game} from './game.js'

export const altered={
  Plain1:sweep.Plain1,Plain5:sweep.Plain5,
  Lead0:player(allocation(0),{lead:1}),
  Press3:player(allocation(3),{lead:1,close:1.55}),
  Mobile6:player(allocation(6,3),{lead:1,close:.8}),
  Turn2:player(allocation(2,1),{turn:1.25,lead:.6,close:1})
}
const Osprey=read('season7/osprey/local.json')
const direct=stages.aim[3][4]
const get=key=>read('runs/s7/school-'+key+'.json')
function named(stage){
  if(Object.hasOwn(stages,stage))return stages[stage]
  if(stage==='select'){
    const fit=get('fit')
    assert.equal(fit.log.length,10)
    return [1912000000,7,train,[Kitehawk,direct,policy(fit.log[4].mean),policy(fit.log[9].mean)]]
  }
  const school=read('season7/school/local.json')
  if(stage==='fresh')return [1913000000,16,train,[Kitehawk,school,Osprey]]
  if(stage==='altered')return [1914000000,10,altered,[Kitehawk,school]]
  if(stage==='ablate'){
    const coast=structuredClone(school)
    coast.school.aim.follow=0
    return [1915000000,7,train,[coast,school]]
  }
  throw Error('Unknown School panel')
}
export function design(stage){
  const [seed,n,roster,arms]=named(stage)
  const tasks=schedule(seed,n,roster)
  assert.equal(new Set(arms.map(digest)).size,arms.length)
  assert.equal(new Set(Object.values(roster).map(digest)).size,Object.keys(roster).length)
  return {arms,roster,tasks}
}
export function verify(stage,raw){
  const {arms,tasks}=design(stage)
  assert.deepEqual(arms,raw.arms)
  assert.deepEqual(tasks,raw.rows.map(r=>r[0]))
  for(const [,games] of raw.rows){
    assert.equal(games.length,arms.length)
    for(const [r,t] of games)assert.ok([-1,0,1].includes(r)&&Number.isInteger(t)&&t>0&&t<=1500)
  }
}
function freeze(){
  const raw=get('select')
  verify('select',raw)
  const scores=raw.arms.map((_,j)=>raw.rows.reduce((s,r)=>s+(1+r[1][j][0])/2,0))
  const best=scores.indexOf(Math.max(...scores.slice(1)),1)
  save('season7/school/local.json',raw.arms[best])
  console.log('selected',best,scores,raw.arms[best].school.aim)
}
if(import.meta.main)for(const stage of process.argv.slice(2)){
  if(stage==='freeze'){freeze();continue}
  const {tasks,arms,roster}=design(stage)
  const rows=[],sum=arms.map(()=>0)
  for(const task of tasks){
    const games=arms.map((player,j)=>{
      const g=game(player,roster[task.enemy],task)
      sum[j]+=(g[0]+1)/2
      return g
    })
    rows.push([task,games])
    if(rows.length%288===0||rows.length===tasks.length)console.log(stage,rows.length,sum)
  }
  save('runs/s7/school-'+stage+'.json',{arms,rows})
}
