import {read,save} from '../../season6/common.js'
import {packet,evaluate} from './evaluate.js'
const dir='season7/orbitals/work/'
if(import.meta.main){
  const c=read(dir+'config2.json'),one=read(dir+'fit1.json'),two=read(dir+'fit2.json')
  const spec=packet(c,one,two,1278000000,2,2,1500)
  save(dir+'confirm-in.json',spec)
  await evaluate(spec,dir+'confirm.json')
}
