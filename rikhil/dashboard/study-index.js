// One static index and one file per research family. A deep link needs
// only the selected page. The requested ID is never used as a filename.
export function checkIndex(index){
  if(index?.format!==1||!index.studies||!Object.keys(index.studies).length)throw Error('Invalid study index')
  for(const [id,{title,page,hash}] of Object.entries(index.studies)){
    if(!/^[a-zA-Z0-9]+$/.test(id)||!title||!/^[a-z0-9-]+$/.test(page)||
        !/^[a-f0-9]{64}$/.test(hash)||!Object.hasOwn(index.pages,page)||
        !/^[a-f0-9]{64}$/.test(index.pages[page]))throw Error('Invalid study entry')
  }
  return index
}
export function entry(meta,rows,id){
  const study=Object.hasOwn(rows,id)&&rows[id]
  if(!study||study.hash!==meta.hash||study.title!==meta.title||!Array.isArray(study.cells)||
      study.family.replaceAll('/','-')!==meta.page)throw Error('Paired results changed')
  return study
}
export function picker(index,fetchPage){
  const pages=new Map()
  let ticket=0
  checkIndex(index)
  return async id=>{
    const current=++ticket
    if(!Object.hasOwn(index.studies,id))throw Error('Unknown study')
    const meta=index.studies[id],key=meta.page
    if(!pages.has(key)){
      const req=Promise.resolve().then(()=>fetchPage('study-pages/'+key+'.json?v='+index.pages[key]))
      pages.set(key,req)
    }
    const task=pages.get(key)
    try{
      const result=entry(meta,await task,id)
      if(ticket===current)return result
    }catch(e){
      if(pages.get(key)===task)pages.delete(key)
      if(ticket===current)throw e
    }
  }
}
