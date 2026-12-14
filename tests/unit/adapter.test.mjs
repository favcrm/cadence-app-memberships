import { describe, expect, test } from "bun:test";
import {
  createFavcrmMcpAdapter,
  FAVCRM_PUBLIC_MCP_ENDPOINT,
  filterAuditLogs,
  filterMembers,
  filterSubscriptions,
  formatMoney,
  hasMembershipsReadScope,
  hasMembershipsWriteScope,
  hasLoyaltyReadScope,
  hasMembershipWriteScope,
  hasLoyaltyWriteScope,
  isManualSubscription,
  isModuleDisabledError,
  isPaymentRequiredError,
  resolveFavCrmConnection,
} from "../../src/domain/favcrm-mcp-adapter.ts";
import {
  createSyntheticMembershipsAdapter,
  SYNTHETIC_CONNECTION_FULL,
  SYNTHETIC_CONNECTION_READ_ONLY,
} from "../../src/domain/fixtures.ts";

function fakeHostCall(runner) {
  const calls = [];
  const fn = async (verb, args) => {
    calls.push({ verb, args });
    if (verb === "mcp.connections.list") {
      return { connections: [SYNTHETIC_CONNECTION_FULL] };
    }
    if (verb === "mcp.call" || verb === "mcp.write") {
      const toolName = args.arguments?.toolName ?? args.tool_name;
      const toolArgs = args.arguments?.arguments ?? args.arguments ?? {};
      const result = runner.callTool(toolName, toolArgs);
      return { ok: !result.is_error, result };
    }
    if (verb === "mcp.connect") {
      return { started: false, connected: true };
    }
    throw new Error(`Unexpected verb: ${verb}`);
  };
  fn.calls = calls;
  return fn;
}

