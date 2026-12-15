"""Offline checks. These tests do not import the API or allocate machines."""
import json
import tempfile
from pathlib import Path
import unittest
from budget import history, reservation, check_limit, hourly
from status import counters

def spec(name,**kw):
    return dict(cpu=4,gib=4,timeout=300,max_usd=.1,project_max_usd=.1,jobs=[{'name':name}])|kw

class Limits(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root=Path(self.temp.name)

    def test_charge_open_and_closed_machines(self):
        rows=[dict(tag='a',created='/first',at=1,cpu=4,gib=4),
              dict(tag='b',created='/second',at=40,cpu=4,gib=4),
              dict(tag='a',removed='/first',estimate=.36)]
        (self.root/'costs.jsonl').write_text(''.join(json.dumps(r)+'\n' for r in rows))
        active,deleted,price=history(self.root,3639)
        self.assertEqual((active,deleted),([rows[1]],1))
        self.assertAlmostEqual(price,.36+hourly(4,4))
        with self.assertRaises(ValueError):
            with reservation(self.root,spec('c')):self.fail()

    def test_reservations_cover_other_sessions_and_release_on_failure(self):
        with self.assertRaises(RuntimeError):
            with reservation(self.root,spec('one')):
                with self.assertRaises(ValueError):
                    with reservation(self.root,spec('two')):self.fail()
                raise RuntimeError('simulated failure')
        with reservation(self.root,spec('two')):pass
        self.assertEqual(list((self.root/'reservations').glob('*.json')),[])

    def test_duplicate_name_rejected_even_with_sufficient_credit(self):
        with reservation(self.root,spec('one',project_max_usd=2)):
            with self.assertRaises(ValueError):
                with reservation(self.root,spec('one',project_max_usd=2)):self.fail()

    def test_nonfinite_and_excessive_budgets(self):
        for overrides in [{'max_usd':.0001},{'project_max_usd':5001},{'max_usd':float('inf')},
                          {'project_max_usd':float('nan')},{'max_usd':float('nan')}]:
            with self.assertRaises(ValueError):check_limit(spec('q',**overrides))

    def test_progress_log_formats(self):
        for line in ['2 123 560 455','Quay screen 1 jobs 123 ticks 560 ms 455',
                     'Parallax 123 560 42 919','training 22 11 123 560 1s',
                     'Contrast progress {"jobs":123,"ticks":560}','9 123 560']:
            self.assertEqual(counters('first\n'+line+'\ntruncated', 'q'),(123,560))
        self.assertEqual(counters('invalid','q'),(0,0))
        for name in ('contact-s03','intercept-challenge','intercept-s12','squint-full-1','lens-full-4'):
            self.assertEqual(counters(name+' 12 999 4500 4',name),(12,999))
        self.assertEqual(counters('0 0.5 0.45 55 123 456 128 5000 88\ndone 1 1','venture-full00'),(128,5000))
        self.assertEqual(counters('128 5000 9000','venture-check00'),(128,5000))
        self.assertEqual(counters('7 3 128 5000 1 10 1 0','wild7-fleet-7'),(128,5000))

if __name__=='__main__':unittest.main()
