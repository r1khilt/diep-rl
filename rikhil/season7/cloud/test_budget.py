"""Offline checks. These tests do not import the API or allocate machines."""
import json
import tempfile
from pathlib import Path
import unittest
from unittest.mock import patch
import os
from budget import history, reservation, check_limit, hourly, fits
import launch
from status import counters
import uuid
from recover import selected,trainer,persist,executions
from launch import dispatch
from pending import retry, inventory
import unstarted

def spec(name,**kw):
    return dict(cpu=4,gib=4,timeout=300,max_usd=.1,project_max_usd=.1,jobs=[{'name':name}])|kw

class Limits(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root=Path(self.temp.name)

    def use_root(self):
        self.addCleanup(os.chdir,Path.cwd())
        os.chdir(self.root)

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

    def test_fleet_checks_all_resources_and_existing_vms(self):
        row=dict(cpu=14,gib=8)
        self.assertTrue(fits([row]*8,14,8))
        self.assertFalse(fits([row]*9,14,8))
        self.assertFalse(fits([dict(cpu=1,gib=1,disk=1)]*10,1,1,1))
        self.assertFalse(fits([dict(cpu=16,gib=4)]*8,6,4))
        self.assertFalse(fits([dict(cpu=4,gib=15)]*5,4,4))
        self.assertFalse(fits([dict(cpu=4,gib=4,disk=18)]*2,4,4))
        self.assertTrue(fits([dict(cpu=14,gib=8)]*8,16,12))

    def test_ambiguous_allocation_blocks_new_creates_and_preserves_key(self):
        class Failure(Exception):pass
        args=(dict(name='trial'),14,8,dict(pack='cloud-test'))
        self.use_root()
        with patch.object(launch,'ApiError',Failure,create=True),patch.object(
            launch,'api',side_effect=Failure(503),create=True) as api:
            with self.assertRaises(Failure):launch.request_machine(*args)
            pending=json.loads(Path('pending-machine.json').read_text())
            self.assertEqual(api.call_args.kwargs['request_id'],pending['request_id'])
            with self.assertRaises(RuntimeError):launch.request_machine(*args)
            api.assert_called_once()

    def test_pending_resume_checks_original_request_and_does_not_guess_ownership(self):
        self.use_root()
        trial=spec('trial',pack='cloud-test')
        item,=trial['jobs']
        class Failed(Exception):pass
        with patch.object(launch,'ApiError',Failed,create=True),patch.object(
            launch,'api',side_effect=Failed(503),create=True) as api:
            with self.assertRaises(Failed):launch.request_machine(item,4,4,trial)
        path=Path('pending-machine.json')
        original=path.read_bytes()
        p=json.loads(original)
        mid=str(uuid.uuid4())
        unrelated=str(uuid.uuid4())
        def answer(route,*args,**kwargs):
            if not args:
                self.assertEqual(route,'')
                return {'items':[dict(machine_id=unrelated)]}
            self.assertEqual((route,*args),api.call_args.args)
            self.assertEqual(kwargs,api.call_args.kwargs)
            return dict(machine_id=mid,**p['payload'])
        for edit in [dict(cpu=8),dict(gib=8),dict(pack='cloud-wrong'),dict(jobs=[item,item])]:
            with self.assertRaises(ValueError):retry(answer,item,trial|edit)
        with self.assertRaises(OSError):retry(lambda *a:(_ for _ in ()).throw(OSError()),item,trial)
        self.assertEqual(path.read_bytes(),original)
        self.assertEqual(history(self.root)[0],[])
        ticket,age=retry(answer,item,trial)
        self.assertGreaterEqual(age,0)
        self.assertEqual(ticket[0]['machine_id'],mid)
        self.assertEqual(ticket[1:],(4,4))
        self.assertFalse(path.exists())
        row,=history(self.root)[0]
        self.assertEqual(row['created'],'/'+mid)
        self.assertEqual(row['at'],p['at'])
        with self.assertRaises(ValueError):retry(answer,item,trial)

    def test_pending_listing_does_not_repeat_pages(self):
        mid=str(uuid.uuid4())
        def page(route):
            if not route:return dict(items=[dict(machine_id=mid)],next_cursor='a+b/c=')
            self.assertEqual(route,'?cursor=a%2Bb%2Fc%3D')
            return dict(items=[])
        self.assertEqual(list(inventory(page)),['/'+mid])
        with self.assertRaises(ValueError):
            inventory(lambda _:dict(items=[dict(machine_id=mid)],next_cursor='again'))
        with self.assertRaises(ValueError):
            inventory(lambda _:dict(items=[],next_cursor='again'))

    def test_failure_after_training_begins_does_not_delete_unsaved_output(self):
        mid=str(uuid.uuid4())
        item=dict(name='trial',args='1')
        spec=dict(cpu=14,gib=8,pack='cloud-test')
        response=dict(machine_id=mid,status=dict(phase='running'),vcpu=14,memory_mib=8192)
        self.use_root()
        with patch.object(launch,'api',return_value=response,create=True),patch.object(
            launch,'execute',side_effect=['ready',RuntimeError('lost poll')]),patch.object(
            launch,'recover',return_value=False) as recovery,patch.object(launch,'wait_destroy') as destroy:
            self.assertFalse(launch.machine(item,spec,''))
            active,removed,_=history(self.root)
            self.assertEqual(removed,0)
            self.assertEqual(active[0]['work'],'/var/tmp/work')
            self.assertEqual(active[0]['created'],'/'+mid)
            self.assertFalse(Path('pending-machine.json').exists())
            recovery.assert_called_once_with(active[0])
            destroy.assert_not_called()

    def test_new_ledger_controls_next_allocation_and_stop(self):
        self.use_root()
        args=(dict(name='trial'),14,8,dict(pack='cloud-test'))
        with patch.object(launch,'api',create=True) as api:
            Path('STOP').touch()
            self.assertIsNone(launch.request_machine(*args))
            Path('STOP').unlink()
            existing=[dict(at=1,tag=str(i),created='/'+str(uuid.uuid4()),cpu=14,gib=8) for i in range(9)]
            Path('costs.jsonl').write_text(''.join(json.dumps(r)+'\n' for r in existing))
            self.assertIsNone(launch.request_machine(*args))
            api.assert_not_called()
            self.assertFalse(Path('pending-machine.json').exists())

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

    def test_only_pending_replay_can_share_a_name_and_is_charged_again(self):
        self.use_root()
        job=spec('old',project_max_usd=2)
        with reservation(self.root,job):
            with self.assertRaises(ValueError):
                with reservation(self.root,job,retry_pending=True):self.fail()
            Path('pending-machine.json').write_text(json.dumps({'tag':'old'}))
            with self.assertRaises(ValueError):
                with reservation(self.root,spec('wrong',project_max_usd=2),retry_pending=True):self.fail()
            with reservation(self.root,job,retry_pending=True):
                self.assertEqual(len(list(Path('reservations').glob('*.json'))),2)
            with self.assertRaises(ValueError):
                with reservation(self.root,job):self.fail()

    def test_each_reservation_publishes_only_its_own_ceiling(self):
        with reservation(self.root,spec('small',project_max_usd=.13)):
            with reservation(self.root,spec('large',project_max_usd=2)):
                rows=[json.loads(p.read_text()) for p in (self.root/'reservations').glob('*.json')]
                self.assertEqual(sorted(q['limit'] for q in rows),[.13,2])
                with self.assertRaises(ValueError):
                    with reservation(self.root,spec('third',project_max_usd=2)):self.fail()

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
        self.assertEqual(counters('128 5000 9000','cascade-r01-s001'),(128,5000))
        self.assertEqual(counters('7 3 128 5000 1 10 1 0','wild7-fleet-7'),(128,5000))

    def test_branch_progress_counts_games_instead_of_openings(self):
        for family in ['Tandem','luff','relay','fjord','Towline']:
            tag='breakwater-'+family.lower()+'-train-2'
            good=family+' 28 180 196 173220 5612'
            bad=family+' 29 180 10 196000 7460'
            self.assertEqual(counters(good+'\n'+bad,tag),(196,173220))
            self.assertEqual(counters(bad,tag),(0,0))
            self.assertEqual(counters(good,'unrelated'),(0,0))
        self.assertEqual(counters('Gust 6390 2476969 1728 1728 134596','gust-trimlarge-6'),(6390,2476969))

    def test_recovery_requires_a_unique_record_and_matching_training_command(self):
        mid=str(uuid.uuid4())
        row=dict(tag='wave-9',created='/'+mid,cpu=14,gib=8,at=100)
        self.assertEqual(selected([row],['wave-9']),[row])
        for tags in [[],['wave-9','wave-9'],['../wave-9'],['other']]:
            with self.assertRaises(ValueError):selected([row],tags)
        with self.assertRaises(ValueError):selected([row,row],['wave-9'])
        with self.assertRaises(ValueError):selected([dict(row,created='/bad')],['wave-9'])
        item=dict(machine_id=mid,execution_id='abc',
                  command=['sh','-c','cd /tmp/work && S4_DEDICATED=1 ./node season7/cross.js wave-9 input.json'])
        self.assertEqual(trainer(row,[item]),item)
        durable=dict(item,command=['sh','-c',item['command'][2].replace('/tmp/work','/var/tmp/work')])
        self.assertEqual(trainer(row,[durable]),durable)
        for items in [[item,item],[],[dict(item,machine_id='other')],
                      [dict(item,command=['sh','-c',item['command'][2].replace('wave-9','wave-90')])]]:
            with self.assertRaises(ValueError):trainer(row,items)

    def test_unstarted_cleanup_requires_receipt_and_setup_only(self):
        self.use_root()
        mid=str(uuid.uuid4())
        now=unstarted.time.time()
        row=dict(tag='interrupted',created='/'+mid,cpu=14,gib=8,at=now-2,disk=4,work='/var/tmp/work')
        receipt=dict(tag=row['tag'],at=now-1,cleanup_pending=row['created'],completed=False)
        path=self.root/'costs.jsonl'
        path.write_text(json.dumps(row)+'\n')
        with self.assertRaises(ValueError):unstarted.documented(self.root,row['tag'])
        with path.open('a') as f:f.write(json.dumps(receipt)+'\n')
        self.assertEqual(unstarted.documented(self.root,row['tag']),row)
        detail=dict(machine_id=mid,vcpu=14,memory_mib=8192,storage_gib=4,status=dict(phase='running'))
        setup=dict(machine_id=mid,status='succeeded',command=['sh','-c',launch.install])
        commands=[]
        def api(p):
            if p=='/'+mid:return detail
            self.assertEqual(p,'/'+mid+'/executions')
            return dict(items=commands)
        calls=[]
        def destroy(*args):
            calls.append(args)
            return True
        for bad in [dict(setup,command=['sh','-c','cd /var/tmp/work && ./node train.js']),
                    dict(setup,machine_id='other'),dict(setup,status='queued'),
                    dict(setup,command=['sh','-c',launch.install+'\nunknown'])]:
            commands[:]=[setup,bad]
            with self.assertRaises(ValueError):unstarted.reconcile(self.root,row,api,RuntimeError,destroy)
        self.assertFalse(calls)
        commands[:]=[setup]
        self.assertFalse(unstarted.reconcile(self.root,row,api,RuntimeError,lambda *_:False))
        self.assertEqual(unstarted.documented(self.root,row['tag']),row)
        self.assertTrue(unstarted.reconcile(self.root,row,api,RuntimeError,destroy))
        self.assertEqual(calls,[(row['created'],row['tag'])])
        self.assertEqual(history(self.root)[:2],([],1))
        with self.assertRaises(ValueError):unstarted.documented(self.root,row['tag'])

    def test_execution_cursor_is_encoded_and_does_not_cycle(self):
        pages={'/task/executions':dict(items=[1],next_cursor='a+b/c='),
               '/task/executions?cursor=a%2Bb%2Fc%3D':dict(items=[2])}
        self.assertEqual(executions(pages.__getitem__,'/task'),[1,2])
        with self.assertRaises(ValueError):
            executions(lambda _:dict(items=[],next_cursor='forever'),'/task')

    def test_verified_recovery_never_replaces_an_earlier_checkpoint(self):
        def save(n,done,success=True,tag='duelist'):
            q=dict(name=tag,usage=dict(jobs=n,ticks=10*n),done=done)
            return persist(self.root,'duelist',json.dumps(q).encode(),success)
        ok,first,_=save(10,False)
        self.assertFalse(ok)
        ok,second,_=save(20,True,False)
        self.assertFalse(ok)
        self.assertNotEqual(first,second)
        self.assertEqual(json.loads(first.read_text())['usage']['jobs'],10)
        ok,last,_=save(30,True)
        self.assertTrue(ok)
        self.assertEqual(save(30,True)[1],last)
        self.assertNotEqual(save(31,True)[1],last)
        self.assertEqual(json.loads(last.read_text())['usage']['jobs'],30)
        with self.assertRaises(ValueError):save(1,True,tag='different')
        with self.assertRaises(ValueError):save(0,True)

    def test_parallel_dispatch_uses_the_correct_package_once_per_job(self):
        seen=[]
        def job(item,plan,package):
            seen.append((item['name'],plan['pack'],package))
            return True
        plans=[(dict(pack=p,parallel=1,jobs=[dict(name=p+str(k)) for k in range(3)]),p.upper())
               for p in ['one','two']]
        self.assertEqual(dispatch(plans,job),[True]*6)
        self.assertEqual(sorted(seen),[(p+str(k),p,p.upper()) for p in ['one','two'] for k in range(3)])

if __name__=='__main__':unittest.main()
