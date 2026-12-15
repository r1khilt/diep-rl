// Compare new candidates to Dance on the original development schedule.
// Only completed players enter the published table.
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {read,save,count} from '../season6/common.js'
import {types} from './builds.js'
import {interval} from './stats.js'
import {film} from './film.js'
import {Rook,Kestrel} from './nettle/recipe.js'

const elite=read('season7/recipes/elite.json')
const {modes,bench}=elite
const rivals=Object.keys(bench)
const load=k=>read('models/'+k+'.json')
export const players={Kestrel,Sync:{...Kestrel,transfer:{...Kestrel.transfer,latency:{self:0}}},Rook,
  Snare:read('season7/exploiters/snare.json'),Atlas:load('atlas'),Maple:load('maple'),Pulse:load('pulse')}
export const seed=63710000,n=16,limit=1500
const validate=(r,id)=>{
  assert.deepEqual([r.seed,r.n,r.limit],[seed,n,limit])
  const rows=r.rows.filter(row=>row.id===id)
  assert.equal(rows.length,modes.length*rivals.length)
  const games=[]
  for(const [i,row] of rows.entries()){
    const j=Math.floor(i/rivals.length)
    assert.equal(row.m,modes[j])
    assert.equal(row.enemy,rivals[i%rivals.length])
    assert.equal(row.rows.length,n*2)
    for(const [k,g] of row.rows.entries()){
      assert.equal(g.seed,seed+10000*j+(k>>1))
      assert.equal(g.seat,k%2)
      assert.equal(g.condition,modes[j])
      games.push({...g,enemy:row.enemy})
    }
  }
  return games
}
export function prepare(){
  save('runs/s7/crest-in.json',{...elite,players,detail:true})
  save('runs/s7/crest-away-in.json',{roster:players,seed:74200000,per:22,versus:100})
}
export function report(){
  const extra=read('runs/s7/crest.json'),early=read('runs/s7/climb.json')
  assert.deepEqual(read('runs/s7/crest-in.json'),{...elite,players,detail:true})
  const native=existsSync('runs/s7/crest-away.json')?read('runs/s7/crest-away.json'):null
  if(native){
    assert.deepEqual(read('runs/s7/crest-away-in.json'),{roster:players,seed:74200000,per:22,versus:100})
    assert.deepEqual([native.seed,native.per,native.versus,native.delay,native.settle],[74200000,22,100,2,false])
  }
  const reference=validate(early,'dance')
  const reports={}
  for(const [id,model] of Object.entries(players)){
    if(!extra.rows.some(r=>r.id===id))continue
    const g=validate(extra,id),{w,l,d}=count(g),records=[]
    for(const mode of modes)for(const enemy of rivals){
      const r=count(g.filter(x=>x.enemy===enemy&&x.condition===mode))
      records.push([enemy,mode,r.w,r.l,r.d])
    }
    const row=native?.results[id]
    let away
    if(row){
      assert.equal(row.total.games,1298)
      assert.equal(row.head.games,100)
      away={mean:row.w,head:row.head,total:row.total,weak:row.by.map(r=>[types[r.tank].name,r.w,r.l,r.d])
        .sort((a,b)=>a[1]/(a[1]+a[2]+a[3])-b[1]/(b[1]+b[2]+b[3])).slice(0,3)}
    }
    reports[id]={w,l,d,score:interval(g),vsDance:interval(g,reference),build:model.build.stats.toReversed(),
      tank:types[model.build.tank].name,records,away}
  }
  const thorns=read('runs/s7/thorns.json')
  const clips=[
    ...film({...players,...bench},extra.rows,[
      ['Kestrel','Bastion','arena',1],['Kestrel','Sparrow','lag',1],
      ['Kestrel','Sparrow','lag',-1],['Kestrel','Sparrow','standard',0]]),
    ...film(players,thorns.rows,[['Rook','Snare','standard',-1],['Kestrel','Snare','standard',1]])]
  save('dashboard/s7-crest.json',{seed,n,limit,modes,rivals,reports,clips})
  console.log('Verified',Object.keys(reports).length,'pilots and',clips.length,'replays')
}
if(import.meta.main){
  if(process.argv[2]==='prepare')prepare()
  else report()
}
