import {read} from '../../season6/common.js'
import {digest} from '../matched.js'
import {train} from './games.js'
import {build} from '../builds.js'
import assert from 'node:assert/strict'
const Dual5=read('models/dual5.json')
const DualPilot=Dual5.ballast.pilot
function custom(stats,p){
 return {build:build(42,stats),ballast:{pilot:DualPilot,...p},trim:Dual5.trim}
}
// Different controllers and movement, durability, lead and range.
// A familiar lineage does not imply identical actions against Factory.
export const unseen={
 Dual5,Arc:read('models/arc.json'),
 Slow4:custom([0,7,7,7,4,5,3,0],{lead:.26,turn:-.4}),
 Heavy3:custom([0,7,7,7,3,5,4,0],{lead:.28}),
 Mobile:custom([2,7,7,7,5,2,3,0],{turn:.65,close:.7,range:185}),
 Dash:custom([0,7,7,7,6,3,3,0],{close:1.1,range:110}),
 Tortoise:custom([0,7,7,7,0,7,5,0],{turn:.3}),
 Orbit:custom([1,7,7,7,4,4,3,0],{lead:.35,turn:1.2})
}
const ids=new Set(Object.values(train).map(q=>digest(q)))
for(const q of Object.values(unseen)){
 assert.ok(!ids.has(digest(q)));ids.add(digest(q))
}
