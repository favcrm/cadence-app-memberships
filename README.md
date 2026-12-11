# Memberships & Loyalty — Powered by FavCRM

A Cadence workspace app for managing member tiers, loyalty points and stamps, reward schemes, and manual or provider-billed subscriptions via FavCRM's public OAuth 2.1 MCP server (`https://api.favcrm.io/mcp/oauth`).

## Local Development

```bash
bun install
bun run typecheck
bun run build
bun run verify
bun run package
bun test
bun run dev
```

Navigate across sections locally with `?section=members`, `?section=tiers`, `?section=subscriptions`, or `?section=activity`.
