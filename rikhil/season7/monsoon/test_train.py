"""CPU checks for the masked motion objective."""
import unittest
import torch
from train import augment, assess, objective, predictor


class Forecast(unittest.TestCase):
    def test_occluded_horizons_have_no_observation_or_gradient(self):
        pred = torch.ones(2, 3, 2, requires_grad=True)
        target = torch.zeros_like(pred)
        mask = torch.tensor([[1., 1., 1.], [1., 0., 0.]])
        loss = objective(pred, target, mask)
        loss.backward()
        target[1, 1:] = -50
        self.assertAlmostEqual(objective(pred.detach(), target, mask).item(), loss.item())
        self.assertEqual(pred.grad[1, 1:].abs().sum(), 0.)
        torch.testing.assert_close(pred.grad.sum(1)[0], pred.grad.sum(1)[1])
        stats = assess(pred, target, mask, [4, 8, 12])
        self.assertEqual(stats["count"], [2, 1, 1])
        self.assertEqual(stats["lateral"], [32., 64., 96.])

    def test_a_reflection_changes_only_the_transverse_components(self):
        x = torch.arange(10).reshape(2, 5).float()
        y = torch.arange(20).reshape(2, 5, 2).float()
        flags = torch.tensor([True, False])
        u, v = augment(x, y, [1, 3], flags)
        self.assertEqual(u[0].tolist(), [0., -1., 2., -3., 4.])
        torch.testing.assert_close(u[1], x[1])
        torch.testing.assert_close(v[1], y[1])
        torch.testing.assert_close(v[0, :, 1], -y[0, :, 1])
        torch.testing.assert_close(v[:, :, 0], y[:, :, 0])
        r, z = augment(u, v, [1, 3], flags)
        torch.testing.assert_close(r, x)
        torch.testing.assert_close(z, y)

    def test_model_capacity_and_shape(self):
        q = predictor(43, 11)
        self.assertEqual(sum(p.numel() for p in q.parameters()), 5542)
        self.assertEqual(tuple(q(torch.zeros(3, 43)).shape), (3, 11, 2))


if __name__ == "__main__":
    torch.set_num_threads(1)
    unittest.main()
