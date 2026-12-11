import { DataTable, EmptyState } from "@cadence/screen-ui";
import { useState } from "react";
import {
  filterAuditLogs,
  filterMembers,
  filterSubscriptions,
  formatMoney,
} from "../../domain/favcrm-mcp-adapter";
import type {
  AuditCategory,
  AuditLogItem,
  MemberSummary,
  MembershipTierItem,
  RewardSchemeItem,
  SubscriptionItem,
  SubscriptionStatus,
} from "../../domain/types";
import { useLocale } from "./locale";
import { BillingSourcePill, ModuleDisabledCard, StatusPill, SubscriptionStatusPill } from "./uiParts";

export function MembersView({
  members,
  tiers,
  subscriptions,
  subscriptionsDisabled,
  onSelectMember,
}: {
  members: MemberSummary[];
  tiers: MembershipTierItem[];
  subscriptions: SubscriptionItem[];
  subscriptionsDisabled: boolean;
  onSelectMember: (m: MemberSummary) => void;
}) {
  const { t } = useLocale();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "has_tier" | "no_tier" | "past_due">("all");

  const filtered = filterMembers(members, search, filter, subscriptions);
  const activeSubs = subscriptions.filter((s) => s.status === "active").length;
  const pastDue = subscriptions.filter((s) => s.status === "past_due").length;

  return (
    <div className="s-list-region">
      <div className="s-kpi-strip">
        <div className="s-kpi-cell">
          <span className="s-kpi-label">{t.kpi.totalMembers}</span>
          <span className="s-kpi-value">{members.length}</span>
        </div>
        <div className="s-kpi-cell">
          <span className="s-kpi-label">{t.kpi.activeTiers}</span>
          <span className="s-kpi-value">{tiers.length}</span>
        </div>
        <div className="s-kpi-cell">
          <span className="s-kpi-label">{t.kpi.activeSubscriptions}</span>
          <span className="s-kpi-value">{subscriptionsDisabled ? "—" : activeSubs}</span>
        </div>
        <div className="s-kpi-cell">
          <span className="s-kpi-label">{t.kpi.pastDue}</span>
          <span className="s-kpi-value">{subscriptionsDisabled ? "—" : pastDue}</span>
        </div>
      </div>

      <div className="s-toolbar">
        <div className="s-toolbar-search">
          <input
            className="field"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.members.searchPlaceholder}
            aria-label={t.members.searchPlaceholder}
          />
        </div>
        <div className="s-chips">
          {(["all", "has_tier", "no_tier", "past_due"] as const).map((k) => (
            <button
              key={k}
              type="button"
              className="s-chip"
              aria-pressed={filter === k}
              onClick={() => setFilter(k)}
            >
              {t.members.filters[k]}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title={t.members.empty} />
      ) : (
        <DataTable<MemberSummary>
          label={t.sections.members.title}
          rows={filtered}
          rowKey={(row) => row.id}
          columns={[
            {
              key: "member",
              header: t.members.columns.member,
              cell: (row) => (
                <div>
                  <button className="s-row-link" type="button" onClick={() => onSelectMember(row)}>
                    {row.name}
                  </button>
                  <div className="mb-note-muted">{row.email ?? row.phone ?? row.id}</div>
                </div>
              ),
            },
            {
              key: "tier",
              header: t.members.columns.tier,
              cell: (row) =>
                row.tierName ? (
                  <StatusPill label={row.tierName} />
                ) : (
                  <span className="mb-note-muted">{t.members.noTier}</span>
                ),
            },
            {
              key: "loyalty",
              header: t.members.columns.loyalty,
              cellClassName: "num",
              cell: (row) => `${row.points.toLocaleString()} pts · ${row.stamps} stamps`,
            },
            {
              key: "sub",
              header: t.members.columns.subscription,
              cell: (row) => {
                if (subscriptionsDisabled) return <span className="mb-note-muted">—</span>;
                const sub =
                  subscriptions.find((s) => s.accountId === row.id && s.status !== "cancelled") ??
                  subscriptions.find((s) => s.accountId === row.id);
                return sub ? (
                  <SubscriptionStatusPill status={sub.status} />
                ) : (
                  <span className="mb-note-muted">{t.members.noSubscription}</span>
                );
              },
            },
            {
              key: "billing",
              header: t.members.columns.billing,
              cell: (row) => {
                if (subscriptionsDisabled) return <span className="mb-note-muted">—</span>;
                const sub =
                  subscriptions.find((s) => s.accountId === row.id && s.status !== "cancelled") ??
                  subscriptions.find((s) => s.accountId === row.id);
                return sub ? (
                  <BillingSourcePill provider={sub.provider} />
                ) : (
                  <span className="mb-note-muted">{t.members.noSubscription}</span>
                );
              },
            },
            {
              key: "joined",
              header: t.members.columns.joined,
              cellClassName: "num",
              cell: (row) => row.createdAt || "—",
            },
          ]}
        />
      )}
    </div>
  );
}

