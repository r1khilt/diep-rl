import {load,screen,transfer} from './recipe.js'
import {spec,schedule} from './run.js'
import {digest} from '../../matched.js'
import {match} from '../../polar/bench.js'
import assert from 'node:assert/strict'
const [stage='main',index='0',id='Dual4']=process.argv.slice(2)
const sets={screen,...transfer(load('choice').winner)}
assert.ok(Object.hasOwn(sets,stage))
const c=sets[stage],data=load(stage),i=Number(index)
assert.deepEqual(spec(c),data.config)
const q=schedule(data.config)[i],j=Object.keys(c.actors).indexOf(id)
assert.ok(q&&j>=0)
const result=match({players:c.actors,bench:c.bench,limit:1500},q,id)
assert.deepEqual(result,data.rows[i][j])
console.log({stage,i,j,id,q,result,packet:digest(data),actor:digest(c.actors[id]),build:c.actors[id].build})
