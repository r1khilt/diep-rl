"""Checks for the matched offline IQL and behavior clone estimators."""
import base64
import contextlib
import io
import unittest

import torch

from train import expectile, bootstrap, weights, policy_loss, learn, arrays, PARAMS
from fit import FEATURES


class OfflineTests(unittest.TestCase):
    def test_upper_expectile_sign_and_central_case(self):
        err = torch.tensor([-2., 0., 2.])
        torch.testing.assert_close(expectile(err, .75), torch.tensor([1., 0., 3.]))
        torch.testing.assert_close(expectile(err, .5), err.square()*.5)
        for invalid in (.45, 1., float("nan")):
            with self.assertRaises(ValueError):
                expectile(err, invalid)

    def test_shaping_uses_next_value_and_zero_terminal_potential(self):
        phi = torch.tensor([[.1, -.2, .3], [.2, .35, -.1], [-.4, .3, .1]])
        final = torch.tensor([1., 0., -1.])
        v = torch.tensor([[.1, .7, .9], [-.1, .25, float("nan")], [.3, 99., 99.]],
                         requires_grad=True)
        mask = torch.tensor([[1, 1, 1], [1, 1, 0], [1, 0, 0]], dtype=torch.bool)
        target = bootstrap(phi, final, mask, v)
        self.assertFalse(target.requires_grad)
        expected = torch.tensor([[.4, 1.2, .7], [.4, -.35, 0.], [-.6, 0., 0.]])
        torch.testing.assert_close(target, expected)
        simple = bootstrap(phi[:, :1], final, mask[:, :1], v[:, :1])
        torch.testing.assert_close(simple, final[:, None]-phi[:, :1])

    def test_clipped_exponential_and_unequal_episode_lengths(self):
        adv = torch.tensor([[-.5, 0.], [1., 8.]])
        torch.testing.assert_close(weights(adv, 0, 10), torch.ones_like(adv))
        w = weights(adv, 8, 100)
        torch.testing.assert_close(w, torch.tensor([[torch.exp(torch.tensor(-4.)), 1.], [100., 100.]]))
        p = torch.tensor([[[.1, -.2], [-.3, .4]], [[.6, .1], [4., 5.]]], requires_grad=True)
        active = torch.tensor([[True, True], [True, False]])
        a = torch.tensor([[0, 1], [0, 40]])
        loss = policy_loss(p, a, active, w)
        e = -p.log_softmax(-1)
        torch.testing.assert_close(loss, (e[0, 0, 0]*w[0, 0]+e[0, 1, 1]+e[1, 0, 0]*100)/w[active].sum())
        loss.backward()
        self.assertTrue(torch.all(p.grad[1, 1] == 0))
        for beta, cap in [(-1, 3), (1, .5), (2, 1.e10)]:
            with self.assertRaises(ValueError):
                weights(adv, beta, cap)

    def test_beta_zero_restores_clone_and_repeated_fit(self):
        frame = base64.b64encode(bytes([30]*FEATURES)).decode()
        data = arrays([(k, 0, [(0, [[28, 0, 0, frame]]),
                               (1, [[28, 2, 0, frame], [84, 1, 3000, frame]])])
                       for k in range(4)])
        params = {**PARAMS, "batch": 3, "width": 8, "beta": 0.}
        with contextlib.redirect_stdout(io.StringIO()):
            result, metrics, stats = learn(data, 123, 2, params=params)
            again, hist, second = learn(data, 123, 2, params=params)
        self.assertEqual((metrics, stats), (hist, second))
        self.assertEqual(stats["effective"], int(data[-1].sum()))
        self.assertEqual(result["actor"].export(56), result["clone"].export(56))
        self.assertEqual(result["actor"].export(56), again["actor"].export(56))
        self.assertTrue(all(m["actor"] == m["clone"] for m in metrics))


if __name__ == "__main__":
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    unittest.main()