export function TiersRewardsView({
  tiers,
  schemes,
}: {
  tiers: MembershipTierItem[];
  schemes: RewardSchemeItem[];
}) {
  const { t } = useLocale();
  return (
    <div className="s-list-region">
      <div className="mb-section-head">
        <h2>{t.tiers.tiersHeading}</h2>
      </div>
      {tiers.length === 0 ? (
        <EmptyState title={t.tiers.emptyTiers} />
      ) : (
        <div className="mb-cards-grid">
          {tiers.map((tier) => (
            <div className="mb-card" key={tier.id}>
              <div className="mb-row-between">
                <h3>{tier.name}</h3>
                <StatusPill
                  tone={tier.priceMinor === 0 ? "ok" : "neutral"}
                  label={t.tiers.membersCount(tier.memberCount)}
                />
              </div>
              <div className="mb-card-price">
                {tier.priceMinor === 0
                  ? t.tiers.freeLabel
                  : `${formatMoney(tier.priceMinor / 100, tier.currency)}${tier.billingCycle ? ` / ${tier.billingCycle}` : ""}`}
              </div>
              {tier.description && <p className="mb-note-muted">{tier.description}</p>}
            </div>
          ))}
        </div>
      )}

      <div className="mb-section-head">
        <h2>{t.tiers.rewardsHeading}</h2>
      </div>
      {schemes.length === 0 ? (
        <EmptyState title={t.tiers.emptyRewards} />
      ) : (
        <div className="mb-cards-grid">
          {schemes.map((scheme) => (
            <div className="mb-card" key={scheme.id}>
              <div className="mb-row-between">
                <h3>{scheme.name}</h3>
                <StatusPill label={t.tiers.issuedCount(scheme.issuedCount)} />
              </div>
              <p className="mb-note-muted">
                {scheme.schemeType}
                {scheme.pointsRequired > 0 ? ` · ${scheme.pointsRequired} pts` : ""}
                {scheme.stampsRequired > 0 ? ` · ${scheme.stampsRequired} stamps` : ""}
              </p>
              {scheme.description && <p className="mb-note-muted">{scheme.description}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function SubscriptionsView({
  subscriptions,
  disabled,
  onSelectSubscription,
}: {
  subscriptions: SubscriptionItem[];
  disabled: boolean;
  onSelectSubscription: (sub: SubscriptionItem) => void;
}) {
  const { t } = useLocale();
  const [statusFilter, setStatusFilter] = useState<"all" | SubscriptionStatus>("all");

  if (disabled) {
    return <ModuleDisabledCard />;
  }

  const filtered = filterSubscriptions(subscriptions, statusFilter);

  return (
    <div className="s-list-region">
      <div className="s-toolbar">
        <div className="s-chips">
          {(["all", "active", "past_due", "cancelled"] as const).map((k) => (
            <button
              key={k}
              type="button"
              className="s-chip"
              aria-pressed={statusFilter === k}
              onClick={() => setStatusFilter(k)}
            >
              {t.subscriptions.filters[k]}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title={t.subscriptions.empty} />
      ) : (
        <DataTable<SubscriptionItem>
          label={t.sections.subscriptions.title}
          rows={filtered}
          rowKey={(row) => row.id}
          columns={[
            {
              key: "member",
              header: t.subscriptions.columns.member,
              cell: (row) => (
                <button
                  className="s-row-link"
                  type="button"
                  onClick={() => onSelectSubscription(row)}
                >
                  {row.memberName}
                </button>
              ),
            },
            {
              key: "tier",
              header: t.subscriptions.columns.tier,
              cell: (row) => row.tierName ?? "—",
            },
            {
              key: "cycle",
              header: t.subscriptions.columns.cycle,
              cell: (row) => row.billingCycle,
            },
            {
              key: "amount",
              header: t.subscriptions.columns.amount,
              cellClassName: "num",
              cell: (row) => formatMoney(row.amountMajor, row.currency),
            },
            {
              key: "end",
              header: t.subscriptions.columns.periodEnd,
              cellClassName: "num",
              cell: (row) => row.currentPeriodEnd ?? "—",
            },
            {
              key: "billing",
              header: t.subscriptions.columns.billing,
              cell: (row) => <BillingSourcePill provider={row.provider} />,
            },
            {
              key: "status",
              header: t.subscriptions.columns.status,
              cell: (row) => <SubscriptionStatusPill status={row.status} />,
            },
          ]}
        />
      )}
    </div>
  );
}

export function ActivityView({ logs }: { logs: AuditLogItem[] }) {
  const { t } = useLocale();
  const [catFilter, setCatFilter] = useState<AuditCategory>("all");
  const filtered = filterAuditLogs(logs, catFilter);

  return (
    <div className="s-list-region">
      <div className="s-toolbar">
        <div className="s-chips">
          {(["all", "loyalty", "membership", "subscription", "reward"] as const).map((k) => (
            <button
              key={k}
              type="button"
              className="s-chip"
              aria-pressed={catFilter === k}
              onClick={() => setCatFilter(k)}
            >
              {t.activity.filters[k]}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title={t.activity.empty} />
      ) : (
        <DataTable<AuditLogItem>
          label={t.sections.activity.title}
          rows={filtered}
          rowKey={(row) => row.id}
          columns={[
            {
              key: "time",
              header: t.activity.columns.time,
              cellClassName: "num",
              cell: (row) => row.createdAt || "—",
            },
            {
              key: "cat",
              header: t.activity.columns.category,
              cell: (row) => <StatusPill label={t.activity.filters[row.category]} />,
            },
            {
              key: "action",
              header: t.activity.columns.action,
              cell: (row) => <code>{row.action}</code>,
            },
            {
              key: "target",
              header: t.activity.columns.target,
              cell: (row) => row.target,
            },
            {
              key: "summary",
              header: t.activity.columns.summary,
              cell: (row) => row.summary,
            },
            {
              key: "outcome",
              header: t.activity.columns.outcome,
              cell: (row) => (
                <StatusPill
                  tone={row.outcome === "success" ? "ok" : "fail"}
                  label={t.statuses[row.outcome]}
                />
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
