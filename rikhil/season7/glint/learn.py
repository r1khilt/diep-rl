"""Train Glint on lagged observations using Intercept's symmetric network."""
import argparse
import json
from pathlib import Path
import re
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'intercept'))
from fit import load, fit, torch


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('name')
    parser.add_argument('config')
    parser.add_argument('shards', nargs='+')
    parser.add_argument('--epochs', type=int, default=24)
    parser.add_argument('--batch', type=int, default=512)
    parser.add_argument('--threads', type=int, default=2)
    args = parser.parse_args()
    assert re.fullmatch('glint-[a-z0-9-]+', args.name)
    assert 1 <= args.threads <= 16 and 1 <= args.epochs <= 100 and 1 <= args.batch <= 65536
    torch.set_num_threads(args.threads)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    source = Path(args.config).read_bytes()
    cfg = json.loads(source)
    assert cfg['version'] == 1 and 1380000000 <= cfg['seed'] < 1390000000
    torch.manual_seed(cfg['seed'])
    shards = sorted(args.shards, key=lambda p: json.loads(Path(p).read_bytes())['start'])
    data, usage, digest = load(cfg, source, shards)
    assert usage['games'] == 2 * cfg['starts'] and not cfg['starts'] % 128
    coverage = {}
    for path in shards:
        for game in json.loads(Path(path).read_bytes())['games']:
            mode = game['condition']
            row = coverage.setdefault(mode, dict(active=0, n=0, hidden=0, cropped=0))
            import base64
            marks = base64.b64decode(game['marks'])
            game['hidden'] = marks.count(1)
            game['cropped'] = marks.count(2)
            for k in row:
                row[k] += game[k]
    net, report = fit(data, args.epochs, args.batch)
    out = dict(usage=usage, hash=digest, epochs=args.epochs, batch=args.batch, threads=args.threads,
               torch=torch.__version__, report=report, net=net, coverage=coverage)
    path = Path('runs/s7') / (args.name+'.json')
    path.with_suffix('.tmp').write_text(json.dumps(out, separators=(',', ':'), allow_nan=False))
    path.with_suffix('.tmp').replace(path)
    print(usage, report['sizes'], report['best'], report['temperature'], report['test'])


if __name__ == '__main__':
    main()
