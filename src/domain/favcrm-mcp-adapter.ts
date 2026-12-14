import type { HostCall, Section } from "../bridge/services";
import type {
  AuditCategory,
  AuditLogItem,
  ConnectionResolution,
  CreateSubscriptionInput,
  EarnLoyaltyInput,
  EnrolMembershipInput,
  EnrolMembershipResult,
  IssueRewardsInput,
  LoyaltyBalance,
  McpConnectionSummary,
  MemberSummary,
  MembershipTierItem,
  RewardSchemeItem,
  SubscriptionItem,
  SubscriptionProviderKind,
  SubscriptionStatus,
} from "./types";

export const FAVCRM_PUBLIC_MCP_ENDPOINT = "https://api.favcrm.io/mcp/oauth";
export const FAVCRM_CONNECTION_NAME = "FavCRM";
export const FAVCRM_MEMBERSHIPS_READ_SCOPES = [
  "contacts:read",
  "membership:read",
  "loyalty:read",
  "audit:read",
] as const;
export const FAVCRM_MEMBERSHIPS_SCOPES = [
  "contacts:read",
  "membership:read",
  "membership:write",
  "loyalty:read",
  "loyalty:write",
  "audit:read",
] as const;

let keySeq = 0;
export function nextIdempotencyKey(prefix = "mb"): string {
  keySeq += 1;
  const g = typeof globalThis !== "undefined" ? globalThis : undefined;
  const uuid =
    g && typeof g.crypto?.randomUUID === "function"
      ? g.crypto.randomUUID()
      : `${Date.now().toString(36)}-${keySeq}`;
  return `${prefix}-${uuid}`;
}

export function formatMoney(amountMajor: number, currency = "HKD"): string {
  const safe = Number.isFinite(amountMajor) ? amountMajor : 0;
  const code = (currency || "HKD").toUpperCase();
  const formatted = safe % 1 === 0 ? safe.toLocaleString("en-US") : safe.toFixed(2);
  if (code === "HKD") return `HK$${formatted}`;
  if (code === "USD") return `$${formatted}`;
  return `${code} ${formatted}`;
}

export function hasMembershipsReadScope(connection: McpConnectionSummary | null): boolean {
  if (!connection || connection.status !== "active") return false;
  const scopes = Array.isArray(connection.oauth_scopes) ? connection.oauth_scopes : [];
  return scopes.includes("membership:read") && scopes.includes("contacts:read");
}

export function hasLoyaltyReadScope(connection: McpConnectionSummary | null): boolean {
  if (!connection || connection.status !== "active") return false;
  const scopes = Array.isArray(connection.oauth_scopes) ? connection.oauth_scopes : [];
  return scopes.includes("loyalty:read");
}

export function hasMembershipWriteScope(connection: McpConnectionSummary | null): boolean {
  if (!connection || connection.status !== "active") return false;
  const scopes = Array.isArray(connection.oauth_scopes) ? connection.oauth_scopes : [];
  return scopes.includes("membership:write");
}

export function hasLoyaltyWriteScope(connection: McpConnectionSummary | null): boolean {
  if (!connection || connection.status !== "active") return false;
  const scopes = Array.isArray(connection.oauth_scopes) ? connection.oauth_scopes : [];
  return scopes.includes("loyalty:write");
}

export function hasMembershipsWriteScope(connection: McpConnectionSummary | null): boolean {
  return hasMembershipWriteScope(connection) && hasLoyaltyWriteScope(connection);
}

export function isManualSubscription(sub: Pick<SubscriptionItem, "provider" | "autoRenew">): boolean {
  return sub.provider === "manual" && !sub.autoRenew;
}

export function isModuleDisabledError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? "");
  return /module.*disabled|not enabled|plan.*unavailable|MODULE_DISABLED|feature_disabled/i.test(msg);
}

export function isPaymentRequiredError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? "");
  return /PAYMENT_REQUIRED/i.test(msg);
}

