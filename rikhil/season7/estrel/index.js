import {planner} from './route.js'
import {watch} from '../pincer/index.js'
import {createSchool} from '../school/index.js'
import {intercept} from './intercept.js'
import {read} from '../../season6/common.js'
export const school=read('season7/school/local.json')
export function createEstrel(p,side,observe){
 const build=p.build??school.build
 const params={...school.school,...p.school}
 const original=createSchool({build,school:params},side)
 const move=p.route&&planner(build,side,p.route),look=move&&watch()
 const base=move?f=>{
  if(!f?.alive)return {}
  const a=original(f),s=look(f)
  return s?move(s,a):a
 }:original
 return p.w||p.tether||observe?intercept(build,side,base,{...p,aim:params.aim},observe):base
}
