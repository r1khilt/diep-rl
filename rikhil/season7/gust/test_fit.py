"""Regression checks for the offline action value estimator."""
import base64
import unittest

import numpy as np
import torch

from fit import FEATURES, WIDTH, arrays, batch, dueling, returns


class Returns(unittest.TestCase):
    def test_potential_telescopes_and_padding_is_zero(self):
        phi = torch.tensor([[.3, -.1, .2], [.4, 0., 0.]])
        end = torch.tensor([1., -1.])
        active = torch.tensor([[True, True, True], [True, False, False]])
        action = torch.zeros_like(active, dtype=torch.long)
        expected = torch.tensor([[.7, 1.1, .8], [-1.4, 0., 0.]])
        torch.testing.assert_close(returns(phi, end, active, action), expected)
        online = torch.zeros((2, 3, 2))
        # When the sampled action stays greedy and trace=1, the target
        # bootstrap cancels and the result equals Monte Carlo exactly.
        torch.testing.assert_close(returns(phi, end, active, action, online, online, 1.), expected)

    def test_double_q_uses_online_choices_and_lagged_values(self):
        phi = torch.tensor([[.1, .3, 0.]])
        mask = torch.ones_like(phi, dtype=torch.bool)
        end = torch.tensor([1.])
        action = torch.tensor([[0, 0, 1]])
        online = torch.tensor([[[4., 2.], [1., 2.], [2., 1.]]])
        target = torch.tensor([[[9., 9.], [.4, .2], [-.6, .65]]])
        # Both later decisions are off-policy. No return beyond the
        # immediate bootstrap can enter the preceding step.
        expected = torch.tensor([[.4, -.9, 1.]])
        torch.testing.assert_close(returns(phi, end, mask, action, online, target, 1.), expected)
        action[0, 1] = 1
        corrected = returns(phi, end, mask, action, online, target, .5)
        # .3 - .1 + .2 + .5 * (-.9 - .2)
        torch.testing.assert_close(corrected, torch.tensor([[-.15, -.9, 1.]]))
        with self.assertRaises(ValueError):
            returns(phi, end, mask, action, online, target, 1.1)

    def test_value_offset_does_not_change_policy(self):
        advantage = torch.tensor([[[.3, -.4, .5, .2]]])
        shifted = dueling(advantage, torch.tensor([[.7]]))
        torch.testing.assert_close(shifted.mean(-1), torch.tensor([[.7]]))
        torch.testing.assert_close(shifted.argmax(-1), advantage.argmax(-1))
        torch.testing.assert_close(shifted, dueling(advantage + 1., torch.tensor([[.7]])))

    def test_matched_initial_states_quantization_and_masks(self):
        frame = base64.b64encode(np.full(FEATURES, -60, np.int8).tobytes()).decode()
        first = [28, 0, 1000, frame]
        second = [84, 0, 2000, frame]
        g = [(1720000000, 1, [(0, [first]), (1, [[28, 1, 1000, frame], second])])]
        data = arrays(g)
        x, action, phi, end, mask = batch(data, [0])
        self.assertEqual(tuple(x.shape), (2, 2, WIDTH))
        self.assertTrue((x[:, 0, :FEATURES] == -1).all())
        self.assertTrue((x[..., FEATURES:] == 0).all())
        self.assertEqual(mask.tolist(), [[True, False], [True, True]])
        self.assertEqual(action.tolist(), [[0, 0], [1, 0]])
        torch.testing.assert_close(phi[:, 0], torch.tensor([.01, .01]))
        self.assertEqual(end.tolist(), [0., 1.])
        first[1] = 2
        with self.assertRaises(ValueError):
            arrays(g)
        first[1] = 0
        first[2] = 2000
        with self.assertRaises(ValueError):
            arrays(g)


if __name__ == "__main__":
    unittest.main()
