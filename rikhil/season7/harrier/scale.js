import {run,initial} from './run.js'
import {refine} from './refine.js'
import {check,freeze} from './check.js'
import {report} from './score.js'
import {writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'

// New directory for independent replications. Preserve each training
// panel even if a later stage is interrupted.
if(import.meta.main){
  const dir=process.argv[2],n=Number(process.argv[3]??96)
  if(!dir||!Number.isInteger(n)||n<1||n>10000)throw Error('Expected new directory and size 1..10000')
  mkdirSync(dir)
  async function stage(name,spec){
    const result=await run(spec)
    writeFileSync(join(dir,name+'.json'),JSON.stringify(result))
    return result
  }
  const search=await stage('search',{seed:1432000000,n,enemies:['Quay','Pincer','Scaled'],arms:{fast:initial,slow:initial}})
  const refined=await stage('refined',{...refine(search,2*n),seed:1433000000})
  const harrier=freeze(refined)
  writeFileSync(join(dir,'policy.json'),JSON.stringify(harrier))
  const data=await stage('check',{...check(harrier,4*n),seed:1434000000})
  console.log(JSON.stringify(report(data)))
}
