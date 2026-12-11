import {
  FAVCRM_MEMBERSHIPS_READ_SCOPES,
  FAVCRM_MEMBERSHIPS_SCOPES,
  FAVCRM_PUBLIC_MCP_ENDPOINT,
} from "./favcrm-mcp-adapter";
import type { McpConnectionSummary } from "./types";

export const SYNTHETIC_CONNECTION_READ_ONLY: McpConnectionSummary = {
  id: "conn_favcrm_memberships_ro",
  name: "FavCRM",
  endpoint_url: FAVCRM_PUBLIC_MCP_ENDPOINT,
  status: "active",
  revision: 1,
  oauth_scopes: [...FAVCRM_MEMBERSHIPS_READ_SCOPES],
  oauth_resource_url: FAVCRM_PUBLIC_MCP_ENDPOINT,
};

export const SYNTHETIC_CONNECTION_FULL: McpConnectionSummary = {
  id: "conn_favcrm_memberships_rw",
  name: "FavCRM",
  endpoint_url: FAVCRM_PUBLIC_MCP_ENDPOINT,
  status: "active",
  revision: 2,
  oauth_scopes: [...FAVCRM_MEMBERSHIPS_SCOPES],
  oauth_resource_url: FAVCRM_PUBLIC_MCP_ENDPOINT,
};

