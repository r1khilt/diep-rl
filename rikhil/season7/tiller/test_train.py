"""Checks for the grouped estimator and the shared PPO rollout format."""
import base64
import copy
import unittest

import numpy as np
import torch

from learn import WIDTH, Pilot, leave_one_out, prepare, update


class Groups(unittest.TestCase):
    def test_siblings_share_a_baseline(self):
        r = np.array([[1., 1.], [1., 0.], [0., 0.], [0., -1.], [1., 1.], [1., 1.], [1., 1.], [1., 1.]])
        a = leave_one_out(r, 4)
        np.testing.assert_allclose(a, [2., 2/3, -2/3, -2., 0., 0., 0., 0.])
        # A common change in the starting difficulty has no effect.
        np.testing.assert_allclose(leave_one_out(r+5., 4), a)
        with self.assertRaises(ValueError):
            leave_one_out(r, 3)

    def test_unequal_lengths_and_skipped_groups(self):
        data = np.zeros((3, WIDTH+4), dtype="<f4")
        data[:, -1] = [1., .2, -.2]
        row = dict(lengths=[0, 0, 1, 2], frame=WIDTH+4, binary=base64.b64encode(data).decode())
        batch, mask = prepare(copy.deepcopy(row), {"group": 2, "starts": 1}, "rloo")
        self.assertEqual(mask.tolist(), [[1, 0], [1, 1]])
        self.assertEqual((batch[:, :, -2]*mask).tolist(), [[1., 0.], [-1., -1.]])
        row["lengths"] = [1, 0, 0, 2]
        with self.assertRaises(ValueError):
            prepare(row, {"group": 2, "starts": 1}, "rloo")

    def test_clipped_update_prefers_the_successful_action(self):
        for algorithm in ("rloo", "ppo"):
            torch.manual_seed(130)
            m = Pilot("both", 8, 0.)
            opt = torch.optim.Adam(m.parameters(), lr=.002)
            x = torch.zeros((4, 1, WIDTH))
            x[:, :, 0] = .5
            with torch.no_grad():
                output, v, _ = m(x)
                logp = output.log_softmax(-1)
            code = torch.tensor([1, 3, 1, 3])
            record = torch.cat((x[:, 0], torch.stack((code.float(), logp[torch.arange(4), 0, code],
                                v[:, 0], torch.tensor([1., -1., 1., -1.])), -1)), -1)
            row = dict(lengths=[1]*4, frame=WIDTH+4, binary=base64.b64encode(record.numpy()).decode())
            spec = dict(starts=1, group=2, rate=.002, entropy=0., epochs=3, max_kl=.04)
            batch, mask = prepare(row, spec, algorithm)
            metrics = update(m, opt, batch, mask, spec, algorithm, 0.)
            self.assertLess(metrics["error"], 1.e-5)
            after = m(x)[0]
            self.assertGreater(float((after[0, 0, 1]-after[0, 0, 3]).detach()), float(output[0, 0, 1]-output[0, 0, 3]))


if __name__ == "__main__":
    torch.set_num_threads(1)
    unittest.main()
