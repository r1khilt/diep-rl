import assert from 'node:assert/strict'
import {spec,plan,pool,bastion} from './pool.js'
import {load,report,unpack} from './fit.js'
import {accept} from './index.js'
export const settings={...spec,seed:1391000000,n:128}
export function evaluate(data,tree){
  const rows=unpack(data,settings)
  return report(rows,r=>accept(tree,r.x),settings.seed)
}
if(import.meta.main){
  const tree=load('selection').tree
  if(process.argv[2]==='model')console.log(JSON.stringify({...bastion,bulwark:tree}))
  else{
    assert.deepEqual(load('local'),{...bastion,bulwark:tree})
    const data={settings,records:await pool(plan(settings))}
    console.log(JSON.stringify({...data,results:evaluate(data,tree)}))
  }
}
