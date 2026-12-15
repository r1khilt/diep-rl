import {Session} from 'node:inspector/promises'
import {duel} from '../../season6/duel.js'
import {fixture} from './fixture.js'
const session=new Session()
session.connect()
for(const j of fixture(1041000000,5,300))duel(j)
await session.post('Profiler.enable')
await session.post('Profiler.setSamplingInterval',{interval:200})
await session.post('Profiler.start')
const out=fixture(1041001000,20,550).map(duel)
const {profile}=await session.post('Profiler.stop')
session.disconnect()
const rows={},sources={}
for(const {hitCount:n,callFrame:f} of profile.nodes){
  const file=f.url.split('/').slice(-2).join('/')
  const name=(f.functionName||'?')+' @ '+file+':'+(f.lineNumber+1)
  rows[name]=(rows[name]||0)+n
  sources[file]=(sources[file]||0)+n
}
console.log(out.reduce((s,x)=>s+x.ticks,0),'ticks',profile.samples.length,'samples')
for(const counts of [sources,rows])for(const [name,n] of Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,35)){
  console.log((n*100/profile.samples.length).toFixed(2)+'%',name)
}
