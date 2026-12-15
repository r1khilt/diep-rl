import assert from 'node:assert/strict'
import test from 'node:test'
import {split,readStudies} from '../season7/catalog.js'
import {checkIndex,picker} from '../dashboard/study-index.js'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'

function samples(){
  const row=(family,title)=>({family,title,cells:[{seed:2}],hash:digest(title)})
  const examples={old:row('arc','First'),two:row('gyre','Gyre 2'),three:row('gyre','Gyre 3')}
  return {...split(examples),examples}
}
test('A deep link reads one page and caches other comparisons in the same family',async()=>{
  const {index,files,examples}=samples(),calls=[]
  const select=picker(index,async path=>{
    calls.push(path)
    return files.gyre
  })
  assert.deepEqual(await select('three'),examples.three)
  assert.deepEqual(await select('two'),examples.two)
  assert.deepEqual(calls,['study-pages/gyre.json?v='+index.pages.gyre])
  await assert.rejects(select('constructor'))
  await assert.rejects(select('../../elsewhere'))
  assert.equal(calls.length,1)
  index.studies.old.page='../arc'
  assert.throws(()=>checkIndex(index))
})
test('A delayed response cannot overwrite a newer study and a failed request can be retried',async()=>{
  const {index,files,examples}=samples()
  let finish,attempt=0
  const earlier=new Promise(resolve=>{finish=resolve})
  const select=picker(index,path=>{
    if(path.startsWith('study-pages/arc.'))return earlier
    if(++attempt===1)throw Error('Pending upload')
    if(attempt===2)return {...files.gyre,two:{...files.gyre.two,hash:'stale'}}
    return files.gyre
  })
  const initial=select('old')
  await assert.rejects(select('two'),/Pending upload/)
  await assert.rejects(select('two'),/changed/)
  assert.deepEqual(await select('two'),examples.two)
  finish(files.arc)
  assert.equal(await initial,undefined)
  assert.equal(attempt,3)
})
test('Every published page can be fetched independently and reassembled in display order',async()=>{
  const index=read('dashboard/studies.json'),assembled=readStudies()
  const paths=new Set()
  const select=picker(index,path=>{
    paths.add(path)
    return read('dashboard/'+path.split('?')[0])
  })
  for(const id of Object.keys(index.studies))
    assert.deepEqual(await select(id),assembled[id])
  assert.equal(paths.size,Object.keys(index.pages).length)
  const {index:rebuilt}=split(assembled)
  assert.equal(digest(rebuilt),digest(index))
  assert.throws(()=>readStudies(name=>{
    const value=read(name)
    if(name.includes('/study-pages/'))Object.values(value)[0].cells.pop()
    return value
  }))
})
