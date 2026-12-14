---
app: memberships
title: Memberships & Loyalty
version: '0.1.4'
summary: Manage membership tiers, loyalty points and stamps, reward schemes, and recurring subscriptions through your connected FavCRM account.
needs:
  connections: []
  requires:
    contracts: {app-screens: [1], screen-records: [1], screen-startup: [1]}
listing:
  tagline: Manage tiers, loyalty balances, rewards, and subscriptions — Powered by FavCRM
  category: customers
  tags: [memberships, loyalty, points, subscriptions, favcrm]
  icon: assets/memberships.svg
  publisher:
    name: FavCRM
  about: Memberships & Loyalty gives your workspace an operational console for member lookup, tier enrolments, points and stamp adjustments, reward issuance, and manual versus provider-billed subscriptions — Powered by FavCRM. When a workspace owner connects FavCRM over public OAuth 2.1 MCP, Cadence displays live loyalty balances and membership status while keeping your customer profiles, reward ledger, and payment subscriptions in FavCRM without duplicating CRM records. Revoking access in Cadence or FavCRM disconnects immediately; no credentials are stored inside this app.
  can:
    - Search member profiles and inspect live tier, points, and stamp balances
    - Enrol free tiers safely and enforce explicit provider payment checks on paid tiers
    - Award points or stamps with mandatory audit reasons and issue reward vouchers to members
    - Track manual and Stripe-billed subscriptions with safe pause, resume, and cancel previews
  screenshots:
    - file: assets/screenshot-members.svg
      caption: Members overview with balances, tiers, and billing badges
    - file: assets/screenshot-subscriptions.svg
      caption: Manual vs Stripe-billed recurring subscriptions overview
  changes:
    - version: '0.1.4'
      notes:
        - Fix write-scope OAuth step-up to omit connection_id when sending required_scopes
    - version: '0.1.3'
      notes:
        - Degrade gracefully when loyalty scopes are omitted and gate membership vs loyalty writes independently
    - version: '0.1.2'
      notes:
        - Add Hong Kong Traditional Chinese (zh-HK) marketplace listing copy
    - version: '0.1.1'
      notes:
        - Align catalogue listing captions and capability bullets with schema limits
    - version: '0.1.0'
      notes:
        - Initial Powered by FavCRM release with members, tiers, reward schemes, audit activity, and subscription guardrails
  setup: []
  data:
    stores:
      - Member tiers, loyalty point/stamp ledgers, reward redemptions, and subscriptions stay in your connected FavCRM account
      - OAuth tokens are held by the Cadence host connector; this app stores no local credentials or databases
    personal: true
  i18n:
    zh-TW:
      title: 會員與積分獎賞
      tagline: 統一管理會員等級、積分獎賞與週期會籍 — Powered by FavCRM
      summary: 透過已連結的 FavCRM 帳戶，集中管理會員等級、積分印花發放、獎賞兌換與週期性會籍狀態。
      about: 會員與積分獎賞為您的工作區提供會員名單查詢、等級入會、積分與印花調整、獎賞發放以及手動或自動扣款週期會籍的操作介面 — Powered by FavCRM。透過公開 OAuth 2.1 MCP 連結 FavCRM 後，Cadence 即時顯示積分與會籍狀態，客戶檔案、獎賞帳本與付款訂閱仍安全保留於 FavCRM，不進行重複 CRM 同步。
      can:
        - 搜尋會員檔案並檢視即時會員等級、積分與印花餘額
        - 安全辦理免費等級入會，對付費等級嚴格檢查付款結帳要求
        - 發放積分或印花時強制填寫審計原因，並支援批量發放獎賞禮遇
        - 區分手動與支付商（Stripe）會籍，提供安全暫停、恢復及取消前影響確認
    zh-HK:
      title: 會員與積分獎賞
      tagline: 集中管理會員等級、積分獎賞及週期會籍 — Powered by FavCRM
      summary: 透過已連結的 FavCRM 帳戶，統一管理會員等級、積分印花發放、獎賞方案及手動與 Stripe 週期會籍，即時掌握會員餘額與審計紀錄。
      about: 會員與積分獎賞為您的工作區提供會員名單查詢、等級入會、積分與印花調整、獎賞發放以及手動與支付商扣款週期會籍的統一控制台 — Powered by FavCRM。透過公開 OAuth 2.1 MCP 連結 FavCRM 後，Cadence 會即時顯示最新積分、獎賞與會籍狀態，同時將客戶檔案、獎賞帳本及收費訂閱紀錄安全保留於 FavCRM，絕不進行重複 CRM 同步。撤銷授權即可即時中斷連線，本應用程式不會儲存任何憑證。
      can:
        - 搜尋會員檔案並即時查閱會員等級、積分與印花餘額
        - 安全辦理免費等級入會，對付費等級嚴格執行付款結帳檢查
        - 發放積分或印花時強制填寫審計原因，並向會員發放獎賞禮遇
        - 區分手動與 Stripe 支付商會籍，提供安全暫停、恢復及到期取消預覽
---

# Memberships & Loyalty — Powered by FavCRM

A generic membership, loyalty, and subscription console for Cadence workspaces,
backed by FavCRM's public OAuth 2.1 + Streamable HTTP MCP endpoint
(`https://api.favcrm.io/mcp/oauth`).

## Architecture & Trust Boundary

- **FavCRM as single source of truth:** Member records, loyalty ledgers,
  reward offers, and subscriptions stay anchored in FavCRM without duplicating
  or auto-merging Cadence CRM databases.
- **Progressive OAuth 2.1 scopes:** Connects read-only first (`contacts:read`,
  `membership:read`, `loyalty:read`, `audit:read`) and requests write scopes
  (`membership:write`, `loyalty:write`) via explicit owner consent when mutations
  are enabled.
- **Subscription provider guardrails:** Manual records (`autoRenew = false`)
  support pause/resume; provider-billed (Stripe/gateway) subscriptions keep
  billing pauses inside the payment gateway and schedule cancellations cleanly
  at period end.
