import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {defaults} from './index.js'
const load=n=>read('season7/'+n+'.json'),model=n=>read('models/'+n+'.json')
export function recipe(seed,scale='pilot',variant='balanced'){
  const Tidal=model('tidal')
  const {Sparrow}=load('recipes/elite').bench
  const rivals={Tidal,Helm:load('ripple/helm'),Cover:load('phase/cover'),Duelist:load('duelist/local'),
    Shift:load('undertow/shift'),Sparrow,Echo:model('echo')}
  const held={Breach:model('breach'),Shadow:load('duelist/shadow'),Flow:load('undertow/flow'),Contrast:load('contrast/local')}
  const variants={
    balanced:{},drive:{lead:0,spread:0,radial:.83,lateral:.86},aim:{radial:0,lateral:0,lead:48,spread:42},
    short:{memory:false},quiet:{radial:.38,lateral:.35,lead:25,spread:22},
    reach:{radial:.8,lateral:.68,lead:56,spread:28}}
  assert.ok(Object.hasOwn(variants,variant))
  const c={version:1,seed,scale,variant,pilot:Tidal,rivals,held,policy:{...defaults,...variants[variant]},
    anchors:['Helm','Tidal'],diverse:['Cover','Duelist','Shift','Sparrow','Echo'],
    modes:['standard','arena','open','physics'],epochs:192,directions:28,
    limit:960,select:72,selectLimit:1200,seconds:3200,
    encoder:.5,damage:.75,sigma:.37,rate:.045,spar:.18,archive:12}
  if(scale==='pilot')Object.assign(c,{epochs:8,directions:6,limit:640,select:8,selectLimit:1000,seconds:0,archive:4})
  else if(scale==='smoke')Object.assign(c,{epochs:2,directions:3,limit:256,select:2,selectLimit:320,seconds:0,archive:1})
  else assert.equal(scale,'full')
  assert.ok(Number.isSafeInteger(seed)&&seed>=1010000000&&seed+100000<=1019000000)
  return c
}
if(import.meta.main){
  const [name,seed,scale,variant]=process.argv.slice(2)
  assert.match(name,/^current-[a-z0-9-]+$/)
  const spec=recipe(+seed,scale,variant)
  save('runs/s7/'+name+'-in.json',spec)
  console.log(name,spec.variant,'max training',spec.epochs*spec.directions*8,'selection',spec.select*12)
}
