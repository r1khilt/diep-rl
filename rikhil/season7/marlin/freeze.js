import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {design} from './run.js'
import {contrast} from './report.js'
const {arms,tasks}=design('select')
const raw=read('runs/s7/marlin-select.json')
assert.deepEqual(arms,raw.arms)
assert.deepEqual(tasks,raw.rows.map(r=>r[0]))
const scores=arms.slice(1).map((_,i)=>contrast(raw.rows,i+1))
const best=scores.reduce((a,b)=>b.delta>a.delta?b:a)
const local=arms[1+scores.indexOf(best)]
save('season7/marlin/local.json',local)
console.log(scores,local)
