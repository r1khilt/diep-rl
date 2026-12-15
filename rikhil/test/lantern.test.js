import test from 'node:test'
import assert from 'node:assert/strict'
import {penta} from '../season7/lantern/index.js'
import {design,load,model,Vortex} from '../season7/lantern/run.js'
import {game} from '../season7/lantern/game.js'
import {paired} from '../season7/lantern/stats.js'

test('Penta detection requires two recent distinct widths',()=>{
  const detect=penta(),b={x:340,y:12}
  function frame(tick,angle,radius=14){
    const entities=[-1,1].map(sign=>({x:b.x-64*Math.cos(angle),y:b.y+sign*64*Math.sin(angle),
      color:15,radius,sides:1}))
    return {tick,entities}
  }
  assert.equal(detect(frame(1,Math.PI/4),b),false)
  assert.equal(detect(frame(4,Math.PI/8,10),b),false)
  assert.equal(detect(frame(68,Math.PI/8),b),false)
  assert.equal(detect(frame(70,Math.PI/4),b),true)
})

test('Tap with no veto reproduces Vortex over the full duel',()=>{
  const {bench,tasks,players}=design('screen')
  const task=tasks[0],rival=bench[task.enemy]
  const passthrough=model({...players[1],gap:0})
  const trace=p=>{
    const moves=[]
    const result=game(p,rival,task,1500,(_,a)=>moves.push(a))
    return [moves,result.slice(0,2)]
  }
  assert.deepEqual(trace(passthrough),trace(Vortex))
})

test('Paired logs reproduce on first seeds and conform to the reserved range',()=>{
  const seen=new Set()
  for(const stage of ['screen','repeat','fixed','control','ablate']){
    const {rows,stats,players}=load(stage),plan=design(stage)
    assert.deepEqual(plan.tasks,rows.map(r=>r[0]))
    assert.deepEqual(players,plan.players)
    for(const task of plan.tasks)if(!task.seat){
      assert.ok(task.seed>=2143500000&&task.seed<2144000000&&!seen.has(task.seed))
      seen.add(task.seed)
    }
    const [task,games]=rows[0]
    assert.deepEqual(games,players.map(p=>game(model(p),plan.bench[task.enemy],task)))
    for(const [i,value] of stats.entries())assert.deepEqual(value,paired(rows,0,i+1))
  }
})
