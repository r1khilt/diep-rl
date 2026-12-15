// Replay each discrepant full-rate comparison locally. The original Helm
// came from Linux x64 and Ribbon from macOS arm64 in this panel.
import {duel} from '../../season6/duel.js'
import {read,save} from '../../season6/common.js'
import {core,panel,seed,n,limit,rivals} from './recipe.js'
import {Ribbon} from './tidal.js'
import {checked} from '../matched.js'
import {job} from '../league.js'
import assert from 'node:assert/strict'

export function audit(helm,ribbon){
  const same=(a,b)=>a.result===b.result&&a.ticks===b.ticks&&a.hp.every((h,i)=>Math.abs(h-b.hp[i])<1e-5)
  assert.equal(helm.length,ribbon.length)
  const rows=[]
  for(const [i,g] of helm.entries()){
    if(g.condition==='lag'||same(g,ribbon[i]))continue
    const {seed,seat,condition,enemy}=g
    const play=p=>duel({...job(p,rivals[enemy],seed,seat,condition,limit),stride:5})
    const a=play(core.Helm),b=play(Ribbon)
    const brief=({result,ticks,hp})=>({result,ticks,hp})
    rows.push({seed,seat,condition,enemy,original:brief(g),compared:brief(ribbon[i]),
      replay:brief(a),swell:brief(b),sameTrace:JSON.stringify(a.trace)===JSON.stringify(b.trace)})
  }
  return rows
}
if(import.meta.main){
  const load=(id,policy)=>{
    const prefix='runs/s7/clash-'+id.toLowerCase()
    return checked(read(prefix+'.json'),read(prefix+'-in.json'),{...panel({[id]:policy}),seed,n,limit})[id]
  }
  const rows=audit(load('Helm',core.Helm),load('Ribbon',Ribbon))
  save('season7/clash/platform.json',{arch:process.arch,version:process.version,rows})
  for(const g of rows)console.log(g.seed,g.seat,g.enemy,g.condition,g.sameTrace,g.original.ticks,g.replay.ticks,g.swell.ticks)
}
