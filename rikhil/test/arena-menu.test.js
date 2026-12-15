import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {spawn} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {directory,gameRoute,withMenu,quick} from '../arena/menu.js'

test('A direct room only exposes its own game mode and the quick menu keeps the default',()=>{
  const defs=[...quick,'another'].map(k=>[k,k,()=>{throw Error('Unexpected model load')},'Description'])
  const roster=directory(defs)
  assert.throws(()=>directory(defs.slice(1)))
  assert.throws(()=>directory([...defs,defs[0]]))
  assert.throws(()=>directory([...defs,['../a']]))
  assert.deepEqual(gameRoute('/play/api/servers',roster).list.map(q=>q.gamemode),quick)
  assert.deepEqual(gameRoute('/play/another/api/servers',roster),{list:[{gamemode:'another',name:'another'}]})
  for(const base of ['/play/','/play/another/']){
    for(const suffix of ['','api/','api/commands','api/tanks','dma.js','config.js','input.js','loader.js'])
      assert.deepEqual(gameRoute(base+suffix,roster),{path:'/'+suffix})
  }
  for(const bad of ['/play/nope/','/play/another/../api/','/play//api/servers','/play/another/weights.json','/bots/'])
    assert.equal(gameRoute(bad,roster),null)
  assert.throws(()=>withMenu('<body>',5))
  assert.match(withMenu('<body></body>',5),/All 5 bots/)
})

test('Catalog links preserve the pinned client and keep each room selectable', {timeout:30000},async()=>{
  const srv=spawn(process.execPath,['--v8-pool-size=1','--single-threaded-gc','arena/server.js'],
    {cwd:new URL('../',import.meta.url),env:{...process.env,PORT:'0'},stdio:['ignore','pipe','inherit']})
  const signal=AbortSignal.timeout(20000)
  try{
    let origin,log=''
    while(!origin){
      const [chunk]=await Promise.race([once(srv.stdout,'data',{signal}),
        once(srv,'exit',{signal}).then(()=>{throw Error('Arena exited before listening')})])
      log+=chunk
      origin=log.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0]
    }
    srv.stdout.resume()
    const request=path=>fetch(origin+path,{signal})
    const load=async(path,mime)=>{
      const r=await request(path)
      assert.equal(r.status,200,path)
      assert.ok(r.headers.get('content-type').includes(mime))
      return r.text()
    }
    const json=async path=>JSON.parse(await load(path,'application/json'))
    const publicList=await json('/api/servers'),catalog=await json('/api/opponents')
    assert.equal(catalog.find(row=>row.id==='corona').human,'Spread Shot')
    assert.equal(catalog.find(row=>row.id==='briar').human,'Tri-Trapper')
    assert.equal(catalog.find(row=>row.id==='briartrack').human,'Auto Trapper')
    assert.deepEqual(catalog.map(r=>({gamemode:r.id,name:r.name})),publicList)
    assert.deepEqual((await json('/play/api/servers')).map(r=>r.gamemode),quick)
    assert.equal(new URL((await request('/')).url).pathname,'/play/')
    assert.match(await load('/bots','text/html'),/id="find"/)
    assert.match(await load('/bots/choose.js','application/javascript'),/api\/opponents/)
    assert.match(await load('/bots/menu.css','text/css'),/\.roster/)
    for(const {id,name} of catalog){
      const base='/play/'+id+'/'
      assert.deepEqual(await json(base+'api/servers'),[{gamemode:id,name}])
    }
    for(const path of ['/play/','/play/vega5/']){
      assert.match(await load(path,'text/html'),/id="pilot-list"/)
      for(const file of ['input','config','dma','loader'])
        assert.equal(await load(path+file+'.js','application/javascript'),readFileSync(new URL('../diepcustom/client/'+file+'.js',import.meta.url),'utf8'))
      for(const part of ['colors','commands','tanks','achievements'])
        assert.deepEqual(await json(path+'api/'+part),await json('/api/'+part))
    }
    for(const path of ['/play/no-such-bot/','/play/no-such-bot/api/servers','/bots/server.js','/play/lyra/arena.js'])
      assert.equal((await request(path)).status,404)
  }finally{
    if(srv.exitCode===null&&srv.signalCode===null){
      const done=once(srv,'exit')
      srv.kill()
      await done
    }
  }
})
