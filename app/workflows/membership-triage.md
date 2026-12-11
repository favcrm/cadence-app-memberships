---
title: "Membership & loyalty triage brief: {{date}}"
goal: "One plain-text daily membership, loyalty, and past-due subscription brief from pasted notes"
label: Membership triage brief
inputs:
  date: { ask: "Review date (YYYY-MM-DD)", example: "2026-12-11" }
  notes: { ask: "Pasted past-due or loyalty notes", example: "1 manual Silver subscription past_due since 2026-12-05, 3 rewards queued" }
  writer: { ask: "Registered writer in the owner PM group" }
---

One text-only triage brief for a person to review. No step reads or
mutates live members, loyalty balances, or subscriptions.

## Draft membership triage brief: {{date}}
agent: {{writer}}
size: S
action: local.text.produce

Draft one plain-text membership and loyalty triage brief using only the quoted notes:
DATE: {{date}}
NOTES: {{notes}}

Follow `skills/subscription-triage/SKILL.md`: separate manual past-due records
from provider-billed plans, note any queued loyalty adjustments requiring an
audit reason, and list next follow-up steps cleanly. Do not claim any live
record was changed.

Return only the brief as one text/plain artifact through the authenticated
local run result envelope in the kickoff. At most 1,500 Unicode characters.
No fetching URLs, files or records, and no external provider calls.

### Acceptance
- [ ] one bounded plain-text triage brief
- [ ] exact date and subscription source distinctions preserved
- [ ] no unverified live loyalty or subscription mutation claim
