import {createGlint} from '../glint/index.js'
import {detector} from './detector.js'

export function createFacets(weights,side,base){
 if(!weights.facets)return base
 if(weights.facets.mode!=='select'||weights.glint?.steer!==false)throw Error('Expected Facets select with aim-only Glint')
 const detect=detector()
 let raw,last,command
 // Warm both trackers while advancing the underlying policy only once.
 const aim=createGlint(weights,side,f=>(raw=base(f)))
 return f=>{
   if(!f?.alive)return base(f)
   if(last===f.tick)return command
   last=f.tick
   const adjusted=aim(f)
   return command=detect(f)==='base'?raw:adjusted
 }
}
