"""Small, synthetic invariants for the Towline learner. No archives required."""
import unittest
from unittest.mock import patch
import torch
import train as t


class TestTowline(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        torch.set_num_threads(1)
        torch.manual_seed(t.SEED)

    def test_mask_permutation_and_padding(self):
        for k in ('both', 'attention', 'mean', 'memory'):
            model = t.Policy(k)
            x = torch.randint(-50, 51, (3, 2, t.FEATURES), dtype=torch.int8)
            x[..., t.DIM::t.TOKEN] = 0
            x[1:, :, t.DIM] = 63
            x[1:, :, t.DIM + t.TOKEN] = 63
            tokens = x[..., t.DIM:].reshape(3, 2, t.UNITS, t.TOKEN)
            y = model(x)
            self.assertTrue(y.isfinite().all())
            # Neither padded tokens nor their order can change the answer.
            tokens[..., 2:, 1:] = -126
            tokens[0, ..., 1:] = 126
            tokens.copy_(tokens.flip(-2))
            torch.testing.assert_close(model(x), y, rtol=1e-5, atol=1e-6)
            model(x).sum().backward()
            self.assertTrue(all(p.grad is not None and p.grad.isfinite().all() for p in model.parameters()))

    def test_reflection_maps_both_observations_and_return_columns(self):
        x = torch.arange(t.FEATURES, dtype=torch.int8).repeat(2, 2, 1)
        x[:, 0, 31] = 0
        x[:, 1, 31] = torch.tensor([t.LEFT, t.RIGHT])
        y = torch.arange(t.COUNT).repeat(2, 1)
        flipped, scores = t.reflect(x, y)
        self.assertEqual(flipped[:, 1, 31].tolist(), [t.RIGHT, t.LEFT])
        self.assertEqual(scores[0].tolist(), [0, 1, 3, 2, 4, 5])
        self.assertTrue(flipped[..., 4].eq(-4).all())
        self.assertTrue(flipped[..., t.DIM + 2].eq(-t.DIM - 2).all())
        self.assertTrue(flipped[..., t.DIM + 1].eq(t.DIM + 1).all())
        restored, targets = t.reflect(flipped, scores)
        self.assertTrue(x.equal(restored) and y.equal(targets))

    def test_out_of_fold_continuations_and_terminal_branches(self):
        # The hidden label below is a test sentinel, never a real feature.
        a = torch.zeros(6, t.COUNT + 1, t.FEATURES, dtype=torch.int8)
        groups = torch.arange(6) % 3
        a[:, 0, 1] = groups
        y = torch.arange(t.COUNT).expand(6, t.COUNT, t.COUNT).float()
        valid = torch.ones(6, t.COUNT, dtype=torch.bool)
        valid[:, 1] = False
        def fit(kind, phase, x, z, seed, hp):
            held = seed - t.SEED - 80
            self.assertEqual((kind, phase), ('both', 'late'))
            self.assertFalse((x[:, 0, 1] == held).any())
            self.assertEqual(len(x), 4 * (t.COUNT-1))
            def infer(inputs):
                self.assertTrue((inputs[:, 0, 1] == held).all())
                logits = torch.zeros(len(inputs), t.COUNT)
                logits[:, 2+held] = 1
                return logits
            return infer, None
        with patch.object(t, 'fit', fit):
            v, actions = t.continuation(t.later(a, y, valid, groups), y, t.PARAMS)
        expected = (groups + 2).unsqueeze(-1).expand_as(actions).clone()
        expected[:, 1] = 0
        self.assertTrue(actions.equal(expected))
        self.assertTrue(v.equal(expected.float()))

    def test_objective_rejects_common_difficulty_and_ties_keep_pilot(self):
        x, y = torch.randn(9, t.COUNT), torch.randn(9, t.COUNT)
        d = torch.randn(9, 1)
        torch.testing.assert_close(t.objective(x, y), t.objective(x+d, y-d))
        self.assertTrue(t.pick(torch.zeros_like(x), 0).eq(0).all())
        x = torch.zeros(2, t.COUNT)
        x[:, 1] = torch.tensor([.03, .04])
        self.assertEqual(t.pick(x, .035).tolist(), [0, 1])

    def test_evaluation_partitions_cannot_train(self):
        for name in ('newstarts', 'newactors', 'check', 'shift'):
            with self.assertRaises(AssertionError):
                t.train(name)
            with self.assertRaises(AssertionError):
                t.parse({'stage': name, 'actions': t.ACTIONS})


if __name__ == '__main__':
    unittest.main()