describe("Memberships & Loyalty MCP adapter & domain helpers", () => {
  test("scope helpers and connection resolution respect read vs write boundaries", () => {
    expect(hasMembershipsReadScope(SYNTHETIC_CONNECTION_READ_ONLY)).toBe(true);
    expect(hasLoyaltyReadScope(SYNTHETIC_CONNECTION_READ_ONLY)).toBe(true);
    expect(hasMembershipsWriteScope(SYNTHETIC_CONNECTION_READ_ONLY)).toBe(false);
    expect(hasMembershipWriteScope(SYNTHETIC_CONNECTION_READ_ONLY)).toBe(false);
    expect(hasLoyaltyWriteScope(SYNTHETIC_CONNECTION_READ_ONLY)).toBe(false);
    expect(hasMembershipsWriteScope(SYNTHETIC_CONNECTION_FULL)).toBe(true);
    expect(hasMembershipWriteScope(SYNTHETIC_CONNECTION_FULL)).toBe(true);
    expect(hasLoyaltyWriteScope(SYNTHETIC_CONNECTION_FULL)).toBe(true);

    const membershipOnlyWrite = {
      ...SYNTHETIC_CONNECTION_READ_ONLY,
      oauth_scopes: ["contacts:read", "membership:read", "membership:write"],
    };
    expect(hasLoyaltyReadScope(membershipOnlyWrite)).toBe(false);
    expect(hasMembershipWriteScope(membershipOnlyWrite)).toBe(true);
    expect(hasLoyaltyWriteScope(membershipOnlyWrite)).toBe(false);
    expect(hasMembershipsWriteScope(membershipOnlyWrite)).toBe(false);

    const loyaltyOnlyWrite = {
      ...SYNTHETIC_CONNECTION_READ_ONLY,
      oauth_scopes: ["contacts:read", "membership:read", "loyalty:read", "loyalty:write"],
    };
    expect(hasMembershipWriteScope(loyaltyOnlyWrite)).toBe(false);
    expect(hasLoyaltyWriteScope(loyaltyOnlyWrite)).toBe(true);
    expect(hasMembershipsWriteScope(loyaltyOnlyWrite)).toBe(false);

    expect(resolveFavCrmConnection([]).state).toBe("unconnected");
    expect(
      resolveFavCrmConnection([
        {
          id: "c1",
          endpoint_url: FAVCRM_PUBLIC_MCP_ENDPOINT,
          status: "active",
          oauth_scopes: ["contacts:read"],
        },
      ]).state,
    ).toBe("scope_missing");
    expect(resolveFavCrmConnection([SYNTHETIC_CONNECTION_READ_ONLY]).state).toBe("active");
  });

  test("enrolMembership surfaces PAYMENT_REQUIRED on paid tiers and allows free tiers", async () => {
    const adapter = createFavcrmMcpAdapter(fakeHostCall(createSyntheticMembershipsAdapter()));
    const conn = { id: SYNTHETIC_CONNECTION_FULL.id, revision: 2 };

    await expect(
      adapter.enrolMembership(conn, { accountId: "acc_elaine", tierId: "tier_gold" }),
    ).rejects.toThrow("PAYMENT_REQUIRED");

    const ok = await adapter.enrolMembership(conn, {
      accountId: "acc_elaine",
      tierId: "tier_free",
    });
    expect(ok.status).toBe("active");
    expect(ok.tierId).toBe("tier_free");
  });

  test("earnLoyaltyPoints requires audit reason and credits member balances", async () => {
    const adapter = createFavcrmMcpAdapter(fakeHostCall(createSyntheticMembershipsAdapter()));
    const conn = { id: SYNTHETIC_CONNECTION_FULL.id, revision: 2 };

    await expect(
      adapter.earnLoyaltyPoints(conn, {
        accountId: "acc_amy",
        field: "points",
        amount: 50,
        reason: "   ",
      }),
    ).rejects.toThrow(/reason/i);

    await adapter.earnLoyaltyPoints(conn, {
      accountId: "acc_amy",
      field: "points",
      amount: 50,
      reason: "Studio check-in",
    });
    const balance = await adapter.getLoyaltyBalance(conn, "acc_amy");
    expect(balance.points).toBe(1290);
  });

  test("subscription helpers enforce Manual vs Provider-billed guardrails and module-disabled detection", async () => {
    const subsOnly = createFavcrmMcpAdapter(fakeHostCall(createSyntheticMembershipsAdapter()));
    const conn = { id: SYNTHETIC_CONNECTION_FULL.id, revision: 2 };
    const list = await subsOnly.listSubscriptions(conn);
    const stripeSub = list.find((s) => s.id === "sub_01");
    const manualSub = list.find((s) => s.id === "sub_02");
    expect(isManualSubscription(stripeSub)).toBe(false);
    expect(isManualSubscription(manualSub)).toBe(true);

    await expect(subsOnly.pauseSubscription(conn, "sub_01")).rejects.toThrow(/cannot be paused/i);
    await subsOnly.resumeSubscription(conn, "sub_02");

    const disabledAdapter = createFavcrmMcpAdapter(
      fakeHostCall(createSyntheticMembershipsAdapter({ subscriptionsDisabled: true })),
    );
    let capturedErr = null;
    try {
      await disabledAdapter.listSubscriptions(conn);
    } catch (e) {
      capturedErr = e;
    }
    expect(isModuleDisabledError(capturedErr)).toBe(true);
    expect(isPaymentRequiredError(new Error("PAYMENT_REQUIRED"))).toBe(true);
    expect(formatMoney(380, "HKD")).toBe("HK$380");
  });

  test("filter helpers filter members, subscriptions, and audit logs deterministically", async () => {
    const adapter = createFavcrmMcpAdapter(fakeHostCall(createSyntheticMembershipsAdapter()));
    const conn = { id: SYNTHETIC_CONNECTION_FULL.id, revision: 2 };
    const members = await adapter.searchMembers(conn);
    const subs = await adapter.listSubscriptions(conn);
    const logs = await adapter.listAuditLogs(conn);

    expect(filterMembers(members, "benny", "past_due", subs).length).toBe(1);
    expect(filterMembers(members, "", "no_tier", subs).length).toBe(1);
    expect(filterSubscriptions(subs, "active").length).toBe(2);
    expect(filterAuditLogs(logs, "loyalty").length).toBe(1);
  });

  test("startConnect omits connection_id when requesting required_scopes for step-up OAuth", async () => {
    const hostCall = fakeHostCall(createSyntheticMembershipsAdapter());
    const adapter = createFavcrmMcpAdapter(hostCall);
    await adapter.startConnect("members", true, "conn_mcp_existing");

    const connectCall = hostCall.calls.find((c) => c.verb === "mcp.connect");
    expect(connectCall).toBeDefined();
    expect(connectCall.args.endpoint_url).toBe(FAVCRM_PUBLIC_MCP_ENDPOINT);
    expect(connectCall.args.name).toBe("FavCRM");
    expect(connectCall.args.section).toBe("members");
    expect(connectCall.args.required_scopes).toContain("membership:write");
    expect(connectCall.args.required_scopes).toContain("loyalty:write");
    expect(connectCall.args.connection_id).toBeUndefined();
  });
});
