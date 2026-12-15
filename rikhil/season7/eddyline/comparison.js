// Eddyline interleaves conditions and opponents within each repetition.
// Reassemble paired cells without renumbering the simulator seeds.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {Zenith,HeliosPress,variants,familiar,modes} from './setup.js'

const load=k=>read('season7/eddyline/'+k+'.json')
const schedules={
  primary:[2009340000,40,familiar],transfer:[2009350000,8,variants],
  helios:[2009360000,25,familiar],ablate:[2009370000,15,familiar]
}

function valid(row){
  assert.equal(row.length,3)
  const [result,ticks,changes]=row
  assert.ok([-1,0,1].includes(result))
  assert.ok(Number.isSafeInteger(ticks)&&ticks>0&&ticks<=1500)
  assert.ok(Number.isSafeInteger(changes)&&changes>=0&&changes<=ticks)
  return {result,ticks}
}

export function comparison(key,packet=load(key)){
  assert.ok(Object.hasOwn(schedules,key))
  const [seed,n,bench]=schedules[key],{rows,arms}=packet
  const model=load('local'),p=model.arms[2]
  assert.equal(model.tree.arm,2)
  const ablate=key==='ablate'
  assert.deepEqual(arms,ablate?[null,p,{...p,inward:0},{...p,lead:0},{...p,end:126},
    {...p,trust:0},model.arms[1]]:[null,model])
  const base=key==='helios'?'HeliosPress':'Zenith'
  const names=[base,'Eddyline',...ablate?['NoCenter','NoLead','Short','NoPilot','Alternative']:[]]
  const players=Object.fromEntries(names.map((name,j)=>[name,arms[j]]))
  const pilot=key==='helios'?HeliosPress:Zenith
  const spec={seed,n,bench,players,conditions:modes,limit:1500,pilot}
  const games=Object.fromEntries(names.map(name=>[name,[]]))
  const enemies=Object.keys(bench),step=enemies.length*modes.length
  assert.equal(rows.length,n*step*2)
  let k=0
  for(const mode of modes)for(const enemy of enemies){
    for(let i=0;i<n;i++)for(const seat of [0,1]){
      const offset=i*step+k
      const {job,out}=rows[2*offset+seat]
      assert.deepEqual(job,{seed:seed+offset,seat,mode,enemy})
      assert.equal(out.length,names.length)
      assert.equal(out[0][2],0)
      for(const [j,name] of names.entries()){
        const {result,ticks}=valid(out[j])
        games[name].push({seed:job.seed,seat,condition:mode,enemy,tank:bench[enemy].build.tank,result,ticks})
      }
    }
    k++
  }
  return {spec,games,step,base}
}

export function ledger(){
  let jobs=0,ticks=0
  function count(row){ticks+=valid(row).ticks;jobs++}
  for(const row of load('probe'))count(row.out)
  for(const k of ['screen',...Array.from({length:16},(_,i)=>'round'+i),'first','credit',...Object.keys(schedules)]){
    const packet=load(k)
    if(Object.hasOwn(schedules,k))comparison(k,packet)
    for(const r of packet.rows){
      assert.equal(r.out.length,packet.arms.length)
      r.out.forEach(count)
    }
  }
  return {jobs,ticks}
}
