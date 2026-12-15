// Post-hoc diagnostics only. Replay prefixes of the unmodified pilot.
// No outcome, summary or label from this file enters the controller.
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {design,load} from './run.js'
import {game} from './game.js'
const round=v=>Math.round(v*1000)/1000
export function lens(){
  let last,first,travel=0,duration=0,visible=0,all=0,range=0,hp=1
  let anchor,straight=0,path=0,covered=0
  function take(f){
    const t=f.tick-(first??=f.tick)
    if(t<500||t>=700)return
    hp=f.healthFraction
    all++
    const q=f.entities.find(o=>!o.self&&o.color===15&&o.sides===1&&o.radius===34)
    if(!q)return
    range+=Math.hypot(q.x,q.y)
    visible++
    const x=f.gridX+q.x,y=f.gridY+q.y
    if(last&&t>last.t&&t-last.t<=7){
      const step=Math.hypot(x-last.x,y-last.y)
      travel+=step;duration+=t-last.t;path+=step
      if(t-anchor.t>=24){
        straight+=Math.hypot(x-anchor.x,y-anchor.y)
        covered+=path
        anchor={t,x,y};path=0
      }
    }else{anchor={t,x,y};path=0}
    last={t,x,y}
  }
  return {take,result:()=>[duration?round(travel/duration):null,covered?round(straight/covered):null,
    visible?round(range/visible):null,round(visible/Math.max(1,all)),hp]}
}
export function summarize(stage,rows){
  const games=load(stage).rows
  assert.deepEqual(rows.map(r=>r[0]),games.flatMap(([,g],i)=>g[1][2]?[i]:[]))
  const bins={}
  const add=(key,g)=>{
    const cell=bins[key]??={n:0,delta:0,matrix:[[0,0,0],[0,0,0],[0,0,0]]}
    cell.n++
    cell.delta+=(g[1][0]-g[0][0])/2
    cell.matrix[1-g[0][0]][1-g[1][0]]++
  }
  for(const [id,speed,line,range,visibility,hp] of rows){
    const [,g]=games[id]
    add('all',g)
    add(speed===null?'untracked':speed<5?'slow':speed<7?'mid':'fast',g)
    add(line===null?'short':line<.8?'curved':'steady',g)
    add(range===null?'unseen':range<450?'near':'far',g)
    add(visibility<.5?'occluded':'visible',g)
    add(hp<.5?'injured':'healthy',g)
  }
  return bins
}
if(import.meta.main){
  const out={}
  for(const stage of ['radial','rapid']){
    const {bench,players}=design(stage)
    const rows=[]
    for(const [i,[task,g]] of load(stage).rows.entries()){
      if(!g[1][2])continue
      const {take,result}=lens()
      const [,ticks]=game(players[0],bench[task.enemy],task,700,take)
      assert.equal(ticks,700)
      rows.push([i,...result()])
    }
    const bins=summarize(stage,rows)
    out[stage]={prefixes:rows.length,ticks:rows.length*700,rows,bins}
    console.log(stage,bins.all)
  }
  writeFileSync(new URL('./motion.json',import.meta.url),JSON.stringify(out))
}
