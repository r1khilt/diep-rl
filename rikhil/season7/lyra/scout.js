import assert from 'node:assert/strict'
import {read,save,file} from '../../season6/common.js'
import {existsSync} from 'node:fs'
import {digest} from '../matched.js'
import {game} from '../lagoon/game.js'
import {Lumen} from '../lumen/recipe.js'
import {field} from '../strand/study.js'
import {load} from '../kepler/fit.js'
import {createAim,menu} from './aim.js'
export const model=load(true).models.both
const categories=['PentaShot','Predator','Annihilator','Triplet','Streamliner','Hunter','Overlord','Auto5',
  'Rocketeer','AutoTrapper','GunnerTrapper','Hybrid']
const bench=Object.fromEntries(categories.map(id=>[id,field[id]]))
const group=(seed,n,conditions,arms)=>({seed,n,conditions,arms,bench})
export const specs={
  full:group(1792300000,2,['center','clean','arena'],['Keep','Drift','Short','Net','Guard','Blend']),
  gaps:group(1792301000,2,['jitter','burst','loss'],Object.keys(menu))
}
export function plan(spec){
  const rows=[]
  let seed=spec.seed
  for(const mode of spec.conditions)for(const enemy of Object.keys(spec.bench))for(let i=0;i<spec.n;i++,seed++)
    for(const seat of [0,1])rows.push({seed,mode,enemy,seat})
  return rows
}
export const path=k=>'season7/lyra/'+k+'.json'
const hash=spec=>digest({spec,Lumen,model,menu})
export function run(key){
  const spec=specs[key],jobs=plan(spec),tmp='runs/s7/lyra-'+key+'.json'
  const q=existsSync(file(tmp))?read(tmp):{hash:hash(spec),rows:[]}
  assert.equal(q.hash,hash(spec))
  assert.deepEqual(q.rows.map(r=>r.task),jobs.slice(0,q.rows.length))
  const start=performance.now()
  for(const task of jobs.slice(q.rows.length)){
    if(existsSync(file('runs/s7/STOP')))throw Error('Stopped')
    const scores=spec.arms.map(k=>game(Lumen,spec.bench[task.enemy],task,(act,side)=>createAim(act,side,menu[k],model)))
    q.rows.push({task,scores})
    if(q.rows.length%8===0||q.rows.length===jobs.length){
      save(tmp,q)
      console.log(key,q.rows.length,Math.round(performance.now()-start),spec.arms.map((_,j)=>q.rows.reduce((s,r)=>s+(r.scores[j][0]+1)/2,0)))
    }
  }
  save(path(key),q)
}
if(import.meta.main)for(const key of process.argv.slice(2))run(key)
