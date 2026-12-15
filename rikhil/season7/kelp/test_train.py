import unittest
import torch
from train import preference


class Preferences(unittest.TestCase):
    def setUp(self):
        self.outcomes = torch.tensor([1., 1., 0., -1.])
        self.valid = torch.tensor([[1, 1, 0], [1, 1, 0], [1, 1, 1], [1, 0, 0]]).bool()

    def test_matched_pairs_only(self):
        self.assertRaises(AssertionError, preference, torch.zeros(4, 3), torch.zeros(4), self.valid, "mean")
        for mode in ["sum", "mean"]:
            value = torch.zeros(4, 3, requires_grad=True)
            loss, n = preference(value, self.outcomes, self.valid, mode)
            self.assertEqual(n, 5)
            self.assertAlmostEqual(loss.item(), .69314718, places=6)
            loss.backward()
            self.assertTrue((value.grad[0, :2] < 0).all())
            self.assertTrue((value.grad[0] == value.grad[1]).all())
            self.assertGreater(value.grad[-1, 0], 0)
            self.assertEqual(int(value.grad[~self.valid].count_nonzero()), 0)

    def test_normalization(self):
        v = torch.tensor([.5, .2, -.1, -.3])[:, None].repeat(1, 3)
        loss, _ = preference(v, self.outcomes, self.valid, "mean")
        repeated, _ = preference(v.repeat(1, 3), self.outcomes, self.valid.repeat(1, 3), "mean")
        total, _ = preference(v, self.outcomes, self.valid, "sum")
        self.assertAlmostEqual(loss.item(), repeated.item(), places=6)
        self.assertNotAlmostEqual(loss.item(), total.item(), places=4)
        self.assertLess(loss.item(), .69314)

    def test_group_boundaries(self):
        v = torch.randn(4, 3, generator=torch.Generator().manual_seed(731))
        for mode in ["sum", "mean"]:
            loss, n = preference(v, self.outcomes, self.valid, mode)
            alt, m = preference(-v, -self.outcomes, self.valid, mode)
            both, count = preference(torch.cat([v, -v]), torch.cat([self.outcomes, -self.outcomes]),
                                     torch.cat([self.valid, self.valid]), mode)
            self.assertEqual(n+m, count)
            self.assertAlmostEqual(alt.item(), loss.item(), places=6)
            self.assertAlmostEqual(both.item(), loss.item(), places=6)


if __name__ == "__main__":
    unittest.main()
