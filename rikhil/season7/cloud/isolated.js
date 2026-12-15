// Preserve the deployed order and implementation of every controller in
// this study. The local arena can also load a separate study's entrants.
import assert from 'node:assert/strict'
import fs from 'node:fs'
const unrelated=['jetty','riptide']
export function isolate(src,skip=[]){
  const omit=[...unrelated,...skip]
  for(const key of omit){
    assert.match(key,/^[a-z]+$/)
    const header=src.split('\n').filter(q=>q.startsWith('import ')&&q.includes('/'+key+'/'))
    const trigger='  if (weights.'+key+') {'
    const start=src.indexOf(trigger)
    if(!header.length&&start<0)continue
    assert.equal(header.length,1)
    assert.ok(start>0)
    const end=src.indexOf('\n  }\n',start)
    assert.ok(end>0&&end-start<220)
    src=(src.slice(0,start)+src.slice(end+5)).replace(header[0]+'\n','')
    assert.ok(!src.includes('weights.'+key)&&!src.includes('/'+key+'/'))
  }
  assert.ok(src.includes('export function createAgent('))
  return src
}
export function separate(skip=[]){
  const registry='season4/agents.js'
  const contents=isolate(fs.readFileSync(registry,'utf8'),skip)
  const plugin={name:'standalone-registry',setup(build){
    build.onLoad({filter:/[/]season4[/]agents[.]js$/},()=>({contents,loader:'js'}))
  }}
  return {plugin,registry,contents}
}