export function createSyntheticMembershipsAdapter(
  options: { readOnlyScope?: boolean; subscriptionsDisabled?: boolean } = {},
) {
  const tiers = [
    {
      id: "tier_free",
      name: "Community Member",
      description: "Complimentary access & point earning (1 pt / HK$10)",
      priceMinor: 0,
      currency: "HKD",
      billingCycle: "free",
      memberCount: 1,
      isDefault: true,
      isActive: true,
    },
    {
      id: "tier_silver",
      name: "Silver Studio",
      description: "2 monthly studio credits, 1.5x points & priority booking",
      priceMinor: 38000,
      currency: "HKD",
      billingCycle: "monthly",
      memberCount: 2,
      isDefault: false,
      isActive: true,
    },
    {
      id: "tier_gold",
      name: "Gold VIP",
      description: "5 monthly credits, 2x points & complimentary guest pass",
      priceMinor: 68000,
      currency: "HKD",
      billingCycle: "monthly",
      memberCount: 1,
      isDefault: false,
      isActive: true,
    },
  ];

  const members = [
    {
      id: "acc_amy",
      name: "Amy Cheung",
      email: "amy.cheung@example.hk",
      phone: "+852 9123 4401",
      lifeStage: "VIP",
      tierId: "tier_gold",
      tierName: "Gold VIP",
      points: 1240,
      stamps: 8,
      credits: 2,
      createdAt: "2026-04-12",
    },
    {
      id: "acc_benny",
      name: "Benny Ho",
      email: "benny.ho@example.hk",
      phone: "+852 9388 1029",
      lifeStage: "Member",
      tierId: "tier_silver",
      tierName: "Silver Studio",
      points: 420,
      stamps: 4,
      credits: 1,
      createdAt: "2026-06-19",
    },
    {
      id: "acc_chloe",
      name: "Chloe Ng",
      email: "chloe.ng@example.hk",
      phone: "+852 6774 2210",
      lifeStage: "Member",
      tierId: "tier_silver",
      tierName: "Silver Studio",
      points: 610,
      stamps: 9,
      credits: 0,
      createdAt: "2026-07-04",
    },
    {
      id: "acc_derek",
      name: "Derek Lam",
      email: "derek.lam@example.hk",
      phone: "+852 9411 7782",
      lifeStage: "Active",
      tierId: "tier_free",
      tierName: "Community Member",
      points: 180,
      stamps: 2,
      credits: 0,
      createdAt: "2026-09-23",
    },
    {
      id: "acc_elaine",
      name: "Elaine Kwok",
      email: "elaine.kwok@example.hk",
      phone: "+852 6102 8834",
      lifeStage: "Lead",
      tierId: null,
      tierName: null,
      points: 50,
      stamps: 1,
      credits: 0,
      createdAt: "2026-11-15",
    },
  ];

  const schemes = [
    {
      id: "rew_welcome",
      name: "Member Welcome Gift (HK$80 Credit)",
      description: "Complimentary voucher for newly enrolled members",
      type: "Voucher",
      pointsRequired: 0,
      stampsRequired: 0,
      issuedCount: 28,
      isActive: true,
    },
    {
      id: "rew_10stamps",
      name: "Free 60m Consultation / Court Pass",
      description: "Redeem at 10 stamps collected",
      type: "Stamp Card",
      pointsRequired: 0,
      stampsRequired: 10,
      issuedCount: 14,
      isActive: true,
    },
    {
      id: "rew_500pts",
      name: "HK$100 Loyalty Cash Voucher",
      description: "Redeem 500 points across bookings or studio store",
      type: "Points Redemption",
      pointsRequired: 500,
      stampsRequired: 0,
      issuedCount: 19,
      isActive: true,
    },
  ];

  const subscriptions = [
    {
      id: "sub_01",
      accountId: "acc_amy",
      memberName: "Amy Cheung",
      tierId: "tier_gold",
      tierName: "Gold VIP",
      provider: "stripe",
      billingCycle: "monthly",
      amount: 680,
      currency: "HKD",
      autoRenew: true,
      status: "active",
      currentPeriodStart: "2026-12-12",
      currentPeriodEnd: "2027-01-12",
    },
    {
      id: "sub_02",
      accountId: "acc_benny",
      memberName: "Benny Ho",
      tierId: "tier_silver",
      tierName: "Silver Studio",
      provider: "manual",
      billingCycle: "monthly",
      amount: 380,
      currency: "HKD",
      autoRenew: false,
      status: "past_due",
      currentPeriodStart: "2026-11-05",
      currentPeriodEnd: "2026-12-05",
    },
    {
      id: "sub_03",
      accountId: "acc_chloe",
      memberName: "Chloe Ng",
      tierId: "tier_silver",
      tierName: "Silver Studio",
      provider: "manual",
      billingCycle: "monthly",
      amount: 380,
      currency: "HKD",
      autoRenew: false,
      status: "active",
      currentPeriodStart: "2026-12-04",
      currentPeriodEnd: "2027-01-04",
    },
  ];

  const auditLogs = [
    {
      id: "aud_01",
      createdAt: "2026-12-11T16:40:00Z",
      category: "loyalty",
      action: "earn_loyalty_points",
      resource: "loyalty",
      resourceId: "acc_amy",
      targetName: "Amy Cheung",
      summary: "+100 points · Workshop check-in bonus",
      outcome: "success",
    },
    {
      id: "aud_02",
      createdAt: "2026-12-11T14:15:00Z",
      category: "subscription",
      action: "pause_subscription",
      resource: "subscriptions",
      resourceId: "sub_02",
      targetName: "Benny Ho",
      summary: "Manual subscription marked past_due awaiting bank FPS transfer",
      outcome: "success",
    },
    {
      id: "aud_03",
      createdAt: "2026-12-10T18:05:00Z",
      category: "reward",
      action: "issue_rewards",
      resource: "rewards",
      resourceId: "rew_welcome",
      targetName: "Chloe Ng (+1)",
      summary: "Issued Member Welcome Gift",
      outcome: "success",
    },
    {
      id: "aud_04",
      createdAt: "2026-12-09T11:20:00Z",
      category: "membership",
      action: "enrol_membership",
      resource: "membership",
      resourceId: "acc_derek",
      targetName: "Derek Lam",
      summary: "Enrolled in Community Member (Free)",
      outcome: "success",
    },
  ];

  const ok = (data: unknown) => ({
    is_error: false,
    content: [{ type: "text", text: JSON.stringify({ data }) }],
  });
  const err = (text: string) => ({
    is_error: true,
    content: [{ type: "text", text }],
  });

  return {
    callTool(toolName: string, args: Record<string, unknown> = {}) {
      if (toolName === "search_members") {
        const q = String(args.search ?? "").trim().toLowerCase();
        const items = q
          ? members.filter((m) =>
              `${m.name} ${m.email ?? ""} ${m.phone ?? ""}`.toLowerCase().includes(q),
            )
          : members;
        return ok({ items, total: items.length });
      }
      if (toolName === "list_tiers") {
        return ok(tiers);
      }
      if (toolName === "list_reward_schemes") {
        return ok(schemes);
      }
      if (toolName === "get_loyalty_balance") {
        const m = members.find((x) => x.id === args.accountId);
        if (!m) return ok(null);
        if (!m.tierId) {
          return ok({ membership: null, points: m.points, stamps: m.stamps, credits: m.credits });
        }
        return ok({
          tierId: m.tierId,
          tierName: m.tierName,
          status: "active",
          memberSince: m.createdAt,
          expiresAt: "2027-04-12",
          points: m.points,
          stamps: m.stamps,
          credits: m.credits,
          lifetimePoints: m.points + 240,
        });
      }
      if (toolName === "list_subscriptions") {
        if (options.subscriptionsDisabled) {
          return err("Module 'subscriptions' is disabled for this workspace plan (MODULE_DISABLED).");
        }
        const status = args.status ? String(args.status) : null;
        const items = status ? subscriptions.filter((s) => s.status === status) : subscriptions;
        return ok({ items, total: items.length });
      }
      if (toolName === "list_audit_logs") {
        return ok({ items: auditLogs });
      }

      if (options.readOnlyScope) {
        return err("Missing required write scope (membership:write / loyalty:write).");
      }

      if (toolName === "enrol_membership") {
        const m = members.find((x) => x.id === args.accountId);
        const tr = tiers.find((x) => x.id === args.tierId);
        if (!m || !tr) return err("Member or tier not found.");
        if (tr.priceMinor > 0) {
          return ok({ error: "PAYMENT_REQUIRED", tierId: tr.id });
        }
        m.tierId = tr.id;
        m.tierName = tr.name;
        auditLogs.unshift({
          id: "aud_" + (auditLogs.length + 1),
          createdAt: new Date().toISOString(),
          category: "membership",
          action: "enrol_membership",
          resource: "membership",
          resourceId: m.id,
          targetName: m.name,
          summary: `Enrolled in ${tr.name}`,
          outcome: "success",
        });
        return ok({ membershipId: "ms_" + Date.now(), tierId: tr.id, status: "active" });
      }

      if (toolName === "earn_loyalty_points") {
        const m = members.find((x) => x.id === args.accountId);
        const amt = Number(args.amount ?? 0);
        const field = args.field === "stamps" ? "stamps" : "points";
        const reason = String(args.reason ?? "").trim();
        if (!m || !Number.isFinite(amt) || amt <= 0) return err("Invalid amount or member.");
        if (field === "stamps") m.stamps += amt;
        else m.points += amt;
        auditLogs.unshift({
          id: "aud_" + (auditLogs.length + 1),
          createdAt: new Date().toISOString(),
          category: "loyalty",
          action: "earn_loyalty_points",
          resource: "loyalty",
          resourceId: m.id,
          targetName: m.name,
          summary: `+${amt} ${field}${reason ? ` · ${reason}` : ""}`,
          outcome: "success",
        });
        return ok({ ok: true, points: m.points, stamps: m.stamps });
      }

      if (toolName === "issue_rewards") {
        const ids = Array.isArray(args.memberIds) ? args.memberIds.map(String) : [];
        const rew = schemes.find((r) => r.id === args.giftOfferId);
        if (rew) rew.issuedCount += ids.length;
        auditLogs.unshift({
          id: "aud_" + (auditLogs.length + 1),
          createdAt: new Date().toISOString(),
          category: "reward",
          action: "issue_rewards",
          resource: "rewards",
          resourceId: String(args.giftOfferId ?? ""),
          targetName: `${ids.length} member(s)`,
          summary: `Issued ${rew?.name ?? args.giftOfferId}`,
          outcome: "success",
        });
        return ok({ issuedCount: ids.length });
      }

      if (toolName === "create_subscription") {
        const m = members.find((x) => x.id === args.accountId);
        const tr = tiers.find((x) => x.id === args.tierId) ?? tiers[1];
        if (!m) return err("Member not found.");
        const created = {
          id: "sub_" + (subscriptions.length + 1),
          accountId: m.id,
          memberName: m.name,
          tierId: tr.id,
          tierName: tr.name,
          provider: "manual",
          billingCycle: String(args.billingCycle ?? "monthly"),
          amount: Number(args.amount ?? tr.priceMinor / 100),
          currency: String(args.currency ?? "HKD"),
          autoRenew: false,
          status: "active",
          currentPeriodStart: "2026-12-11",
          currentPeriodEnd: "2027-01-11",
        };
        subscriptions.unshift(created);
        auditLogs.unshift({
          id: "aud_" + (auditLogs.length + 1),
          createdAt: new Date().toISOString(),
          category: "subscription",
          action: "create_subscription",
          resource: "subscriptions",
          resourceId: created.id,
          targetName: m.name,
          summary: `Created manual ${created.billingCycle} subscription (${created.tierName})`,
          outcome: "success",
        });
        return ok({ subscription: created });
      }

      if (toolName === "pause_subscription" || toolName === "resume_subscription") {
        const sub = subscriptions.find((s) => s.id === args.subscriptionId);
        if (!sub) return err("Subscription not found.");
        if (sub.provider !== "manual") {
          return err("Provider-billed subscriptions cannot be paused or resumed via MCP.");
        }
        sub.status = toolName === "pause_subscription" ? "past_due" : "active";
        return ok({ subscription: sub });
      }

      if (toolName === "cancel_subscription") {
        const sub = subscriptions.find((s) => s.id === args.subscriptionId);
        if (!sub) return err("Subscription not found.");
        sub.status = "cancelled";
        return ok({ subscription: sub });
      }

      return err(`Unknown synthetic tool: ${toolName}`);
    },
  };
}
