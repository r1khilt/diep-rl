// Default replay reads only public ledgers. --pack verifies original run files
// and emits a sanitized ledger. Neither mode executes any secondary games.
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {file,read} from '../../season6/common.js'
import {compact} from './ledger.js'
import {historyReport,freshReport,confirmationReport} from './report.js'

export function pack(){
  const hashes={},source={}
  for(const [key,suffix] of Object.entries({fit:'scale',pick:'scale-choice',best:'scale-choice-best',primary:'scale-test',secondary:'native'})){
    const filename='formation-'+suffix+'.json',bytes=readFileSync(file('runs/s7/'+filename))
    hashes[filename]=createHash('sha256').update(bytes).digest('hex')
    source[key]=JSON.parse(bytes)
  }
  const ledger=compact(source)
  historyReport(ledger,source)
  return {hashes,...ledger}
}
export function replay(){
  return {...historyReport(read('season7/garrison/ledger.json')),fresh:freshReport(read('season7/garrison/fresh.json')),
    confirmation:confirmationReport(read('season7/garrison/confirm.json'))}
}
if(import.meta.main){
  if(process.argv.length===2)console.log(JSON.stringify(replay(),null,2))
  else if(process.argv.length===3&&process.argv[2]==='--pack')console.log(JSON.stringify(pack()))
  else throw Error('Usage: node season7/garrison/audit.js [--pack]')
}
