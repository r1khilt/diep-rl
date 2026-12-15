// Recreate the exact three controllers before producing compact browser
// comparisons. The active experiment runs both Auto 5 and Streamliner.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {modes} from '../polar/bench.js'
import {Haven2} from '../sirocco/recipe.js'
import {fresh,selected} from './verify.js'
import {file,baseline as Variable,schedule,targets} from './games.js'

export function measured(id){
  assert.ok(['fixed','fresh'].includes(id))
  const first=id==='fixed',bench=first?targets:fresh()
  const data=read(file(id)),yawl=selected(),players={Variable,Yawl:{...Variable,yawl},Haven2}
  const cfg={seed:first?1990310000:1990320000,conditions:Object.keys(modes),
    n:first?5:2,enemies:Object.keys(bench),limit:1500}
  assert.deepEqual(data.config,cfg)
  assert.deepEqual(data.players,{Variable:null,Yawl:yawl,Haven2:null})
  assert.deepEqual(Object.keys(data.rows),Object.keys(players))
  const tasks=schedule(cfg),rows={}
  let ticks=0
  for(const name of Object.keys(players)){
    const games=data.rows[name]
    assert.equal(games.length,tasks.length)
    rows[name]=games.map((v,i)=>{
      const [result,n,a,b,changes]=v,task=tasks[i]
      assert.equal(v.length,5)
      assert.ok(v.every(Number.isFinite)&&Number.isInteger(n)&&n>0&&n<=cfg.limit)
      assert.equal(result,Number(a>0)-Number(b>0))
      assert.ok(Number.isInteger(changes)&&changes>=0&&changes<=n)
      if(name==='Yawl'&&!changes)assert.deepEqual(v.slice(0,4),data.rows.Variable[i].slice(0,4))
      ticks+=n
      return {...task,result,ticks:n,tank:bench[task.enemy].build.tank,changes}
    })
  }
  assert.equal(data.usage.jobs,tasks.length*3)
  assert.equal(data.usage.ticks,ticks)
  return {spec:{...cfg,bench,players},rows}
}
