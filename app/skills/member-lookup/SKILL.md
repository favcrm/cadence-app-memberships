---
name: member-lookup
description: Read-only lookup of member profiles, tier status, and loyalty balances while keeping CRM databases decoupled.
---

# Member Lookup

1. Query `search_members` and `get_loyalty_balance` over the connected provider.
2. Never use OAuth-disallowed booking history filters.
3. Keep member balances anchored in the external provider without writing shadow CRM duplicates.
