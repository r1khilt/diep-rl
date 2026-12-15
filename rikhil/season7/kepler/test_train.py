"""No gameplay traces required. Run with the same Python environment as train.py."""
import importlib.util
from pathlib import Path
import unittest

import torch

spec = importlib.util.spec_from_file_location("kepler", Path(__file__).with_name("train.py"))
k = importlib.util.module_from_spec(spec)
spec.loader.exec_module(k)


def synthetic():
    torch.manual_seed(123)
    n = torch.randn(4, k.STEPS, k.WIDTH + 3*len(k.H))
    n[..., k.WIDTH+2::3] = 1.
    n[:, -5:, k.WIDTH+2::3] = 0.
    n[..., k.DIM:k.WIDTH:k.CHANNELS] = (torch.rand(4, k.STEPS, k.TOKENS)>.2).float()
    return n


class TestKepler(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        torch.set_num_threads(1)

    def test_masked_future(self):
        a = synthetic()
        b = a.clone()
        b[:, -5:, k.WIDTH::3] += 100
        b[:, -5:, k.WIDTH+1::3] += 100
        net = k.Forecast("both")
        torch.testing.assert_close(k.loss_fn(net, a), k.loss_fn(net, b))

    def test_reflection(self):
        a = synthetic()
        flags = torch.tensor([False, True, True, False])
        b = k.reflect(a, flags, [2, 9])
        self.assertTrue(torch.equal(a, k.reflect(b, flags, [2, 9])))
        self.assertTrue(torch.equal(a[..., k.WIDTH+2::3], b[..., k.WIDTH+2::3]))
        self.assertTrue(torch.equal(a[0], b[0]))
        self.assertTrue(torch.equal(a[1, :, k.WIDTH+1::3], -b[1, :, k.WIDTH+1::3]))

    def test_causality_and_empty_observations(self):
        x, _, _ = k.unpack(synthetic())
        x[:, 4, k.DIM:k.WIDTH:k.CHANNELS] = 0.
        y = x.clone()
        y[:, 4, k.DIM+1:k.WIDTH:k.CHANNELS] += 300
        y[:, 5:] = -1.
        net = k.Forecast("both")
        p, a = net(x)
        q, b = net(y)
        torch.testing.assert_close(p[:, :5], q[:, :5])
        torch.testing.assert_close(a[:, :5], b[:, :5])
        self.assertTrue(p.isfinite().all() and a.isfinite().all())
        self.assertTrue((a > 0).all())

    def test_only_enabled_paths_update(self):
        a = synthetic()
        for mode in k.MODES:
            net = k.Forecast(mode)
            k.loss_fn(net, a).backward()
            def learns(layer):
                return any(v.grad is not None and v.grad.abs().sum().item()>0 for v in layer.parameters())
            self.assertEqual(learns(net.point), mode in ("pool", "attention", "both"))
            self.assertEqual(learns(net.query), mode in ("attention", "both"))
            self.assertEqual(learns(net.memory), mode in ("memory", "both"))
            self.assertTrue(learns(net.body) and learns(net.out))


if __name__ == "__main__":
    unittest.main()
