"""Recurrent double Q learning on whole games with a separate value stream."""
import argparse
import base64
import copy
import json
import math
import os
from pathlib import Path
import re
import subprocess
import sys
import time
import numpy as np
import torch
import torch.nn.functional as F
sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'memory'))
from model import Pilot, WIDTH

def values(model, x):
    advantage, state, _ = model(x)
    return state.unsqueeze(-1) + advantage - advantage.mean(-1, keepdim=True)

def unpack(data):
    lengths = data['lengths']
    if not lengths or not all(lengths) or data['frame'] != WIDTH+4:
        raise ValueError('Unexpected sample shape')
    buf = np.frombuffer(base64.b64decode(data['binary'], validate=True), '<f4')
    rows = buf.reshape(sum(lengths), WIDTH+4)
    if not np.isfinite(rows).all():
        raise ValueError('Non-finite states')
    return np.split(rows, np.cumsum(lengths)[:-1])

def pad(episodes, device):
    lengths = [len(x) for x in episodes]
    maximum = max(lengths)
    mask = np.arange(maximum)[None, :] < np.array(lengths)[:, None]
    rows = np.zeros((len(episodes), maximum, WIDTH+4), dtype=np.float32)
    for i, episode in enumerate(episodes):
        rows[i,:len(episode)] = episode
    return torch.from_numpy(rows).to(device), torch.from_numpy(mask.astype(np.float32)).to(device)

def gather(x, action):
    return x.gather(-1, action.long().unsqueeze(-1)).squeeze(-1)

def returns(reward, alive, online, target, n, gamma):
    # Only the online net selects the future option. Estimate it with the
    # slow target. Stop discounts at the actual last decision of each game.
    with torch.no_grad():
        bootstrap = gather(target, online.argmax(-1)) * alive
        total = torch.zeros_like(reward)
        for k in range(min(n,reward.shape[1])):
            total[:, :reward.shape[1]-k] += gamma**k * reward[:,k:] * alive[:,k:]
        if n < reward.shape[1]:
            total[:, :-n] += gamma**n * bootstrap[:, n:]
        return total * alive

class Replay:
    def __init__(self, size, random):
        self.size, self.random = size, random
        self.rows = []
        self.p = np.zeros(size, dtype=np.float64)
        self.next = 0

    def add(self, games):
        for game in games:
            if self.next == len(self.rows):
                self.rows.append(game)
            else:
                self.rows[self.next] = game
            self.p[self.next] = max(1., self.p.max())
            self.next = (self.next+1) % self.size

    def sample(self, count, alpha, beta):
        p = self.p[:len(self.rows)] ** alpha
        p = p/p.sum()
        idx = self.random.choice(len(p), count, replace=True, p=p)
        weights = (len(p)*p[idx]) ** -beta
        weights /= weights.max()
        return idx, weights.astype(np.float32), [self.rows[i] for i in idx]

    def update(self, idx, errors):
        # A high-error decision should count even in a long drawn game.
        for i, error in zip(idx, errors):
            self.p[i] = min(5., float(error)+.015)

def learn(online, slow, optimizer, replay, spec, step, device):
    cfg = spec['replay']
    beta = cfg['beta']+(1-cfg['beta'])*step
    idx, weights, rows = replay.sample(cfg['batch'], cfg['alpha'], beta)
    batch, valid = pad(rows, device)
    x, action, reward = batch[...,:WIDTH], batch[...,WIDTH], batch[...,-1]
    q = values(online,x)
    picked = gather(q,action)
    with torch.no_grad():
        y = returns(reward, valid, q.detach(), values(slow,x), cfg['n'], spec['gamma'])
    residual = (picked.detach()-y).abs()*valid
    priority = .8*residual.amax(1)+.2*residual.sum(1)/valid.sum(1)
    replay.update(idx, priority.cpu().numpy())
    td = F.smooth_l1_loss(picked,y,reduction='none',beta=.35)
    # A mild log-sum-exp cost limits unsupported action values on replay.
    cql = .20*torch.logsumexp(q/.20,-1) - picked
    each = ((td+cfg['conservative']*cql)*valid).sum(1)/valid.sum(1)
    loss = (each*torch.from_numpy(weights).to(device)).mean()
    optimizer.zero_grad(set_to_none=True)
    loss.backward()
    torch.nn.utils.clip_grad_norm_(online.parameters(),1.,error_if_nonfinite=True)
    optimizer.step()
    with torch.no_grad():
        for old, new in zip(slow.parameters(),online.parameters()):
            old.lerp_(new,cfg['target'])
    return loss.item(),priority.mean().item()

