// Descriptive results only. Later actions and overlap between windows affect the estimates.
import {read,save} from './common.js'
const cells={}
for(let b=0;b<48;b++){
 const rows=read('runs/horizon/'+b+'.json')
 for(const [i,row] of rows.entries()){
  if(i%5<2)continue // Only games against Tempo
  const moves=row.decisions
  for(const [j,d] of moves.entries()){
   const band=d.x[0]>430?'far':d.x[20]>.85?'wall':'open'
   const later=moves[j+3]||row
   const k=band+' '+d.a
   const cell=cells[k]??={n:0,net:0}
   cell.n++
   cell.net+=(d.hp[1]-later.hp[1])-(d.hp[0]-later.hp[0])
  }
 }
}
for(const cell of Object.values(cells))cell.net/=cell.n
save('dashboard/s6-windows.json',cells)
