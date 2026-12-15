"""Fast CPU checks for the recurrent replay algorithm."""
import unittest
import numpy as np
import torch
from double import values, gather, returns, pad, learn, Pilot, Replay, WIDTH

class TestDouble(unittest.TestCase):
    def test_future_selection_is_online_and_values_are_from_target(self):
        online=torch.tensor([[[1.,0.],[3.,1.],[1.,3.],[1.,2.]]])
        target=torch.tensor([[[8.,1.],[1.,6.],[9.,3.],[8.,4.]]])
        rewards=torch.tensor([[1.,-1.,2.,-3.]])
        valid=torch.ones_like(rewards)
        self.assertTrue(torch.equal(returns(rewards,valid,online,target,2,.5),
                                    torch.tensor([[1.25,1.,.5,-3.]])))
        # A terminal at step two prevents leakage from padded rewards or Q.
        valid[0,2:]=0
        self.assertTrue(torch.equal(returns(rewards,valid,online,target,2,.5),
                                    torch.tensor([[.5,-1.,0.,0.]])))
        self.assertTrue(torch.equal(returns(rewards,valid,online,target,1,.5),
                                    torch.tensor([[1.5,-1.,0.,0.]])))

    def test_value_centering_and_causal_history(self):
        torch.manual_seed(87)
        model=Pilot('both',16,.035)
        x=torch.randn(3,7,WIDTH)
        q=values(model,x)
        self.assertTrue(torch.allclose(q.mean(-1),model(x)[1],atol=1e-6))
        y=x.clone()
        y[:,4:]=torch.randn_like(y[:,4:])
        self.assertTrue(torch.equal(values(model,y)[:,:4],q[:,:4]))

    def test_replay_units_priorities_and_learning(self):
        g=np.random.default_rng(82)
        replay=Replay(4,g)
        for n in range(1,7):
            a=g.normal(size=(n,WIDTH+4)).astype(np.float32)
            a[:,WIDTH]=g.integers(11,size=n)
            replay.add([a])
        self.assertEqual([len(a) for a in replay.rows],[5,6,3,4])
        replay.update([0,1],[.1,4.])
        idx,w,batch=replay.sample(128,1.,.5)
        self.assertGreater((idx==1).sum(),(idx==0).sum())
        self.assertEqual(max(w),1.)
        self.assertEqual([len(b) for b in batch],[len(replay.rows[i]) for i in idx])
        a,valid=pad(replay.rows,'cpu')
        self.assertEqual(valid.sum().item(),18)
        self.assertTrue(torch.all(a[valid==0]==0))
        net=Pilot('both',16,.035)
        slow=Pilot('both',16,.035).requires_grad_(False)
        slow.load_state_dict(net.state_dict())
        optimizer=torch.optim.Adam(net.parameters(),lr=.002)
        spec={'gamma':.995,'replay':{'alpha':.6,'beta':.5,'batch':16,'target':.1,'n':3,'conservative':.02,'rate':.002}}
        initial=slow.policy.weight.clone()
        loss,priority=learn(net,slow,optimizer,replay,spec,.33,'cpu')
        self.assertGreater(loss,0)
        self.assertGreater(priority,0)
        self.assertFalse(torch.equal(initial,net.policy.weight))
        self.assertTrue(torch.allclose(slow.policy.weight,torch.lerp(initial,net.policy.weight,.1)))
        self.assertIsNone(slow.policy.weight.grad)
        self.assertTrue(torch.isfinite(net.gru.weight_ih_l0.grad).all())
        self.assertGreater(net.kv.weight.grad.abs().sum().item(),0.)

if __name__=='__main__':
    unittest.main()
