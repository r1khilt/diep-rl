import test from 'node:test'
import assert from 'node:assert/strict'
import {detector} from '../season7/facets/detector.js'
import {createFacets} from '../season7/facets/index.js'
import {Beacon,Facets,Polar} from '../season7/facets/panel.js'
import {Solstice} from '../season7/solstice/recipe.js'
import {read} from '../season6/common.js'
import {expand} from '../season7/ripple/report.js'

const circle=(x,y=0,radius=14)=>({x,y,radius,color:15,sides:1})
const body=circle(0,0,34)
const frame=(tick,...entities)=>({alive:true,gridX:0,gridY:0,tick,entities})
test('Facets singles compensate camera motion and latch',()=>{
 const detect=detector()
 assert.equal(detect(frame(1,circle(120))),'base')
 assert.equal(detect({...frame(2,circle(130)),gridX:31}),'single')
 assert.equal(detect(frame(3)),'single')
 assert.equal(detector()(frame(1,body,circle(88))),'single')
})
test('Facets vetoes dense fire unless four rays form a cross',()=>{
 const detect=detector()
 assert.equal(detect(frame(1,body,circle(86),circle(94))),'base')
 assert.equal(detect(frame(2,body,circle(86))),'base')
 const cross=frame(3,body,circle(86),circle(-86),circle(0,86),circle(0,-86))
 assert.equal(detect(cross),'radial')
 const reject=detector()
 reject(frame(1,{...circle(50),sides:3}))
 assert.equal(reject(cross),'base')
})
test('Facets advances Polar once per live camera tick',()=>{
 assert.deepEqual(Beacon,Solstice)
 let calls=0
 const base=()=>{calls++;return {dx:1,dy:0,fire:false}}
 assert.equal(createFacets(Polar,1,base),base)
 const act=createFacets(Facets,1,base)
 const f=frame(1,{...body,self:true})
 assert.equal(act(f),act(f))
 assert.equal(calls,1)
})
test('Facets evidence uses disjoint matched seats',()=>{
 const seen=new Set()
 for(const label of ['screen','retest']){
   const data=read('season7/facets/'+label+'.json')
   for(const name in data.games){
     for(const g of expand(data,name)){
       assert.ok(g.seed>=1400000000&&g.seed<1410000000)
       const key=[name,g.seed,g.seat].join()
       assert.ok(!seen.has(key))
       seen.add(key)
     }
   }
   assert.equal(data.usage.jobs,data.tasks.length*2*data.n*Object.keys(data.games).length)
 }
})
