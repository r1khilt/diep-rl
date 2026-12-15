import base64
import unittest
import torch
from fit import Pilot, FEATURES, WIDTH, ACTIONS, arrays, objective, at_decision, train


def row(length, fill):
    frame = base64.b64encode(bytes([fill])*FEATURES).decode()
    return 1920000040+fill, 0, [frame]*length, [-1, 1]+[0]*(ACTIONS-2)


class TestTandem(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        torch.set_num_threads(1)
        torch.set_num_interop_threads(1)

    def test_paired_loss_ignores_common_offset(self):
        p = torch.tensor([[.2, 1., .6], [-.5, 0., .5]])
        y = torch.tensor([[0., 1., 0.], [-1., 0., 1.]])
        offset = torch.tensor([[1.], [-2.]])
        for method in ("paired", "centered"):
            torch.testing.assert_close(objective(p, y, method), objective(p+offset, y, method))
        self.assertNotEqual(objective(p, y, "raw"), objective(p+offset, y, "raw"))
        expected = ((-.2)**2 + .4**2 + (-.5)**2 + (-1.)**2)/4
        self.assertAlmostEqual(objective(p, y, "paired").item(), expected, places=6)
        with self.assertRaises(ValueError):
            objective(p, y, "other")

    def test_at_last_real_observation(self):
        x, end, _ = arrays([row(2, 2), row(8, 1)])
        self.assertEqual(tuple(x.shape), (2, 8, WIDTH))
        self.assertEqual(end.tolist(), [1, 7])
        net = Pilot("both", 32, prior=0)
        y = at_decision(net, x, end)
        x[0, 2:] = 50
        torch.testing.assert_close(y, at_decision(net, x, end))
        for i in range(2):
            logits = net(x[i:i+1, :end[i]+1].float()/60)[0]
            torch.testing.assert_close(y[i], logits[0, -1])

    def test_input_shape_and_content(self):
        for bad in (row(0, 0), row(9, 2), row(1, 121), (10, 0, ["QQ=="], [0]*11),
                    (10, 0, ["QQ=="], [0]), (10, 0, ["QQ=="], [3]*11)):
            with self.assertRaises(ValueError):
                arrays([bad])

    def test_seeded_fit_repeats_and_updates(self):
        data = arrays([row(1+i, i) for i in range(8)])
        a, left = train(data, 17, "paired", "both", 5)
        b, right = train(data, 17, "paired", "both", 5)
        self.assertEqual(left, right)
        self.assertEqual(a.export(8), b.export(8))
        self.assertLess(left[-1]["mse"], left[0]["mse"])


if __name__ == "__main__":
    unittest.main()