def run(args):
    if not re.fullmatch(r'[a-z0-9_-]+',args.name):
        raise ValueError('Invalid name')
    spec = json.loads(Path(args.config).read_text())
    c = spec['replay']
    assert spec['scheme']=='flux' and c['n']>=1 and c['steps']>=1
    assert spec['batch']%2==0 and c['capacity']>=spec['batch']>0
    torch.set_num_threads(args.threads)
    torch.manual_seed(spec['init'])
    online = Pilot(args.variant,spec['hidden'],.035).to(args.device)
    slow = copy.deepcopy(online).requires_grad_(False)
    size = sum(x.numel() for x in online.parameters())
    optimizer = torch.optim.Adam(online.parameters(),lr=c['rate'],eps=1e-5)
    replay = Replay(c['capacity'],np.random.default_rng(spec['init']+1))
    def export(epsilon=0):
        return dict(**online.export(spec['stride']),scheme='flux',q={'epsilon':epsilon})
    path = Path('runs/s7/'+args.name+'.json')
    path.parent.mkdir(parents=True,exist_ok=True)
    env = dict(os.environ,S4_MAX_WORKERS=str(args.workers))
    decisions, archive, history = 0, [], []
    started = time.monotonic()
    print('Recurrent double Q',args.variant,size,'parameters',args.device,flush=True)
    with subprocess.Popen(['node','season7/memory/rollout.js',args.config],stdin=subprocess.PIPE,
                          stdout=subprocess.PIPE,env=env,text=True) as pool:
        try:
            for k in range(spec['updates']):
                if Path('runs/s7/STOP').exists():
                    break
                frac = k/max(1,spec['updates']-1)
                eps = c['epsilonEnd']+(c['epsilonStart']-c['epsilonEnd'])*max(0,1-frac/.80)
                for g in optimizer.param_groups:
                    g['lr'] = c['rate']*(1-.75*frac)
                packet = dict(update=k,network=export(eps))
                print(json.dumps(packet,allow_nan=False,separators=(',',':')),file=pool.stdin,flush=True)
                line = pool.stdout.readline()
                if not line:
                    raise ValueError('Simulator quit early')
                data = json.loads(line)
                games = unpack(data)
                with torch.no_grad():
                    rows,valid = pad(games,args.device)
                    q = values(online,rows[...,:WIDTH])
                    err = ((gather(q,rows[...,WIDTH])-rows[...,-2]).abs()*valid).max().item()
                    if not err < .001:
                        raise ValueError(f'JS and learner Q mismatch {err}')
                replay.add(games)
                losses = [learn(online,slow,optimizer,replay,spec,frac,args.device) for _ in range(c['steps'])]
                loss, priority = map(float,np.mean(losses,axis=0))
                decisions += sum(data['lengths'])
                iter = k+1
                history.append(dict(iter=iter,record=data['record'],error=err,loss=loss,priority=priority,epsilon=eps))
                elapsed = time.monotonic()-started
                last = iter==spec['updates'] or elapsed>=args.seconds
                keep = last or iter%math.ceil(spec['updates']/4)==0
                if keep or iter==1 or iter%8==0:
                    model = dict(**spec['pilot'],memory=export())
                    if keep:
                        archive.append(model)
                    r = dict(spec=spec,variant=args.variant,algorithm='double',device=args.device,
                             torch=torch.__version__,size=size,usage=data['usage'],history=history,iter=iter,
                             archive=archive,model=model,decisions=decisions,ms=round(1000*elapsed))
                    tmp=path.with_suffix('.tmp')
                    tmp.write_text(json.dumps(r,allow_nan=False,separators=(',',':')))
                    tmp.replace(path)
                    print(iter,data['usage']['jobs'],data['usage']['ticks'],decisions,
                          'loss %.4f priority %.4f error %.7f elapsed %.1f' % (loss,priority,err,elapsed),flush=True)
                if last:
                    break
        finally:
            pool.stdin.close()
    if pool.returncode:
        raise RuntimeError('Rollout worker quit early')

if __name__=='__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('name')
    cli.add_argument('variant',choices=['mlp','gru','both'])
    cli.add_argument('--config',default='runs/s7/flux-in.json')
    cli.add_argument('--device',default='cpu',choices=['cpu','mps','cuda'])
    cli.add_argument('--workers',type=int,default=5)
    cli.add_argument('--threads',type=int,default=2)
    cli.add_argument('--seconds',type=int,default=14400)
    run(cli.parse_args())
