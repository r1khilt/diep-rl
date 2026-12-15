"""Train on complete episodes, preserving recurrent state and masking padding."""
import argparse
import base64
import json
import math
import os
import re
import subprocess
import sys
import time
from pathlib import Path

import numpy as np
import torch
from model import Pilot, VARIANTS, WIDTH

def sequences(data, spec):
    lengths, frame = data['lengths'], data['frame']
    if frame != WIDTH+4 or not all(lengths):
        raise ValueError('Incompatible sample format')
    packed = np.frombuffer(base64.b64decode(data.pop('binary')), dtype='<f4').reshape(sum(lengths),frame)
    if not np.isfinite(packed).all():
        raise ValueError('Non-finite simulator output')
    block = np.zeros((len(lengths),max(lengths),frame),dtype=np.float32)
    mask = np.arange(max(lengths))[None,:] < np.array(lengths)[:,None]
    block[mask] = packed
    # Reverse-time GAE. Padded suffixes start from a zero terminal value.
    gae = np.zeros(len(lengths), dtype=np.float32)
    last = np.zeros_like(gae)
    gamma, lam = spec.get('gamma',.991), spec.get('lambda',.95)
    values, reward = block[..., -2], block[..., -1]
    for t in reversed(range(max(lengths))):
        v = values[:,t].copy()
        gae = reward[:,t]+gamma*last-v+gamma*lam*gae
        values[:,t], reward[:,t], last = gae, gae+v, v
    keep = values[mask]
    values[mask] = (keep-keep.mean()) / (keep.std()+1e-6)
    return torch.from_numpy(block), torch.from_numpy(mask.astype(np.float32))

def update(model, optimizer, batch, mask, spec, fraction):
    x, labels = batch[..., :WIDTH], batch[..., WIDTH:]
    action, old, adv, target = labels.unbind(-1)
    action = action.long().unsqueeze(-1)
    for group in optimizer.param_groups:
        group['lr'] = spec['rate'] * (1-.8*fraction)
    norm = mask.sum()
    def avg(a):
        return (a*mask).sum()/norm
    for epoch in range(spec['epochs']):
        logits, value, _ = model(x)
        lp = logits.log_softmax(-1)
        logratio = lp.gather(-1,action).squeeze(-1)-old
        ratio = logratio.exp()
        kl = avg(ratio-1-logratio)
        if epoch == 0:
            # Test the actual JS policy used to draw these actions at every update.
            err = (logratio.abs()*mask).max().item()
            if not err < .0008:
                raise ValueError(f'Replayed action log probabilities differ by {err}')
        elif kl.item() > spec.get('max_kl',.045):
            break
        actor = -avg(torch.minimum(ratio*adv, ratio.clamp(.8,1.2)*adv))
        critic = avg((value-target).square())
        entropy = -avg((lp.exp()*lp).sum(-1))
        loss = actor+.38*critic-entropy*spec['entropy']*(1-.8*fraction)
        optimizer.zero_grad(set_to_none=True)
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), .65, error_if_nonfinite=True)
        optimizer.step()
    return dict(entropy=entropy.item(),kl=kl.item(),critic=critic.item(),error=err)

def run(args):
    if not re.fullmatch('[a-z0-9_-]+',args.name):
        raise ValueError('Invalid output name')
    spec = json.loads(Path(args.config).read_text())
    if args.updates:
        spec['updates'] = args.updates
    if args.batch:
        spec['batch'] = args.batch
    torch.set_num_threads(args.threads)
    torch.manual_seed(spec['init'])
    learner = Pilot(args.variant, spec['hidden'], spec['prior'])
    if args.start:
        learner.restore(json.loads(Path(args.start).read_text())['model']['memory'])
    learner.to(args.device)
    optimizer = torch.optim.Adam(learner.parameters(),lr=spec['rate'], eps=1e-5)
    size = sum(p.numel() for p in learner.parameters())
    print('architecture',args.variant,'parameters',size,'device',args.device,'torch',torch.__version__,flush=True)
    base = spec['pilot']
    if isinstance(base,str):
        base = json.loads(Path('models/'+base+'.json').read_text())
    if spec.get('breaker'):
        base['striker']['breaker'] = {}
    def export():
        net = learner.export(spec['stride'])
        if 'scheme' in spec:
            net['scheme'] = spec['scheme']
        return net
    path = Path('runs/s7/'+args.name+'.json')
    path.parent.mkdir(exist_ok=True,parents=True)
    config_path = path.with_suffix('.config.json')
    config_path.write_text(json.dumps(spec,allow_nan=False))
    history, archive = [], []
    decisions = 0
    start = time.monotonic()
    env = dict(os.environ, S4_MAX_WORKERS=str(args.workers))
    with subprocess.Popen(['node','season7/memory/rollout.js',str(config_path)], stdin=subprocess.PIPE,
                          stdout=subprocess.PIPE, text=True, env=env) as pool:
        try:
            for i in range(spec['updates']):
                if Path('runs/s7/STOP').exists():
                    break
                out = dict(update=i,network=export())
                print(json.dumps(out,allow_nan=False,separators=(',',':')),file=pool.stdin,flush=True)
                line = pool.stdout.readline()
                if not line:
                    raise RuntimeError('Simulator process exited early')
                data = json.loads(line)
                batch, mask = sequences(data,spec)
                t0=time.monotonic()
                metrics=update(learner,optimizer,batch.to(args.device),mask.to(args.device),spec,i/spec['updates'])
                metrics['seconds']=time.monotonic()-t0
                decisions += sum(data['lengths'])
                rec,usage=data['record'],data['usage']
                current=i+1
                history.append(dict(update=current,record=rec,**metrics))
                last=current==spec['updates'] or time.monotonic()-start>args.seconds
                keep = current % math.ceil(spec['updates']/4)==0 or last
                if keep or current==1 or current%8==0:
                    model = dict(**base,memory=export())
                    if keep:
                        archive.append(model)
                    result=dict(spec=spec,variant=args.variant,torch=torch.__version__,device=args.device,
                                size=size,usage=usage,history=history,iter=current,archive=archive,
                                model=model,decisions=decisions,ms=round(1000*(time.monotonic()-start)))
                    tmp=path.with_suffix('.tmp')
                    tmp.write_text(json.dumps(result,separators=(',',':'),allow_nan=False))
                    tmp.replace(path)
                    print(current,usage['jobs'],usage['ticks'],decisions,rec['w'],rec['l'],rec['d'],
                          'entropy %.3f KL %.5f JS %.7f learn %.3fs wall %.1fs' % (metrics['entropy'],
                          metrics['kl'],metrics['error'],metrics['seconds'],time.monotonic()-start),flush=True)
                if last:
                    break
        finally:
            pool.stdin.close()
    if pool.returncode:
        raise RuntimeError('Rollout workers failed')

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('name')
    parser.add_argument('variant',choices=VARIANTS)
    parser.add_argument('--config',default='season7/recipes/memory.json')
    parser.add_argument('--start')
    parser.add_argument('--device',default='cpu',choices=['cpu','mps','cuda'])
    parser.add_argument('--workers',type=int,default=5)
    parser.add_argument('--threads',type=int,default=2)
    parser.add_argument('--seconds',type=int,default=14400)
    parser.add_argument('--updates',type=int)
    parser.add_argument('--batch',type=int)
    run(parser.parse_args())
