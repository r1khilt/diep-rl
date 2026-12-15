// Boot on a private loopback port. Never attach to a human's arena.
import assert from 'node:assert/strict'
import test from 'node:test'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

for(const [id,name,human='Penta Shot',opponent='Spread Shot'] of [['rapid5','Rapid 5'],['arc','Arc'],['dual5','Dual 5','Spread Shot'],
  ['corona','Corona','Spread Shot','Factory'],
  ['eddyline','Eddyline','Factory'],['eddylinejuno','Eddyline Juno','Factory'],
  ['caldera','Caldera','Factory'],['calderarank','Caldera Rank','Auto Trapper'],
  ['calderamirror','Caldera Mirror','Spread Shot'],
  ['calderamemory','Caldera Memory','Auto Trapper'],
  ['overtimefour','Overtime Four','Spread Shot'],['overtimesix','Overtime Six','Spread Shot'],
  ['equinox7','Equinox 7','Factory'],['equinox7mirror','Equinox 7 Mirror','Spread Shot'],
  ['parhelion','Parhelion','Spread Shot'],['parhelionmirror','Parhelion Mirror','Spread Shot'],
  ['vesper','Vesper','Auto Trapper'],['vespercamera','Vesper Camera','Auto Trapper'],
  ['vespercore','Vesper Core','Auto Trapper'],
  ['azimuthlinear','Azimuth Linear','Spread Shot'],['azimuthmirror','Azimuth Mirror','Spread Shot'],
  ['azimuth','Azimuth','Spread Shot'],
  ['juno','Juno','Spread Shot'],['junolate','Juno Late','Auto Trapper'],
  ['corvus','Corvus'],
  ['junolinear','Juno Linear','Gunner Trapper'],['junohidden','Juno Hidden','Gunner Trapper'],
  ['cinderlearn','Cinder Learn','Gunner Trapper'],['cinderfull','Cinder Full','Gunner Trapper'],
  ['zenith','Zenith','Spread Shot'],['zenithfive','Zenith Five','Spread Shot'],
  ['briar','Briar','Tri-Trapper'],['briartrack','Briar Track','Auto Trapper'],
  ['vortex','Vortex'],['petrel','Petrel'],['cirrus','Cirrus'],['monsoon','Monsoon'],['exact','Exact'],
  ['lagoon','Lagoon'],['one','One'],['auriga','Auriga'],['auriga5','Auriga 5'],
  ['simple','Simple'],['lumen','Lumen'],['lumen5','Lumen 5'],['strand','Strand'],
  ['kepler5','Kepler 5'],['layer5','Layer 5'],['lunar8','Lunar 8'],['lumen8','Lumen 8'],
  ['pulsarguard','Pulsar Guard','Spread Shot'],['pulsar','Pulsar','Spread Shot'],['vega5','Vega 5'],['vegawide8','Vega Wide 8'],
  ['aster5','Aster 5'],['aster8','Aster 8'],['asteraim8','Aster Aim 8'],
  ['helios','Helios','Spread Shot'],['heliosfive','Helios Five','Spread Shot'],
  ['heliospress','Helios Press','Spread Shot'],['heliostree','Helios Tree'],
  ['bearing','Bearing','Spread Shot'],['ternion','Ternion Learned','Spread Shot'],
  ['guardfast','Guard vs Five','Spread Shot'],['quasar','Quasar','Spread Shot'],
  ['quasarfast','Quasar vs Five','Spread Shot'],['quasarpress','Quasar Press','Spread Shot'],
  ['lyra','Lyra'],['lyrablend','Lyra Blend'],['shield8','Shield 8'],['solis8','Solis 8']])
test(name+' boots a level-45 round and sends camera updates in its own lobby',{timeout:45000},async()=>{
  const cwd=fileURLToPath(new URL('../',import.meta.url))
  const src=readFileSync(new URL('../diepcustom/src/config.ts',import.meta.url),'utf8')
  const build=src.match(/buildHash: string = "([a-f0-9]+)"/)?.[1]
  assert.ok(build)
  const server=spawn(process.execPath,['--v8-pool-size=1','--single-threaded-gc','arena/server.js'],{
    cwd,env:{...process.env,PORT:'0'},stdio:['ignore','pipe','pipe']})
  const signal=AbortSignal.timeout(30000)
  const chunks=[]
  server.stderr.on('data',b=>chunks.push(b))
  let ws
  const errors=()=>Buffer.concat(chunks).toString()
  try{
    let output='',url
    while(!url){
      const [buf]=await Promise.race([once(server.stdout,'data',{signal}),
        once(server,'exit',{signal}).then(()=>{throw Error(errors())})])
      output+=buf
      url=output.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0]
    }
    server.stdout.resume()
    const bots=await fetch(url+'/api/servers',{signal}).then(q=>q.json())
    assert.equal(bots[0].gamemode,'haven2')
    assert.equal(bots.filter(b=>b.gamemode===id&&b.name===name).length,1)
    ws=new WebSocket(url.replace('http:','ws:')+'/'+id)
    ws.binaryType='arraybuffer'
    const round=new Promise((resolve,reject)=>{
      let started=false,frames=0
      ws.addEventListener('open',()=>ws.send(Buffer.from('\x00'+build+'\x00\x00')))
      ws.addEventListener('message',e=>{
        const b=Buffer.from(e.data)
        if(b[0]===7)ws.send(Buffer.from('\x02Test\x00'))
        if(b[0]===3&&b.includes('Round 1 · '+name+' · '+human+' vs '+opponent))started=true
        if(started&&[0,2].includes(b[0])&&++frames===(['dual5','petrel','cirrus','exact','monsoon','lagoon','lumen5','auriga5','shield8','solis8','kepler5'].includes(id)?64:8))resolve()
      })
      ws.addEventListener('close',()=>reject(Error('Arena closed early. '+errors())))
      ws.addEventListener('error',()=>reject(Error('Arena socket error. '+errors())))
      signal.addEventListener('abort',()=>reject(Error('No live round. '+errors())),{once:true})
    })
    await round
    const closed=once(ws,'close',{signal})
    ws.close()
    await closed
    assert.doesNotMatch(errors(),/bot error|Uncaught|Exception/)
  }finally{
    ws?.close()
    if(server.exitCode===null&&server.signalCode===null){
      const exit=once(server,'exit')
      server.kill()
      await exit
    }
  }
})
