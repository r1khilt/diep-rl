// Paired native benchmark. Run in one process to retain a single compiled
// copy of the sibling simulator. Check that controller choice never shifts
// the arena, spawn positions or native decision cadence.
import assert from 'node:assert/strict'
import {native} from './native.js'
import {entries} from './variants.js'
import {Cross,roster} from '../sight/config.js'
import {summarize} from '../league.js'
import {interval} from '../stats.js'
import {save} from '../../season6/common.js'

const [name='phase7-native',start='943000000',count='3',ids='Lock',list='Sparrow,Cross,Bolt,Dance']=process.argv.slice(2)
const seed=+start,n=+count,opponents=list.split(',')
if(!/^phase7[\w.-]*$/.test(name)||![seed,n].every(Number.isInteger)||seed<940000000||n<1||seed+opponents.length*n>950000000)
  throw Error('Invalid native test')
const play=native(),records={},reports={}
for(const id of ['Cross',...ids.split(',')]){
  const a=id==='Cross'?Cross:entries[id]
  const rows=records[id]=[]
  for(const [i,enemy] of opponents.entries()){
    for(let j=0;j<n;j++)for(let seat=0;seat<2;seat++){
      const counts=[0,0]
      const result=play({seed:seed+i*n+j,seat,policies:[a,roster[enemy]],inspect(i,f){
        assert.equal(f.tick,2*counts[i]++)
      }})
      assert.equal(counts[0],counts[1])
      if(rows.length%2===1)assert.deepEqual(result.starts,rows.at(-1).starts)
      if(id!=='Cross')assert.deepEqual(result.starts,records.Cross[rows.length].starts)
      rows.push({...result,enemy})
    }
  }
  const by=Object.fromEntries(opponents.map(k=>[k,summarize(rows.filter(r=>r.enemy===k))]))
  const diff=interval(rows,records.Cross,4000,seed)
  const q=reports[id]={...summarize(rows),by,diff}
  console.log(id,q.w,q.l,q.d,diff)
  save('runs/s7/'+name+'.json',{seed,n,records,reports})
}
