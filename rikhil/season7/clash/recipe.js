// A selection league with new opponents and starts. It includes recently
// trained tactics and gives the same twenty seats to each side per format.
import {read,save} from '../../season6/common.js'
import {modes,Kestrel} from '../nettle/recipe.js'
import {Summit} from '../summit/recipe.js'
import {opponents} from '../league.js'
const saved=id=>read('models/'+id+'.json'),load=id=>read('season7/'+id+'.json')
const {Sparrow,Forge,Bow}=load('recipes/elite').bench
export const Helm=load('ripple/helm'),Shadow=load('duelist/shadow'),Duelist=load('duelist/local')
export const core={Kestrel,Summit,Duelist,Shadow,Helm}
export const rivals={Kestrel,Duelist,Helm,Sparrow,Cover:load('phase/cover'),Echo:saved('echo'),
  Breach:saved('breach'),Bow,Gale:load('wild/gale'),Sail:load('typhoon/sail'),
  Citadel:load('citadel/adaptive'),Formation:load('formation/local'),Forge,Snare:load('exploiters/snare'),
  Maple:saved('maple'),Atlas:saved('atlas'),Talon:saved('talon'),Orbit:saved('orbit'),
  Rocketeer:opponents.Rocketeer,Ram:opponents.Ram}
export const seed=632000000,n=20,limit=1500
export const panel=players=>({players,bench:rivals,modes,detail:true})
export const id=k=>'clash-'+k.toLowerCase()
export const early=['flock-mixed','flock-mirror','flock-wall','striker-scale','striker-wide','exploiter7-snare']
export const bank=read('season7/clash/selected.json')
export function selected(tag){
  const r=read('runs/s7/'+tag+'.json')
  if(tag.startsWith('flock-'))return r.archive.at(-1)
  if(tag.startsWith('striker-')||tag.startsWith('zenith'))return r.best
  if(tag.startsWith('exploiter7-')&&r.phase==='complete')return r.model
  throw Error('Unsupported or incomplete run')
}
if(import.meta.main){
  const [stage='early']=process.argv.slice(2)
  if(stage==='early'){
    for(const [key,actor] of Object.entries(core))
      save('runs/s7/'+id(key)+'-in.json',panel({[key]:actor}))
    const next=bank
    save('runs/s7/clash-candidates-in.json',panel(next))
  }else throw Error('Unknown stage')
}
