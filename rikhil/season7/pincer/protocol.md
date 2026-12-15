# Pincer confirmation plan

Development used Tidal. The class survey and the first two movement tests chose Balanced Quay as the class baseline and an early vertical escape as the strongest movement opening in the 128-start training panel. Opening-only fitted trees chose that same escape on every training seat. Keep the simpler Early as the movement control. A second learner will choose whether and how to deploy new minions once visible projectiles threaten a reinforcement window. Compare this controller, Early and Balanced Quay in a paired 1,500-tick test on 48 new starts (1250400000 onward) in both seats against Tidal, Beacon and Intercept.

The primary question is whether the new minion controller beats the class-matched baseline against Tidal and achieves more wins than losses. Report a paired 95% start-level bootstrap for the gain. Also compare against Early to isolate the reinforcement decision. Keep the two other opponents separate and check exact repeats of results, times and final health. Use 16 new arena-layout starts (1250500000 onward) against Tidal as an exploratory placement check. A transfer claim needs contrasting opponents, not just distinct names.

Neither health nor speed break ties in these comparisons. Each draw earns half a point. Do not use confirmation outcomes to update an existing model.

For the reinforcement comparison, pick the highest cross-validated fitness among nonzero-step tree ensembles issuing at least 5% nonmodal held-out choices if available. Otherwise use the best nonzero-step model. Refit once before confirmation.
