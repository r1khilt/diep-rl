// Compute static dependencies with esbuild. Keep policy files and the offline
// simulator only. No repository metadata, local job logs or environment files.
import fs from 'node:fs'
import path from 'node:path'
import {build} from '../../diepcustom/node_modules/esbuild/lib/main.js'
import {offlineSource} from '../../sim/engine.js'
import {separate} from './isolated.js'

const [folder='cloud-demo',entries='search',...inputs]=process.argv.slice(2)
const entry=entries.split(',')
if(!/^cloud[0-9a-z_-]+$/.test(folder)||!entry.every(e=>/^[a-z0-9]+(\/[a-z0-9-]+)?$/.test(e)))
  throw Error('Invalid package name or entry')
const dest='runs/s7/'+folder+'/'
if(fs.existsSync(dest))throw Error('Use a fresh package folder')
function check(file){
  if(file.startsWith('/')||file.split('/').includes('..')||fs.realpathSync(file)!==path.resolve(file))
    throw Error('Invalid dependency: '+file)
  if(/dsk-[a-f0-9]{16,}|ghp_[a-z0-9]{30,}|-----BEGIN [^\n]*PRIVATE KEY/i.test(fs.readFileSync(file,'utf8')))
    throw Error('Credential-like data in package')
}
for(const input of inputs){
  if(!/^(runs\/s7\/|season7\/(?:recipes|vtrace|student|memory|crush|phase|citadel|wild|transfer|exploiters|harbor|duelist|formation|ripple)\/|models\/)[a-zA-Z0-9_-]+\.json$/.test(input))
    throw Error('Expected a local JSON recipe or policy')
  check(input)
  JSON.parse(fs.readFileSync(input))
}
const python=entry.includes('memory/train')
const isolated=process.env.S7_STANDALONE==='1'?separate(
  (process.env.S7_SKIP||'').split(',').filter(Boolean)):null
const {metafile}=await build({
  entryPoints:['season4/pool.js',...entry.map(e=>'season7/'+(e==='memory/train'?'memory/rollout':e)+'.js')],
  plugins:isolated?[isolated.plugin]:[],
  outdir:dest,platform:'node',bundle:true,format:'esm',write:false,metafile:true
})
const policies=['tempo','fusion','pivot','vanguard','sentry','captain2','commander','prism','pioneer',
  'orbit','snow','talon','sieve','lake','bolt','dance']
// The CompassAim entry loads both pilots by path, outside the static
// import graph. Include them even for a single held-out shard.
if(entry.includes('compassaim/shard'))policies.push('polar','solstice')
const files=new Set([...Object.keys(metafile.inputs),'diepcustom/src/Const/TankDefinitions.json',
  ...policies.map(x=>'models/'+x+'.json'),...inputs])
if(python)for(const id of ['train','model'])files.add('season7/memory/'+id+'.py')
files.delete('sim/engine.js')
for(const file of files){
  if(isolated&&/(^|\/)(danny|population|gauntlet|riptide|jetty|blind)(\/|$)/i.test(file))
    throw Error('Separate study dependency')
  check(file)
}
for(const file of files){
  fs.mkdirSync(path.dirname(dest+file),{recursive:true})
  if(file===isolated?.registry)fs.writeFileSync(dest+file,isolated.contents)
  else fs.copyFileSync(file,dest+file)
}
fs.mkdirSync(dest+'runs/s7',{recursive:true})
fs.writeFileSync(dest+'package.json','{"type":"module"}')
const src=fs.readFileSync('sim/engine.js','utf8')
if(!src.includes('// Mulberry32'))throw Error('Offline engine format changed')
fs.writeFileSync(dest+'sim/server.cjs',offlineSource)
fs.writeFileSync(dest+'sim/engine.js',`import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import { Script } from 'node:vm'
const localRequire=createRequire(import.meta.url)
const script=new Script(readFileSync(new URL('./server.cjs',import.meta.url),'utf8'),{filename:'offline-server.cjs'})
`+src.slice(src.indexOf('// Mulberry32')))
for(const mod of ['chalk','ansi-styles','supports-color','has-flag','color-convert','color-name'])
  fs.cpSync('diepcustom/node_modules/'+mod,dest+'node_modules/'+mod,{recursive:true})
console.log('Prepared',folder,entries,inputs.length,'inputs')