export function filterMembers(
  members: readonly MemberSummary[],
  query: string,
  filter: "all" | "has_tier" | "no_tier" | "past_due",
  subscriptions: readonly SubscriptionItem[],
): MemberSummary[] {
  const q = query.trim().toLowerCase();
  return members.filter((m) => {
    if (filter === "has_tier" && !m.tierId) return false;
    if (filter === "no_tier" && m.tierId) return false;
    if (filter === "past_due") {
      const hasPastDue = subscriptions.some(
        (s) => s.accountId === m.id && s.status === "past_due",
      );
      if (!hasPastDue) return false;
    }
    if (!q) return true;
    return (
      m.name.toLowerCase().includes(q) ||
      (m.email ?? "").toLowerCase().includes(q) ||
      (m.phone ?? "").toLowerCase().includes(q) ||
      m.id.toLowerCase().includes(q)
    );
  });
}

export function filterSubscriptions(
  subs: readonly SubscriptionItem[],
  statusFilter: "all" | SubscriptionStatus,
): SubscriptionItem[] {
  if (statusFilter === "all") return [...subs];
  return subs.filter((s) => s.status === statusFilter);
}

export function filterAuditLogs(
  logs: readonly AuditLogItem[],
  category: AuditCategory,
): AuditLogItem[] {
  if (category === "all") return [...logs];
  return logs.filter((entry) => entry.category === category);
}

