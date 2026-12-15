import unittest
import base64
import torch
from fit import unpack, fold_ids, frames, FEATURES, center, expectation, loss_control


class TestTree(unittest.TestCase):
    def test_replicate_only_when_no_choice(self):
        q = dict(history=[[64, [""]], None, [256, [""]], None],
                 rows=[[0, 100, 0], [-1, 400, -1000], [0, 450, 0],
                       [1, 299, 1000], [1, 111, 0]])
        y = unpack(q)
        self.assertEqual(list(y[0]), [0, 0, 0])
        self.assertAlmostEqual(y[1, 0], -1.18)
        self.assertAlmostEqual(y[1, 2], 1.18)
        self.assertEqual(list(y[2]), [1, 1, 1])
        q["rows"].pop()
        with self.assertRaises(ValueError):
            unpack(q)

    def test_folds_group_the_same_layout_and_ignore_order(self):
        seeds = [23, 22, 24, 22, 23, 24, 26, 26]
        idx = fold_ids(seeds)
        self.assertEqual(len(set(idx.tolist())), 3)
        self.assertTrue(torch.equal(idx, fold_ids(seeds[::-1]).flip(0)))
        for s in set(seeds):
            self.assertEqual(len({k for k, v in zip(idx.tolist(), seeds) if s == v}), 1)

    def test_expected_return_matches_enumeration_and_gradient_at_both_stages(self):
        a = torch.tensor([[.3, .2, -.4]], requires_grad=True)
        b = torch.tensor([[[1., 0., -1.], [0., -1., 1.], [-1., 1., 0.]]], requires_grad=True)
        y = torch.tensor([[[1., -1., 0.], [-1., 1., 1.], [0., 0., 0.]]])
        p, q = a.softmax(-1), b.softmax(-1)
        scalar = sum(p[0,i] * q[0,i,j] * y[0,i,j] for i in range(3) for j in range(3))
        value = expectation(a, b, y)
        self.assertAlmostEqual(value.item(), scalar.item())
        value.sum().backward()
        self.assertGreater(a.grad.abs().sum().item(), 0)
        self.assertGreater(b.grad.abs().sum().item(), 0)
        self.assertEqual(b.grad[0,2].abs().sum().item(), 0)
        self.assertAlmostEqual(loss_control(b, y).item(), loss_control(b + 4, y - 7).item())
        self.assertAlmostEqual(center(b).sum().item(), 0)

    def test_padded_frames_are_not_eligible(self):
        h = base64.b64encode(bytes([60])*FEATURES).decode()
        values, ends, mask = frames([None, (120, [h, h])])
        self.assertEqual(ends.tolist(), [0, 1])
        self.assertEqual(mask.tolist(), [False, True])
        self.assertEqual(values[1,1].sum().item(), FEATURES)
        self.assertEqual(values[1,2].sum().item(), 0)
        with self.assertRaises(ValueError):
            frames([(120, [""])])
        with self.assertRaises(ValueError):
            frames([(120, [h]*7)])


if __name__ == "__main__":
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    unittest.main()
