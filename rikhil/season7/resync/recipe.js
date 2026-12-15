// Known weakness of the original guard against Skimmer at a fixed delay.
// Train/evaluate only on camera observations. All fields in "profiles"
// belong to the external delivery queue and are never passed to an actor.
import {read,save} from '../../season6/common.js'
import {dev,Summit,players} from '../summit/recipe.js'
import {opening} from '../wild/field.js'
const {Sync}=players
const {Gale,Drift,Rapid}=dev.bench
const {clean,view,fixed,input,combined}=read('season7/transfer/stress-panel.json').profiles
export const basic={Gale,Drift,Rapid}
export const extra={...basic,Slide:opening(54,1),Float:{...Gale,build:{tank:54,stats:[6,7,7,7,6,0,0,0]}}}
const adapt=q=>({...Summit,guard:{...Summit.guard,resync:q}})
export const options={Sync,Summit,Reset:adapt({}),Stay:adapt({disable:true}),
  Center:adapt({self:0}),Long:adapt({extra:1}),Short:adapt({extra:-1}),
  Flat:adapt({self:0,extra:-1}),Wide:adapt({gap:310,margin:24,lead:.42})}
export const {Reset,Center}=options
export const Adaptive=adapt({long:{self:0}})
export const initial={seed:959600000,count:3,limit:1500,conditions:['standard','danny'],
  profiles:{view,fixed},players:options,bench:basic}
export const verify={seed:959610000,count:12,limit:1500,conditions:['standard','danny'],
  profiles:{clean,view,input,fixed,combined,sampled:{stride:2,inputTicks:2}},bench:extra}
if(import.meta.main){
  save('runs/s7/transfer7-resync-in.json',initial)
  if(process.argv[2]){
    if(process.argv[2]!=='confirm')throw Error('Expected confirm')
    save('runs/s7/transfer7-resync-test-in.json',{...verify,players:{Sync,Summit,Reset,Center,Adaptive}})
  }
}
