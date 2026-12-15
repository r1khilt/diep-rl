# Keel qualification and fresh comparison

The development probes suggested keeping the parent cursor at full rate,
and advancing aggressively even when the opposing Factory has visible
minions. The move-only screen included 11 settings and Bastion. A separate
irregular screen applies its changes only after inconsistent camera gaps.

Advance the best three nonbaseline settings per screen, by score plus
0.12 times the mean terminal health fraction difference. Each health
difference is rounded to thousandths before averaging. A win earns one
point and a draw half a point. Keep both seats and both opponents on every
start. Use no labels or health margins in the controller.

1. Compare the three pursuit settings and Bastion in standard, open and
arena layouts at full rate, 16 starts per mode at 1360100000. Use a
1,100-tick cap. Lock the highest ranking new setting, even if it falls
behind Bastion. Keep Bastion in the report.
2. Hold that setting fixed until gaps become irregular. Compare the three
irregular finalists and returning to Bastion after irregularity, on
16 starts per mode at 1360200000 (open lag, center jitter, center burst).
Same cap and rank. Retain the best new irregular option for the experiment.
3. Freeze the resulting configuration before either comparison below.
Compare against unmodified Bastion with a 1,500-tick cap. The two main
comparisons are paired scores against Quay and Pincer together, each
with 40 new starts per mode. Use full-rate center, open and arena at
1361000000, and irregular open lag, center jitter and center burst at
1362000000. Resample starts within mode, preserving both seats and
opponents. Report 95% intervals from 4,000 replicates, and a 97.5%
interval for each main endpoint to account for the two comparisons.
Require a positive adjusted lower bound to claim improvement.

Check regular two-tick and non-Factory command preservation separately.
All development and confirmation starts are disjoint. Additional matchups,
timing variants or comparisons after confirmation are exploratory.

## Follow-up after confirmation

The first full-rate panel had a positive estimate in every mode and both
opponent groups, yet its interval crossed zero. Irregular play was tied.
Repeat only the full-rate comparison on 128 completely new starts per mode
beginning at 1364000000. Use exactly the frozen configuration, seats,
rivals, layouts and cap from the first confirmation. Report the paired
95% interval across the full-rate panel alone without pooling or retuning.
This is an exploratory follow-up chosen after seeing the two main results.
