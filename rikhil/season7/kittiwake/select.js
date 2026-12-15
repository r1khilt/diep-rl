import {save} from '../../season6/common.js'
import {tree,options,targets,run} from './screen.js'
import {file,mutate} from './game.js'
const enemies=mutate(targets,2142060000,2)
const routes={}
for(const [i,k] of ['burst','sampled'].entries()){
 const test=['P0',i?'P3':'P4']
 const arms={Rapid5:null,...Object.fromEntries(test.map(id=>[id,{tree,rule:options[id]}]))}
 const results=run('select-'+k,arms,2142070000+1000*i,4,enemies,[k])[k]
 const top=test.sort((a,b)=>results[b].points-results[a].points)[0]
 routes[k]=options[top]
}
save(file('model'),{tree,routes})
