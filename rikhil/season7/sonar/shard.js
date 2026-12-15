import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {read,save} from '../../season6/common.js'
import {compact} from '../ripple/report.js'
import {play} from './games.js'

const [tag,path]=process.argv.slice(2)
assert.match(tag,/^[a-z0-9][a-z0-9_-]{0,89}$/)
assert.match(path,/^runs\/s7\/sonar-scale-(?:[0-3]|smoke)-in\.json$/)
const q=read(path),{actors,tactics,n,limit,tasks}=q
const smoke=path.endsWith('-smoke-in.json')
assert.deepEqual(Object.keys(actors),['Sonar','Mean','Frame','Facets','Glint','Polar'])
assert.equal(n,smoke?1:8)
assert.equal(limit,smoke?90:1500)
assert.equal(tasks.length,smoke?2:64)
const rows=[]
for(const {condition,enemy,seed} of tasks){
 assert.ok(seed>=1424000000&&seed+n<=1425000002)
 for(let j=0;j<n;j++)for(const seat of [0,1])rows.push({condition,enemy,seed:seed+j,seat})
}
assert.equal(new Set(rows.map(r=>r.seed)).size,rows.length/2)
const jobs=Object.keys(actors).flatMap(actor=>rows.map(q=>({...q,actor})))
const records=Object.fromEntries(Object.keys(actors).map(k=>[k,[]]))
const usage=await play(actors,tactics,limit,jobs,(g,i,u)=>{
 records[jobs[i].actor][i%rows.length]=g
 if(u.jobs%512===0)console.log(u.jobs,u.ticks,u.ms)
})
const sha256=createHash('sha256').update(JSON.stringify(q)).digest('hex')
save('runs/s7/'+tag+'.json',{...compact({n,tasks,records,usage}),limit,sha256})
console.log(JSON.stringify(usage))
