import {initial,references,prototypes,threats,dev,hashes} from './field.js'
import {inspect,matrix,normalized,robust,best,uniform} from './solver.js'
import {load,file,run} from './run.js'
import {responses} from '../exploiters/equilibrium.js'
import {save} from '../../season6/common.js'
export const subset=(group,names)=>Object.fromEntries(names.map(k=>[k,group[k]]))
export function focus(first){
 const {rank}=inspect(first)
 // Keep six high mass threats plus the strongest remaining responses
 // against the constrained equilibrium. Include two outsiders.
 const top=rank.slice(0,6),rest=rank.slice(6).sort((a,b)=>b.reply-a.reply)
 return [...top,...rest.slice(0,2)].map(q=>q.id)
}
export function responseSpec(first){
 const bench={...subset(initial,focus(first)),Line9:threats.Line9,Kitehawk:threats.Kitehawk}
 const players={...references,Stout:initial.Stout,...prototypes}
 return [players,bench,2070020000,dev,1]
}
export function pick(first,screen){
 const {rank}=inspect(first)
 const {rows,cols,A}=matrix(screen)
 const prior=normalized(cols.map(k=>.5/cols.length+.5*(rank.find(q=>q.id===k)?.weight??0)))
 const score=responses(A,prior)
 const order=rows.map((id,i)=>({id,score:score[i]})).sort((a,b)=>b.score-a.score)
 const newBuilds=order.filter(q=>Object.hasOwn(prototypes,q.id)).slice(0,2).map(q=>q.id)
 const challengers=rank.filter(q=>!Object.hasOwn(references,q.id)&&q.id!=='Stout').slice(0,2).map(q=>q.id)
 const players={...references,Stout:initial.Stout,...subset(initial,challengers),...subset(prototypes,newBuilds)}
 return {order,prior,newBuilds,challengers,players}
}
export function leagueSpec(first,screen){
 const {players}=pick(first,screen)
 return [players,{...references,...threats},2070030000,dev,2]
}
export function freeze(first,screen,league){
 const {newBuilds,challengers,order,prior:training,players}=pick(first,screen)
 const {rows,cols,A}=matrix(league)
 // Half of the prior is a uniform choice of reference pilots. The rest
 // covers the training specialists, regardless of equilibrium support.
 const prior=cols.map(k=>Object.hasOwn(references,k)?.5/4:.5/(cols.length-4))
 const expected=responses(A,prior)
 const single=rows[best(expected)]
 const strategy=robust(A,prior)
 const pure=robust(A,prior,0)
 const equal=uniform(rows.length)
 const rules={Robust:strategy.weights,Maximin:pure.weights,Uniform:equal}
 for(const k of new Set([single,...Object.keys(references),...newBuilds]))rules[k]=rows.map(q=>+(q===k))
 return {newBuilds,challengers,order,training,hashes:hashes(players),rows,cols,A,prior,expected,single,strategy,pure,rules}
}
if(import.meta.main){
 const first=load('first')
 save(file('initial'),inspect(first))
 const screen=run('screen',...responseSpec(first))
 console.log(pick(first,screen).order)
 const league=run('league',...leagueSpec(first,screen))
 const policy=freeze(first,screen,league)
 save(file('policy'),policy)
 console.log(policy.rows,policy.single,policy.strategy)
}
