import test from 'node:test'
import assert from 'node:assert/strict'
import {createTurnstile,detect} from '../season7/turnstile/index.js'
import {arms,game} from '../season7/turnstile/run.js'
import {candidates} from '../season7/turnstile/train.js'
import {Equinox,roster} from '../season7/equinox/recipe.js'
import {duel} from '../season6/duel.js'
const b={x:400,y:0,color:15,sides:1,radius:34}
function frame(i,n,radius=14){
 const shots=Array.from({length:n},(_,j)=>({...b,x:332,y:j?18:-18,radius}))
 return {tick:i*4,alive:true,gridX:0,gridY:0,entities:[b,...shots]}
}
test('Turnstile waits for five visible groups and counts simultaneous pairs',()=>{
 for(const [kind,n] of [['Twin',1],['Triplet',2]]){
  const watch=detect()
  for(let i=0;i<5;i++)assert.equal(watch(frame(i,i%2?n:1),b),i===4?kind:undefined)
 }
})
test('Turnstile rejects mixed sizes, wrong heading and missing releases',()=>{
 for(const mode of ['size','heading','timing']){
  const watch=detect()
  for(let i=0;i<7;i++){
   const f=frame(i,1)
   if(i===2){
    if(mode==='size')f.entities[1].radius=10
    if(mode==='heading')f.entities[1].x=468
    if(mode==='timing')continue
   }
   assert.equal(watch(f,b),undefined)
  }
 }
})
test('Turnstile repeats an action on a duplicate frame and times out pursuit',()=>{
 const base={dx:0,dy:0,fire:true}
 const bot=createTurnstile(arms.Strafe,3000,()=>base)
 for(let i=0;i<5;i++){
  const f=frame(i,1)
  const a=bot(f)
  assert.equal(a,bot(f))
  if(i<4)assert.equal(a,base)
 }
 const h={...frame(5,0),entities:[]}
 assert.equal(bot(h).dx,1)
 assert.equal(bot({...h,tick:150}),base)
 assert.equal(bot.sample().hidden,1)
})
test('Turnstile frozen fallback matches ordinary Equinox duel adjudication',()=>{
 const seed=1540000050,seat=1,condition='arena',limit=180
 const row=game(arms.Keep,roster.Twin,seed,seat,condition,limit)
 const baseline=duel({seed,seat,condition,limit,policies:[Equinox,roster.Twin]})
 for(const k of ['ticks','hp','result','timeout'])assert.deepEqual(row[k],baseline[k])
 assert.deepEqual(candidates(10),candidates(10))
})
