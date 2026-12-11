---
name: loyalty-adjustment
description: Require explicit audit reasons and write-scope consent before crediting points, stamps, or issuing rewards.
---

# Loyalty Adjustment Guardrails

1. Confirm `membership:write` and `loyalty:write` are granted before any adjustment.
2. Require a clear human-readable `reason` for every `earn_loyalty_points` credit.
3. Never bypass `PAYMENT_REQUIRED` errors silently on paid tier enrolments.
4. Always re-fetch live balances from the provider after mutation.