function asRecord(v: unknown): Record<string, unknown> | null {
  return v !== null && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

function asString(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

function asNullableString(v: unknown): string | null {
  return typeof v === "string" && v.length > 0 ? v : null;
}

function asNumber(v: unknown, fallback = 0): number {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

export function unwrapMcpToolResult(response: unknown): Record<string, unknown> {
  const root = asRecord(response);
  const result = asRecord(root?.result) ?? root;
  if (!result) throw new Error("Empty provider response");
  if (result.is_error === true || root?.is_error === true) {
    const content = Array.isArray(result.content) ? result.content : [];
    const text = content
      .map((item) => asRecord(item)?.text)
      .filter((t): t is string => typeof t === "string")
      .join(" ");
    throw new Error(text || "External provider returned an error");
  }
  const structured = asRecord(result.structured_content);
  if (structured) return structured;
  const content = Array.isArray(result.content) ? result.content : [];
  for (const item of content) {
    const entry = asRecord(item);
    if (entry && typeof entry.text === "string") {
      try {
        const parsed = JSON.parse(entry.text) as unknown;
        const obj = asRecord(parsed);
        if (obj) return obj;
        if (Array.isArray(parsed)) return { data: parsed };
      } catch {
        // ignore non-JSON content block
      }
    }
  }
  return result;
}

function extractArray(unwrapped: Record<string, unknown>, ...keys: string[]): unknown[] {
  if (Array.isArray(unwrapped.data)) return unwrapped.data;
  const dataObj = asRecord(unwrapped.data);
  for (const k of keys) {
    if (dataObj && Array.isArray(dataObj[k])) return dataObj[k] as unknown[];
    if (Array.isArray(unwrapped[k])) return unwrapped[k] as unknown[];
  }
  if (Array.isArray(unwrapped.items)) return unwrapped.items;
  return [];
}

function extractObject(unwrapped: Record<string, unknown>): Record<string, unknown> {
  return asRecord(unwrapped.data) ?? unwrapped;
}

function mapMember(raw: unknown): MemberSummary | null {
  const r = asRecord(raw);
  const id = asNullableString(r?.id ?? r?.accountId);
  if (!r || !id) return null;
  const tierObj = asRecord(r.tier);
  return {
    id,
    name: asString(r.name ?? r.fullName, id),
    email: asNullableString(r.email),
    phone: asNullableString(r.phone ?? r.mobile),
    lifeStage: asString(r.lifeStage ?? r.life_stage, "Active"),
    tierId: asNullableString(r.tierId ?? r.tier_id ?? tierObj?.id),
    tierName: asNullableString(r.tierName ?? r.tier_name ?? tierObj?.name),
    points: asNumber(r.points ?? r.loyaltyPoints ?? r.loyalty_points, 0),
    stamps: asNumber(r.stamps ?? r.loyaltyStamps ?? r.loyalty_stamps, 0),
    credits: asNumber(r.credits, 0),
    createdAt: asString(r.createdAt ?? r.created_at, "").slice(0, 10),
  };
}

function mapTier(raw: unknown): MembershipTierItem | null {
  const r = asRecord(raw);
  const id = asNullableString(r?.id ?? r?.tierId);
  if (!r || !id) return null;
  const priceMajor = r.price !== undefined ? Number(r.price) : NaN;
  const priceMinor = Number.isFinite(Number(r.priceMinor ?? r.price_minor))
    ? Number(r.priceMinor ?? r.price_minor)
    : Number.isFinite(priceMajor)
      ? Math.round(priceMajor * 100)
      : 0;
  return {
    id,
    name: asString(r.name, id),
    description: asNullableString(r.description),
    priceMinor,
    currency: asString(r.currency, "HKD"),
    billingCycle: asNullableString(r.billingCycle ?? r.billing_cycle),
    memberCount: asNumber(r.memberCount ?? r.member_count ?? r.activeMembersCount, 0),
    isDefault: r.isDefault === true || r.is_default === true,
    isActive: r.isActive !== false && r.is_active !== false,
  };
}

function mapRewardScheme(raw: unknown): RewardSchemeItem | null {
  const r = asRecord(raw);
  const id = asNullableString(r?.id ?? r?.giftOfferId);
  if (!r || !id) return null;
  return {
    id,
    name: asString(r.name ?? r.title, id),
    description: asNullableString(r.description),
    schemeType: asString(r.type ?? r.schemeType ?? r.rewardType, "Reward"),
    pointsRequired: asNumber(r.pointsRequired ?? r.points_required ?? r.pointsCost, 0),
    stampsRequired: asNumber(r.stampsRequired ?? r.stamps_required, 0),
    issuedCount: asNumber(r.issuedCount ?? r.issued_count ?? r.redemptionCount, 0),
    isActive: r.isActive !== false && r.is_active !== false,
  };
}

function normalizeProvider(raw: unknown, autoRenew: boolean): SubscriptionProviderKind {
  const v = asString(raw).toLowerCase();
  if (v === "stripe") return "stripe";
  if (v === "qfpay") return "qfpay";
  if (v === "manual" || (!v && !autoRenew)) return "manual";
  return "provider";
}

function normalizeSubStatus(raw: unknown): SubscriptionStatus {
  const v = asString(raw).toLowerCase();
  if (v === "past_due" || v === "paused") return "past_due";
  if (v === "cancelled" || v === "canceled" || v === "expired") return "cancelled";
  return "active";
}

function normalizeCycle(raw: unknown): SubscriptionItem["billingCycle"] {
  const v = asString(raw).toLowerCase();
  if (v === "quarterly" || v === "yearly" || v === "one_off") return v;
  return "monthly";
}

function mapSubscription(raw: unknown): SubscriptionItem | null {
  const r = asRecord(raw);
  const id = asNullableString(r?.id ?? r?.subscriptionId);
  if (!r || !id) return null;
  const customerObj = asRecord(r.customer ?? r.account);
  const tierObj = asRecord(r.tier);
  const autoRenew = r.autoRenew === true || r.auto_renew === true;
  const provider = normalizeProvider(r.provider ?? r.paymentProvider ?? r.source, autoRenew);
  const rawAmt = Number(r.amount ?? (typeof r.amountMinor === "number" ? r.amountMinor / 100 : 0));
  return {
    id,
    accountId: asString(r.accountId ?? r.account_id ?? customerObj?.id, ""),
    memberName: asString(
      r.memberName ?? r.customerName ?? customerObj?.name,
      asString(r.accountId ?? r.account_id, id),
    ),
    tierId: asNullableString(r.tierId ?? r.tier_id ?? tierObj?.id),
    tierName: asNullableString(r.tierName ?? r.tier_name ?? tierObj?.name),
    provider,
    billingCycle: normalizeCycle(r.billingCycle ?? r.billing_cycle),
    amountMajor: Number.isFinite(rawAmt) ? rawAmt : 0,
    currency: asString(r.currency, "HKD"),
    autoRenew,
    status: normalizeSubStatus(r.status),
    currentPeriodStart: asNullableString(r.currentPeriodStart ?? r.current_period_start)?.slice(0, 10) ?? null,
    currentPeriodEnd: asNullableString(r.currentPeriodEnd ?? r.current_period_end ?? r.nextBillingDate)?.slice(0, 10) ?? null,
  };
}

function classifyAuditCategory(action: string, resource: string): Exclude<AuditCategory, "all"> {
  const text = `${action} ${resource}`.toLowerCase();
  if (text.includes("loyalty") || text.includes("point") || text.includes("stamp")) return "loyalty";
  if (text.includes("reward") || text.includes("gift")) return "reward";
  if (text.includes("subscription")) return "subscription";
  return "membership";
}

function mapAuditLog(raw: unknown): AuditLogItem | null {
  const r = asRecord(raw);
  const id = asNullableString(r?.id);
  if (!r || !id) return null;
  const action = asString(r.action, "action");
  const resource = asString(r.resource, "membership");
  const outcomeRaw = asString(r.outcome, "success").toLowerCase();
  const outcome: AuditLogItem["outcome"] =
    outcomeRaw === "failed" || outcomeRaw === "blocked" ? outcomeRaw : "success";
  return {
    id,
    createdAt: asString(r.createdAt ?? r.created_at, "").slice(0, 16).replace("T", " "),
    category: classifyAuditCategory(action, resource),
    action,
    target: asString(r.resourceId ?? r.targetName ?? r.target, "—"),
    summary: asString(r.summary ?? r.reason ?? r.details, action),
    outcome,
  };
}

export function resolveFavCrmConnection(
  connections: readonly McpConnectionSummary[],
): ConnectionResolution {
  const matching = connections.filter(
    (c) =>
      c.endpoint_url === FAVCRM_PUBLIC_MCP_ENDPOINT ||
      c.oauth_resource_url?.startsWith(FAVCRM_PUBLIC_MCP_ENDPOINT),
  );
  if (matching.length === 0) {
    return { state: "unconnected", connection: null };
  }
  const active = matching.find((c) => c.status === "active" && !c.needs_review);
  if (active) {
    return hasMembershipsReadScope(active)
      ? { state: "active", connection: active }
      : { state: "scope_missing", connection: active };
  }
  const expired = matching.find((c) => c.status === "auth_expired");
  if (expired) return { state: "auth_expired", connection: expired };
  const review = matching.find((c) => c.status === "needs_review" || c.needs_review);
  if (review) return { state: "needs_review", connection: review };
  return { state: "unconnected", connection: matching[0] };
}

export type ConnectionTarget = { id: string; revision?: number };

export function createFavcrmMcpAdapter(call: HostCall) {
  const runRead = async (
    target: ConnectionTarget,
    toolName: string,
    args: Record<string, unknown> = {},
  ): Promise<Record<string, unknown>> => {
    const raw = await call(
      "mcp.call",
      {
        connection_id: target.id,
        tool_name: "execute_tool",
        arguments: { toolName, arguments: args },
        ...(target.revision !== undefined ? { expected_revision: target.revision } : {}),
      },
      { keepAliveOnForbidden: true },
    );
    return unwrapMcpToolResult(raw);
  };

  const runWrite = async (
    target: ConnectionTarget,
    toolName: string,
    args: Record<string, unknown>,
    idempotencyPrefix: string,
  ): Promise<Record<string, unknown>> => {
    const idempotencyKey = nextIdempotencyKey(idempotencyPrefix);
    const raw = await call(
      "mcp.write",
      {
        connection_id: target.id,
        tool_name: "request_action",
        arguments: { toolName, arguments: args, idempotencyKey },
        ...(target.revision !== undefined ? { expected_revision: target.revision } : {}),
        idempotency_key: idempotencyKey,
      },
      { keepAliveOnForbidden: true },
    );
    return unwrapMcpToolResult(raw);
  };

  return {
    async listConnections(): Promise<ConnectionResolution> {
      try {
        const res = asRecord(
          await call(
            "mcp.connections.list",
            { endpoint_url: FAVCRM_PUBLIC_MCP_ENDPOINT },
            { keepAliveOnForbidden: true },
          ),
        );
        const rows = Array.isArray(res?.connections)
          ? (res.connections as McpConnectionSummary[])
          : [];
        return resolveFavCrmConnection(rows);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Could not check external connections.";
        return { state: "refused", connection: null, message: msg };
      }
    },

    async startConnect(section: Section, writeScopes = false, connectionId?: string | null) {
      const scopes = writeScopes
        ? [...FAVCRM_MEMBERSHIPS_SCOPES]
        : [...FAVCRM_MEMBERSHIPS_READ_SCOPES];
      return await call(
        "mcp.connect",
        {
          endpoint_url: FAVCRM_PUBLIC_MCP_ENDPOINT,
          name: FAVCRM_CONNECTION_NAME,
          required_scopes: scopes,
          section,
          ...(connectionId ? { connection_id: connectionId } : {}),
        },
        { keepAliveOnForbidden: true },
      );
    },

    async searchMembers(
      conn: ConnectionTarget,
      params: { search?: string; limit?: number } = {},
    ): Promise<MemberSummary[]> {
      const unwrapped = await runRead(conn, "search_members", {
        ...(params.search?.trim() ? { search: params.search.trim() } : {}),
        limit: params.limit ?? 50,
      });
      return extractArray(unwrapped, "items", "accounts", "members", "rows")
        .map(mapMember)
        .filter((m): m is MemberSummary => m !== null);
    },

    async getLoyaltyBalance(conn: ConnectionTarget, accountId: string): Promise<LoyaltyBalance> {
      const unwrapped = await runRead(conn, "get_loyalty_balance", { accountId });
      const data = extractObject(unwrapped);
      if (data.membership === null && !data.tierId && data.points === undefined) {
        return {
          enrolled: false,
          tierId: null,
          tierName: null,
          status: null,
          memberSince: null,
          expiresAt: null,
          points: 0,
          stamps: 0,
          credits: 0,
          lifetimePoints: 0,
        };
      }
      return {
        enrolled: Boolean(data.tierId ?? data.status),
        tierId: asNullableString(data.tierId ?? data.tier_id),
        tierName: asNullableString(data.tierName ?? data.tier_name),
        status: asNullableString(data.status),
        memberSince: asNullableString(data.memberSince ?? data.member_since)?.slice(0, 10) ?? null,
        expiresAt: asNullableString(data.expiresAt ?? data.expires_at)?.slice(0, 10) ?? null,
        points: asNumber(data.points, 0),
        stamps: asNumber(data.stamps, 0),
        credits: asNumber(data.credits, 0),
        lifetimePoints: asNumber(data.lifetimePoints ?? data.lifetime_points, asNumber(data.points, 0)),
      };
    },

    async listTiers(conn: ConnectionTarget): Promise<MembershipTierItem[]> {
      const unwrapped = await runRead(conn, "list_tiers", {});
      return extractArray(unwrapped, "items", "tiers", "rows")
        .map(mapTier)
        .filter((t): t is MembershipTierItem => t !== null);
    },

    async listRewardSchemes(conn: ConnectionTarget, search?: string): Promise<RewardSchemeItem[]> {
      const unwrapped = await runRead(conn, "list_reward_schemes", {
        ...(search?.trim() ? { search: search.trim() } : {}),
        limit: 50,
      });
      return extractArray(unwrapped, "items", "schemes", "rows")
        .map(mapRewardScheme)
        .filter((r): r is RewardSchemeItem => r !== null);
    },

    async listSubscriptions(
      conn: ConnectionTarget,
      params: { status?: SubscriptionStatus; limit?: number } = {},
    ): Promise<SubscriptionItem[]> {
      const unwrapped = await runRead(conn, "list_subscriptions", {
        ...(params.status ? { status: params.status } : {}),
        limit: params.limit ?? 50,
      });
      return extractArray(unwrapped, "items", "subscriptions", "rows")
        .map(mapSubscription)
        .filter((s): s is SubscriptionItem => s !== null);
    },

    async listAuditLogs(conn: ConnectionTarget, limit = 50): Promise<AuditLogItem[]> {
      const unwrapped = await runRead(conn, "list_audit_logs", { limit });
      return extractArray(unwrapped, "items", "logs", "entries", "rows")
        .map(mapAuditLog)
        .filter((a): a is AuditLogItem => a !== null);
    },

    async enrolMembership(
      conn: ConnectionTarget,
      input: EnrolMembershipInput,
    ): Promise<EnrolMembershipResult> {
      const unwrapped = await runWrite(
        conn,
        "enrol_membership",
        {
          accountId: input.accountId,
          ...(input.tierId ? { tierId: input.tierId } : {}),
          ...(input.expiresAt ? { expiresAt: input.expiresAt } : {}),
        },
        "mb-enrol",
      );
      const data = extractObject(unwrapped);
      if (typeof data.error === "string" && data.error) {
        throw new Error(data.error);
      }
      return {
        membershipId: asNullableString(data.membershipId ?? data.id),
        tierId: asNullableString(data.tierId ?? input.tierId ?? null),
        status: asString(data.status, "active"),
      };
    },

    async earnLoyaltyPoints(conn: ConnectionTarget, input: EarnLoyaltyInput): Promise<void> {
      const reason = input.reason.trim();
      if (!reason) throw new Error("Audit reason is required.");
      const unwrapped = await runWrite(
        conn,
        "earn_loyalty_points",
        {
          accountId: input.accountId,
          field: input.field,
          amount: Math.max(1, Math.round(input.amount)),
          reason,
        },
        "mb-earn",
      );
      const data = extractObject(unwrapped);
      if (typeof data.error === "string" && data.error) {
        throw new Error(data.error);
      }
    },

    async issueRewards(conn: ConnectionTarget, input: IssueRewardsInput): Promise<{ issuedCount: number }> {
      const ids = input.memberIds.slice(0, 50);
      if (ids.length === 0) throw new Error("Select at least one member.");
      const unwrapped = await runWrite(
        conn,
        "issue_rewards",
        {
          giftOfferId: input.giftOfferId,
          memberIds: ids,
          ...(input.expiresAt ? { expiresAt: input.expiresAt } : {}),
        },
        "mb-reward",
      );
      const data = extractObject(unwrapped);
      return { issuedCount: asNumber(data.issuedCount, ids.length) };
    },

    async createSubscription(
      conn: ConnectionTarget,
      input: CreateSubscriptionInput,
    ): Promise<SubscriptionItem | null> {
      const unwrapped = await runWrite(
        conn,
        "create_subscription",
        {
          accountId: input.accountId,
          ...(input.tierId ? { tierId: input.tierId } : {}),
          billingCycle: input.billingCycle,
          ...(input.amount !== undefined ? { amount: input.amount } : {}),
          ...(input.currency ? { currency: input.currency } : {}),
          autoRenew: false,
          ...(input.currentPeriodStart ? { currentPeriodStart: input.currentPeriodStart } : {}),
          ...(input.currentPeriodEnd ? { currentPeriodEnd: input.currentPeriodEnd } : {}),
        },
        "mb-sub-create",
      );
      const data = extractObject(unwrapped);
      if (typeof data.error === "string" && data.error) throw new Error(data.error);
      return mapSubscription(data.subscription ?? data);
    },

    async pauseSubscription(conn: ConnectionTarget, subscriptionId: string): Promise<void> {
      const unwrapped = await runWrite(
        conn,
        "pause_subscription",
        { subscriptionId },
        "mb-sub-pause",
      );
      const data = extractObject(unwrapped);
      if (typeof data.error === "string" && data.error) throw new Error(data.error);
    },

    async resumeSubscription(conn: ConnectionTarget, subscriptionId: string): Promise<void> {
      const unwrapped = await runWrite(
        conn,
        "resume_subscription",
        { subscriptionId },
        "mb-sub-resume",
      );
      const data = extractObject(unwrapped);
      if (typeof data.error === "string" && data.error) throw new Error(data.error);
    },

    async cancelSubscription(conn: ConnectionTarget, subscriptionId: string): Promise<void> {
      const unwrapped = await runWrite(
        conn,
        "cancel_subscription",
        { subscriptionId },
        "mb-sub-cancel",
      );
      const data = extractObject(unwrapped);
      if (typeof data.error === "string" && data.error) throw new Error(data.error);
    },
  };
}
