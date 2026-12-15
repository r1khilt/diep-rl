import {save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {audit,inspect} from '../tandem/data.js'
import {config,tag} from './recipe.js'
import {offers} from './index.js'

export const source={config,tag,names:['Never',...Array.from({length:offers},(_,i)=>'Take'+(i+1))]}
export const manifest=stage=>'runs/s7/relay-'+stage+'-manifest.json'
if(import.meta.main){
  const stage=process.argv[2]
  const m=inspect(stage,source)
  const counts=audit(stage,m,source)
  save(manifest(stage),m)
  console.log(digest(m),counts,m.scores,m.upper)
}
