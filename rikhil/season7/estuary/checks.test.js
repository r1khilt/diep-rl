import test from 'node:test'
import assert from 'node:assert/strict'
import {load,spec} from './run.js'
import {pick,responseSpec} from './response.js'
import {initial,hashes,prototypes} from './field.js'
import {draw} from './deploy.js'
import {score} from './score.js'
test('response screen follows the frozen fixture',()=>{
 const first=load('first'),screen=load('screen')
 assert.deepEqual(screen.config,spec(...responseSpec(first)))
 const q=pick(first,screen)
 assert.equal(q.newBuilds.length,2)
 for(const k of q.newBuilds)assert.ok(prototypes[k])
 assert.equal(Object.keys(q.players).length,9)
})
test('draw returns exactly one complete registered actor before spawning',()=>{
 const actors={Sundial:initial.Sundial,Anchor:prototypes.Anchor}
 const p={hashes:hashes(actors),rows:Object.keys(actors),rules:{Robust:[.4,.6]}}
 assert.equal(draw(p,.399).actor,initial.Sundial)
 assert.equal(draw(p,.4).actor,prototypes.Anchor)
 p.hashes.Anchor='mismatch'
 assert.throws(()=>draw(p,.5))
})
test('weighted expectation on opposing seats stays paired in the bootstrap',()=>{
 const rows=['Haven2','Rapid5','Sundial','School']
 const actors=Object.fromEntries(rows.map(k=>[k,initial[k]]))
 const config=spec(actors,{School:initial.School},2070800000,['center'],2)
 const records=[1,-1,1,-1].map(s=>[[s],[-s],[s],[s]])
 const both=[.5,.5,0,0],policy={rows,hashes:config.players,rules:{Robust:both,Maximin:both,Uniform:[.25,.25,.25,.25]},single:'Haven2',newBuilds:[]}
 const result=score({config,records},policy,2070890000,80)
 assert.equal(result.arms.Robust.mean,.5)
 assert.equal(result.arms.Haven2.first,1)
 assert.equal(result.arms.Haven2.second,0)
 assert.deepEqual(result.contrasts.Robust.Haven2,{mean:0,lo:0,hi:0})
})
