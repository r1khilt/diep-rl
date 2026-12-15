// This preparation step is local. Workers receive a single self-contained
// JSON object, with no paths to personal runs or third-party checkpoints.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {relative} from 'node:path'
import {build as bundle} from '../../diepcustom/node_modules/esbuild/lib/main.js'
import {read} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {build,legal,preset,types} from '../builds.js'
import {field,raid} from '../nettle/recipe.js'
import {opening,familyOf} from '../wild/field.js'
import {runtime} from './runtime.js'
import {buildKey,defaults,digest,links,modes,verifyDesign} from './protocol.js'

const root=new URL('../../',import.meta.url)
export function model(x){
  if(typeof x!=='string')return x
  assert.match(x,/^(models|season7|runs\/s7)\/[a-zA-Z0-9_/-]+\.json$/)
  assert.doesNotMatch(x,/population|blind|final/i,'Excluded study path')
  return read(x)
}
// Closed list of prior development records. Never enumerate directories:
// sibling studies can contain protected populations or blind outcomes.
export const knownSources=[
  ...['apex','atlas','bolt','breach','dance','echo','kestrel','lake','maple','oracle','orbit',
    'pioneer','pioneer-arm64','prism','pulse','rally','sieve','snow','summit','talon','tempest',
    'tidal'].map(id=>'models/'+id+'.json'),
  ...['recipes/atlas','recipes/elite','recipes/memory','recipes/oracle','recipes/pioneer',
    'clash/selected','citadel/adaptive','citadel/local','quay/balanced','quay/local',
    'formation/local','typhoon/sail','flock/local','duelist/local','duelist/shadow','duelist/surge',
    'ripple/helm','swell/ribbon','phase/cover','wild/gale',
    'wild/guard/sweep','exploiters/brace','exploiters/snare','vtrace/local','vtrace/cross',
    'parallax/local','contrast/local','chorus/local'].map(id=>'season7/'+id+'.json')
]
export function standard(){
  return {
    Helm:'season7/ripple/helm.json',Cover:'season7/phase/cover.json',Duelist:'season7/duelist/local.json',
    Sparrow:read('season7/recipes/elite.json').bench.Sparrow,
    Formation:'season7/formation/local.json',QuayBalanced:'season7/quay/balanced.json',
    Gale:'season7/wild/gale.json',Rapid:opening(54,2),Maple:'models/maple.json',Atlas:'models/atlas.json',
    Snare:'season7/exploiters/snare.json',Orbit:'models/orbit.json'
  }
}
export function catalog(others){
  const out=new Set()
  function visit(q){
    if(!q||typeof q!=='object')return
    if(legal.includes(q.tank)&&Array.isArray(q.stats)&&q.stats.length===8)out.add(buildKey(q))
    for(const v of Object.values(q))if(v&&typeof v==='object')visit(v)
  }
  for(const name of knownSources)visit(model(name))
  visit([field(),raid(),others])
  for(const id of legal){
    visit(preset(id))
    if(familyOf(id))for(let i=0;i<3;i++)visit(opening(id,i))
  }
  return [...out].sort()
}
function variant(id,quick,blocked){
  const melee=[36,38,51].includes(id),auto=id===50
  const base=melee?(quick?[10,0,0,0,0,9,10,4]:[8,0,0,0,0,10,10,5]):
    auto?(quick?[9,6,6,5,2,2,3,0]:[6,5,6,5,1,3,6,1]):
    quick?[7,6,7,6,6,0,1,0]:[3,6,7,6,5,2,4,0]
  const list=[]
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
    if(i===j)continue
    const stats=base.slice()
    stats[i]--;stats[j]++
    if(stats.some((v,k)=>v<0||v>types[id].stats[k].max))continue
    if(quick?stats[0]<base[0]:stats[0]>base[0]||stats[6]<base[6])continue
    const b=build(id,stats)
    if(!blocked.has(buildKey(b)))list.push(b)
  }
  list.sort((a,b)=>digest(a).localeCompare(digest(b)))
  assert.ok(list.length,'No fresh build available for '+id)
  const selected=list[0]
  blocked.add(buildKey(selected))
  const pilot=auto?{gap:quick?95:175,drive:2.7,chase:1.6}:melee?{orbit:quick ? .1 : .45}:
    quick?{orbit:1.1,switch:37,margin:16}:{orbit:.6,switch:58,margin:22,avoid:3}
  return {id:'Field'+id+(quick?'Fast':'Guard'),policy:{build:selected,pilot}}
}
async function sources(){
  const {metafile}=await bundle({absWorkingDir:fileURLToPath(root),entryPoints:['season7/final/run.js'],
    platform:'node',bundle:true,format:'esm',write:false,metafile:true,
    plugins:[{name:'code-only',setup(api){
      // Evaluate the dependency within this checkout. A parent directory
      // can itself be named "runs", as in an isolated release build.
      api.onLoad({filter:/.*/},({path})=>{
        const local=relative(fileURLToPath(root),path).replaceAll('\\','/')
        if(!local.endsWith('.js')||/(^|\/)(\.\.|runs|population|blind)\//i.test(local))
          throw Error('Excluded dependency')
      })
    }}]})
  const paths=new Set(Object.keys(metafile.inputs))
  paths.delete('sim/engine.js')
  paths.add('diepcustom/src/Const/TankDefinitions.json')
  return runtime([...paths].sort())
}
export async function design(options={},smoke=false){
  for(const k of Object.keys(options))
    assert.ok(['players','roster','remove','add','prior','repeat','parts','first'].includes(k),'Unknown option '+k)
  const expand=rows=>Object.entries(rows).map(([id,p])=>({id,policy:model(p)}))
  const players=expand(options.players??{Tidal:'models/tidal.json',Kestrel:'models/kestrel.json'})
  const rivals={...(options.roster??standard())}
  for(const id of options.remove??[]){assert.ok(Object.hasOwn(rivals,id));delete rivals[id]}
  const roster=expand({...rivals,...options.add})
  const prior=(options.prior??[]).map(x=>{
    if(typeof x==='string')assert.match(x,/^(models|season7)\//)
    return model(x)
  })
  const excluded=catalog([players,roster,...prior])
  const blocked=new Set(excluded)
  const breadth=legal.flatMap(id=>[variant(id,true,blocked),variant(id,false,blocked)])
  const spec={kind:smoke?'smoke':'final',version:1,limit:smoke?144:1500,players,roster,breadth,excluded,
    modes,links,parts:options.parts??(smoke?2:14),runtime:await sources(),
    repeat:smoke?{breadth:1,competitive:1,timing:1}:{...defaults,...options.repeat},
    first:smoke?983000000:options.first??null}
  verifyDesign(spec,true)
  // Compile policies without generating any camera frames or openings.
  for(const {policy} of [...players,...roster,...breadth]){
    const before=digest(policy)
    assert.equal(typeof createAgent(policy,3000),'function')
    assert.equal(digest(policy),before)
  }
  return spec
}
export function freeze(spec){
  verifyDesign(spec)
  return {spec,hash:digest(spec)}
}
export function preview(spec){
  const show=({id,policy})=>({id,tank:types[policy.build.tank].name,hash:digest(policy)})
  return {kind:spec.kind,players:spec.players.map(show),roster:spec.roster.map(show),
    excluded:spec.excluded.length,fresh:spec.breadth.length,runtime:spec.runtime.digest,...verifyDesign(spec,true)}
}
if(import.meta.main){
  const [mode,file,output]=process.argv.slice(2)
  assert.ok(['--check','--lock','--smoke'].includes(mode))
  const opts=!file||file==='-'?{}:JSON.parse(readFileSync(file))
  const spec=await design(opts,mode==='--smoke')
  console.log(JSON.stringify(preview(spec),null,2))
  if(mode!=='--check'){
    const lock=freeze(spec)
    writeFileSync(output,JSON.stringify(lock),{flag:'wx'})
    console.log('Lock SHA-256',lock.hash)
  }
}
