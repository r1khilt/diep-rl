"""Refit camera-only controls on the pilot, preserving the exact held starts."""
import argparse
import base64
import json
from pathlib import Path
import re
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'intercept'))
from fit import load, fit, torch, Model, score_forecast, predict


def metrics(export, test, mask):
    net = Model()
    for module, layer in zip(net.model[::2], export['layers']):
        module.load_state_dict(dict(weight=torch.tensor(layer['w']).view_as(module.weight),
                                    bias=torch.tensor(layer['b'])))
    data = {k: value[mask] for k, value in test.items()}
    scores = score_forecast(predict(net, data), export['temperature'], data, torch.ones(17)/17)
    return dict(n=len(data['y']), nll=scores['calibrated']['nll'], **scores['geometric']['learned'])


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('name')
    parser.add_argument('config')
    parser.add_argument('model')
    parser.add_argument('parts', nargs='+')
    args = parser.parse_args()
    assert re.fullmatch('lens-[a-z0-9-]+', args.name)
    torch.set_num_threads(2)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    source = Path(args.config).read_bytes()
    cfg = json.loads(source)
    pilot = json.loads(Path(args.model).read_bytes())
    parts = sorted(args.parts, key=lambda f: json.loads(Path(f).read_bytes())['start'])
    data, usage, digest = load(cfg, source, parts)
    assert pilot['hash'] == digest and pilot['usage'] == usage
    marks = {k: [] for k in data}
    for p in parts:
        part = json.loads(Path(p).read_bytes())
        for i, game in enumerate(part['games']):
            start = part['start'] + i//2
            group = {5: 'validation', 6: 'calibration', 7: 'test'}.get((start//16) % 8, 'train')
            marks[group].extend(base64.b64decode(game['marks'], validate=True))
    marks = {k: torch.tensor(v) for k, v in marks.items()}
    report = {}
    for trial in ['Lens', 'Snapshot', 'Natural']:
        torch.manual_seed(cfg['seed'])
        selected = {}
        for group, batch in data.items():
            keep = marks[group] != 2 if trial == 'Natural' and group != 'test' else marks[group] >= 0
            selected[group] = {k: value[keep] for k, value in batch.items()}
            if trial == 'Snapshot':
                selected[group]['x'][:, 14:] = 0
        if trial == 'Lens':
            model, result = pilot['net'], pilot['report']
        else:
            model, result = fit(selected, pilot['epochs'], pilot['batch'])
        outcomes = {key: metrics(model, selected['test'], marks['test'] == i)
                    for i, key in enumerate(('visible', 'hidden', 'cropped'))}
        report[trial] = dict(sizes=result['sizes'], best=result['best'], **outcomes)
        print(trial, report[trial])
    out = Path('runs/s7') / (args.name+'.json')
    out.write_text(json.dumps(dict(hash=digest, report=report), separators=(',', ':'), allow_nan=False))


if __name__ == '__main__':
    main()
