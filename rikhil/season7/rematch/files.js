export function archive(kind,label=''){
  if(!/^[a-z]+$/.test(kind)||!/^([a-zA-Z][a-zA-Z0-9-]{0,48})?$/.test(label))throw Error('Invalid run label')
  return 'runs/s7/rematch-'+kind+(label?'-'+label:'')+'.json'
}
