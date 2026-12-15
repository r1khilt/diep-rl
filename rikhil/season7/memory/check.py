"""Check JS logits, value, recurrent state and gradients for each ablation."""
import base64
import json
import subprocess
import torch
from model import Pilot, VARIANTS, WIDTH, FEATURES, DIM, OBJECTS

torch.manual_seed(3511)
torch.set_num_threads(2)
x = torch.randn(3,8,WIDTH)
tokens = x[..., FEATURES:].reshape(3,8,OBJECTS,DIM)
tokens[..., 0] = (torch.rand(3,8,OBJECTS)>.5).float()
tokens[0,0,:,0] = 0
tokens[1,0,:,0] = 1
js = """
import {readFileSync} from 'node:fs'
import {compile} from './season7/memory/network.js'
const {net,batch}=JSON.parse(readFileSync(0))
const out=batch.map(sequence=>{
  const act=compile(net)
  return sequence.map(row=>{
    const {logits,value,hidden}=act(Float32Array.from(row))
    return [...logits,value,...hidden]
  })
})
console.log(JSON.stringify(out))
"""
for variant in VARIANTS:
    model = Pilot(variant)
    if model.depth:
        with torch.no_grad():
            model.depth_query.normal_(0,.03)
    logits,value,hidden=model(x)
    if hidden is None:
        hidden=torch.zeros(3,8,model.hidden)
    expected=torch.cat((logits,value[:,:,None],hidden),-1)
    result=subprocess.run(['node','--input-type=module','-e',js],input=json.dumps(
        dict(net=model.export(16), batch=x.tolist())),capture_output=True,check=True,text=True)
    actual=torch.tensor(json.loads(result.stdout))
    error=(actual-expected).abs().max().item()
    torch.testing.assert_close(actual,expected,rtol=1e-5,atol=2e-6)
    (logits.square().sum()+value.square().sum()).backward()
    for name,p in model.named_parameters():
        if p.grad is None or not torch.isfinite(p.grad).all() or p.grad.norm().item()==0:
            raise ValueError(f'Inactive {name} in {variant}')
    print(variant,'max abs difference',error,'all parameters active')
