"""Run directly with the same Python environment as fit.py."""
from itertools import product
import unittest
import torch

from fit import evaluate, targets, objective, predict, Pilot, WIDTH


class StoppingTest(unittest.TestCase):
    def test_exact_expectation_and_derivative(self):
        z = torch.tensor([[.4, -.8, .75]], dtype=torch.float64, requires_grad=True)
        gains = torch.tensor([[.5, -1., 1.]], dtype=torch.float64)
        mask = torch.ones_like(gains, dtype=torch.bool)
        p = z.sigmoid()
        direct, _ = evaluate(p, mask, gains)
        total = 0.
        for choices in product([0, 1], repeat=3):
            a = torch.tensor(choices, dtype=torch.bool)
            probability = torch.where(a, p[0], 1.-p[0]).prod()
            if 1 in choices:
                total = total + probability*gains[0, choices.index(1)]
        self.assertAlmostEqual(total.item(), direct.item(), places=12)
        g = torch.autograd.grad(total, z, retain_graph=True)[0]
        torch.testing.assert_close(g, torch.autograd.grad(direct, z)[0])

    def test_wait_for_the_first_accepted_future_action(self):
        accept = torch.tensor([[True, True, False, True]])
        gain = torch.tensor([[.5, -.5, 1., 1.]])
        mask = torch.tensor([[True, True, True, False]])
        y = targets(accept, mask, gain)
        torch.testing.assert_close(y[:, :3], torch.tensor([[1., -.5, 1.]]))
        passed = evaluate(torch.zeros_like(gain), mask, gain)[0]
        self.assertEqual(passed.item(), 0.)
        accepted = evaluate(accept.float(), mask, gain)[0]
        self.assertEqual(accepted.item(), .5)

    def test_padding_does_not_train_or_look_ahead(self):
        mask = torch.tensor([[True, True, False]])
        score = torch.tensor([[.5, -.5, -1.]])
        for method in ("myopic", "fitted", "direct"):
            logits = torch.tensor([[.2, .3, 15.]], requires_grad=True)
            loss = objective(logits, mask, score, method, .3)
            loss.backward()
            self.assertEqual(logits.grad[0, 2].item(), 0.)
            self.assertTrue(torch.isfinite(logits.grad).all())
        torch.manual_seed(1)
        actor = Pilot("both")
        x = torch.zeros(2, 3, WIDTH)
        x[1, 1:] = 60.
        logits = predict(actor, x)
        torch.testing.assert_close(logits[0, 0], logits[1, 0])


if __name__ == "__main__":
    torch.set_num_threads(1)
    unittest.main()
