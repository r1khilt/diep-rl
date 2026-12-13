import {readFileSync,writeFileSync,renameSync,mkdirSync} from 'node:fs'
export const file=name=>new URL('../'+name,import.meta.url)
export const read=name=>JSON.parse(readFileSync(file(name)))
export const save=(name,value)=>{
  const where=file(name)
  mkdirSync(new URL('.',where),{recursive:true})
  const temp=file(name+'.'+process.pid+'.tmp')
  writeFileSync(temp, JSON.stringify(value))
  renameSync(temp,where)
}
export const fixed=Object.fromEntries(['Vanguard','Captain2','Commander','Sentry'].map(name=>[name,read('models/'+name.toLowerCase()+'.json')]))
export const count=rows=>({
  games:rows.length,w:rows.filter(g=>g.result>0).length,l:rows.filter(g=>g.result<0).length,
  d:rows.filter(g=>!g.result).length,timeouts:rows.filter(g=>g.timeout).length,
  ticks:rows.reduce((s,g)=>s+g.ticks,0)
})
export function report(stage,usage,extra={}) {
  save('dashboard/s6-live.json',{stage,updated:Date.now(),...usage,...extra})
}
