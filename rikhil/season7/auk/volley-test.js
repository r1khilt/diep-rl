import test from 'node:test'
import assert from 'node:assert/strict'
import {volley} from './volley-gate.js'
import {z} from '../builds.js'
function burst(lock,t,s,r=10,gap=2){
 const circle=(radius,x)=>({radius,x,y:0,color:15,sides:1})
 let state
 for(const dt of [0,gap]){
  const d=(r===10?75:65)+z*(s*dt+(295+.9*s)*(1-.9**dt))
  state=lock({alive:true,tick:t+dt,gridX:0,gridY:0,entities:[circle(34,0),circle(r,Math.round(d))]})
 }
 return state
}
test('two sizes in one volley do not count twice',()=>{
 const lock=volley()
 assert.equal(burst(lock,1,55),false)
 assert.equal(burst(lock,7,55,14),false)
 assert.equal(burst(lock,25,55,10,4),true)
})
test('slower launches below threshold never qualify',()=>{
 const lock=volley()
 for(let i=0;i<6;i++)assert.equal(burst(lock,25*i,41,14),false)
})
test('reject stale, inconsistent and untracked launches',()=>{
 const lock=volley()
 for(const args of [[1,55],[120,55],[145,46],[170,55,10,8]])assert.equal(burst(lock,...args),false)
})
