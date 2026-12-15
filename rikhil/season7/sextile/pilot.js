import {read,save} from '../../season6/common.js'
import {run,file,targets} from './games.js'
import {pool} from './select.js'
import {variant,rank} from './search.js'
import {summarize} from './verify.js'
// Independent local pilot screen, deliberately disjoint from the later
// mixed-shard selection and the final evaluation.
if(import.meta.main){
 const players=pool([read(file('search-0'))],read(file('sensitivity')))
 const bench={Rocketeer:targets.Rocketeer,Changed:variant(1770602000)}
 const data=run('pilot',players,bench,1770600000,['jitter','loss','burst','uneven','center','half'],5)
 const ranking=rank(data)
 const report=summarize(data,()=>true,ranking.find(q=>q.id!=='Windrose').id)
 console.log(ranking.map(q=>[q.id,q.score]),report)
 save(file('pilot'),{...data,ranking,report})
}
