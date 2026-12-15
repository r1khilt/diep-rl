import assert from 'node:assert/strict'
import {read,save,count} from '../../season6/common.js'
import {estimate} from '../polar/score.js'
import {game,rivals} from './games.js'
import {file} from './train.js'
const {rows,model}=read(file('validation',1))
assert.equal(rows.length,1536)
const wrap=r=>({...r,condition:r.mode,tank:rivals[r.enemy].build.tank})
const full=rows.map(r=>wrap(r[1]))
const result={}
for(const [name,p] of Object.entries({movement:{...model,mix:0},aim:{...model,move:false}})){
 const control=full.map(q=>q.changes?wrap(game(q,p)):q)
 result[name]={...count(control),simulated:count(control.filter((q,i)=>q!==full[i])),fullMinusControl:estimate(full,control,true,1659900011),outcomes:control.map(r=>r.result)}
 console.log(name,count(control),result[name].fullMinusControl)
 save(file('ablate',1),result)
}
