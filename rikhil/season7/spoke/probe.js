import {Variable} from '../sirocco/extension.js'
import {game} from './game.js'
import {opening} from '../wild/field.js'
for(const id of [5,39,20,40,41,4,3,8]){
 const rows=[],seen=new Set()
 const take=f=>{
  const enemy=f.entities.filter(q=>q.color===15&&q.sides===1)
  const b=enemy.find(q=>q.radius===34)
  for(const q of enemy)seen.add(q.radius)
  if(!b||rows.length>6)return
  const group=enemy.filter(q=>q!==b&&Math.hypot(q.x-b.x,q.y-b.y)<115)
  if(group.length)rows.push([f.tick,...group.map(q=>[q.radius,q.x-b.x,q.y-b.y].join('/'))].join(' '))
 }
 console.log(id,game(Variable,opening(id,1),{seed:1960000000+id,seat:0,mode:'center'},1500,take),[...seen],rows.join(', '))
}
