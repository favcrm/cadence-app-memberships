---
name: subscription-triage
description: Distinguish manual subscriptions from provider-billed subscriptions before pausing, resuming, or cancelling.
---

# Subscription Triage

1. Identify billing source (`manual` with `autoRenew = false` vs `stripe` / gateway provider).
2. Enable `pause_subscription` and `resume_subscription` only for manual records.
3. Require explicit operator confirmation before `cancel_subscription` (immediate for manual, period-end for provider-billed).
4. Surface disabled subscription modules cleanly when a merchant plan excludes Subscriptions.
