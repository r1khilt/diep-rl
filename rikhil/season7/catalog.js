import assert from 'node:assert/strict'
import {digest} from './matched.js'
import {read,save} from '../season6/common.js'
import {checkIndex,entry} from '../dashboard/study-index.js'

export function split(studies){
  const files={},index={format:1,studies:{},pages:{}}
  for(const [id,row] of Object.entries(studies)){
    const {family,title,hash}=row,page=family.replaceAll('/','-')
    assert.match(page,/^[a-z0-9-]+$/)
    assert.ok(!Object.hasOwn(Object.prototype,page))
    index.studies[id]={title,page,hash}
    const file=files[page]??={}
    file[id]=row
  }
  for(const [key,data] of Object.entries(files))index.pages[key]=digest(data)
  return {index:checkIndex(index),files}
}
export function publishStudies(studies){
  const {index,files}=split(studies)
  for(const [name,value] of Object.entries(files))save('dashboard/study-pages/'+name+'.json',value)
  save('dashboard/studies.json',index)
}
export function readStudies(load=read){
  const index=checkIndex(load('dashboard/studies.json')),cache=new Map(),all={}
  for(const [id,meta] of Object.entries(index.studies)){
    const page=meta.page
    if(!cache.has(page)){
      const data=load('dashboard/study-pages/'+page+'.json')
      assert.equal(digest(data),index.pages[page])
      for(const name of Object.keys(data))assert.equal(index.studies[name].page,page)
      cache.set(page,data)
    }
    all[id]=entry(meta,cache.get(page),id)
  }
  assert.equal(cache.size,Object.keys(index.pages).length)
  return all
}
