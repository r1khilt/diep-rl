// The random draw happens before spawn. Return the complete registry
// actor, including its equipped stats, without attaching any routing data.
import {hashes,initial,prototypes} from './field.js'
import {chooseActor} from './solver.js'
import {load} from './run.js'
import {digest} from '../matched.js'
import assert from 'node:assert/strict'
export function draw(policy,r,rule='Robust'){
 const weights=policy.rules[rule]
 assert.ok(Array.isArray(weights)&&weights.length===policy.rows.length)
 const id=policy.rows[chooseActor(weights,r)]
 const actor=initial[id]??prototypes[id]
 assert.equal(digest(actor),policy.hashes[id])
 return {id,actor}
}
if(import.meta.main){
 const policy=load('policy')
 const {id,actor}=draw(policy,Number(process.argv[2]),process.argv[3])
 console.log(JSON.stringify({id,build:actor.build,hash:digest(actor)}))
}
