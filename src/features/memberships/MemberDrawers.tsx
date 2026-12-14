import {
  Button,
  Detail,
  DrawerShell,
  ErrorNotice,
  Field,
  Notice,
  Select,
} from "@cadence/screen-ui";
import { useEffect, useState, type FormEvent } from "react";
import { useUnsavedEdits } from "../../bridge/leave";
import {
  createFavcrmMcpAdapter,
  formatMoney,
  isManualSubscription,
  isPaymentRequiredError,
  type ConnectionTarget,
} from "../../domain/favcrm-mcp-adapter";
import type {
  LoyaltyBalance,
  LoyaltyUnit,
  MemberSummary,
  MembershipTierItem,
  RewardSchemeItem,
  SubscriptionItem,
} from "../../domain/types";
import { useLocale } from "./locale";
import { BillingSourcePill, StatusPill, SubscriptionStatusPill } from "./uiParts";

type Adapter = ReturnType<typeof createFavcrmMcpAdapter>;

export function MemberDetailDrawer({
  adapter,
  connection,
  member,
  tiers,
  subscriptions,
  canWriteMembership,
  canWriteLoyalty,
  onClose,
  onMutated,
  onOpenSubscription,
}: {
  adapter: Adapter;
  connection: ConnectionTarget;
  member: MemberSummary;
  tiers: MembershipTierItem[];
  subscriptions: SubscriptionItem[];
  canWriteMembership: boolean;
  canWriteLoyalty: boolean;
  onClose: () => void;
  onMutated: () => Promise<void>;
  onOpenSubscription: (sub: SubscriptionItem) => void;
}) {
  const { t } = useLocale();
  const [balance, setBalance] = useState<LoyaltyBalance | null>(null);
  const [targetTierId, setTargetTierId] = useState(
    member.tierId ?? tiers[0]?.id ?? "",
  );
  const [creditField, setCreditField] = useState<LoyaltyUnit>("points");
  const [amount, setAmount] = useState("50");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);

  useUnsavedEdits({ reason: "" }, { reason });

  useEffect(() => {
    let live = true;
    adapter
      .getLoyaltyBalance(connection, member.id)
      .then((res) => {
        if (live) setBalance(res);
      })
      .catch(() => {
        // Member summary numbers stay displayed if detail balance call fails.
      });
    return () => {
      live = false;
    };
  }, [adapter, connection.id, connection.revision, member.id]);

  const points = balance?.points ?? member.points;
  const stamps = balance?.stamps ?? member.stamps;
  const numAmount = Number(amount);
  const previewTotal =
    (creditField === "points" ? points : stamps) +
    (Number.isFinite(numAmount) && numAmount > 0 ? Math.round(numAmount) : 0);

  const memberSub =
    subscriptions.find((s) => s.accountId === member.id && s.status !== "cancelled") ??
    subscriptions.find((s) => s.accountId === member.id) ??
    null;

  const handleEnrol = async (e: FormEvent) => {
    e.preventDefault();
    if (!canWriteMembership || busy) return;
    setBusy(true);
    setErr(null);
    setOkMsg(null);
    try {
      await adapter.enrolMembership(connection, {
        accountId: member.id,
        tierId: targetTierId || undefined,
      });
      setOkMsg(t.drawer.enrolSuccess);
      await onMutated();
      const fresh = await adapter.getLoyaltyBalance(connection, member.id);
      setBalance(fresh);
    } catch (error) {
      setErr(
        isPaymentRequiredError(error)
          ? t.drawer.paymentRequiredError
          : error instanceof Error
            ? error.message
            : "Enrolment failed.",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleAward = async (e: FormEvent) => {
    e.preventDefault();
    if (!canWriteLoyalty || busy) return;
    setErr(null);
    setOkMsg(null);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setErr(t.drawer.amountPositiveError);
      return;
    }
    if (!reason.trim()) {
      setErr(t.drawer.reasonRequiredError);
      return;
    }
    setBusy(true);
    try {
      await adapter.earnLoyaltyPoints(connection, {
        accountId: member.id,
        field: creditField,
        amount: Math.round(numAmount),
        reason: reason.trim(),
      });
      setReason("");
      setOkMsg(t.drawer.awardSuccess);
      const fresh = await adapter.getLoyaltyBalance(connection, member.id);
      setBalance(fresh);
      await onMutated();
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Could not award loyalty points.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <DrawerShell
      kind="member"
      label={member.name}
      title={member.name}
      subtitle={`${t.drawer.memberKicker} · ${member.id}`}
      pills={
        <>
          <StatusPill tone="ok" label={member.lifeStage} />
          {member.tierName && <StatusPill label={member.tierName} />}
        </>
      }
      onClose={onClose}
      secondary={
        <Button variant="secondary" size="sm" onClick={onClose}>
          {t.drawer.close}
        </Button>
      }
      tabs={[
        {
          id: "profile",
          label: t.sections.members.title,
          panel: (
            <div className="mb-form-stack">
              <Detail
                label={member.name}
                items={[
                  { key: "email", term: "Email", value: member.email ?? "—" },
                  { key: "phone", term: "Phone", value: member.phone ?? "—" },
                  { key: "joined", term: t.members.columns.joined, value: member.createdAt || "—" },
                  {
                    key: "balance",
                    term: t.members.columns.loyalty,
                    value: `${points.toLocaleString()} pts · ${stamps} stamps`,
                  },
                ]}
              />

              <div className="mb-crm-callout">
                <strong>{t.drawer.boundaryTitle}</strong>
                <span>{t.drawer.boundaryBody}</span>
              </div>

              {err && <ErrorNotice>{err}</ErrorNotice>}
              {okMsg && <Notice>{okMsg}</Notice>}

              <form className="mb-panel-box" noValidate onSubmit={(e) => void handleEnrol(e)}>
                <div className="mb-row-between">
                  <h4>{t.drawer.enrolTitle}</h4>
                  <StatusPill label={balance?.tierName ?? member.tierName ?? t.members.noTier} />
                </div>
                <Field label={t.drawer.selectTier}>
                  {(c) => (
                    <Select
                      id={c.id}
                      value={targetTierId}
                      onChange={setTargetTierId}
                      disabled={!canWriteMembership || busy || tiers.length === 0}
                      options={tiers.map((tr) => ({
                        value: tr.id,
                        label:
                          tr.priceMinor === 0
                            ? `${tr.name} (${t.tiers.freeLabel})`
                            : `${tr.name} (${formatMoney(tr.priceMinor / 100, tr.currency)})`,
                      }))}
                    />
                  )}
                </Field>
                <Button type="submit" variant="primary" size="sm" disabled={!canWriteMembership || busy}>
                  {t.drawer.enrolButton}
                </Button>
              </form>

              <form className="mb-panel-box" noValidate onSubmit={(e) => void handleAward(e)}>
                <div className="mb-row-between">
                  <h4>{t.drawer.loyaltyTitle}</h4>
                  <span className="num">
                    {points.toLocaleString()} pts · {stamps} stamps
                  </span>
                </div>
                <Field label={t.drawer.creditUnit}>
                  {(c) => (
                    <Select
                      id={c.id}
                      value={creditField}
                      onChange={(v) => setCreditField(v as LoyaltyUnit)}
                      disabled={!canWriteLoyalty || busy}
                      options={[
                        { value: "points", label: t.drawer.pointsOption },
                        { value: "stamps", label: t.drawer.stampsOption },
                      ]}
                    />
                  )}
                </Field>
                <Field label={t.drawer.amountLabel}>
                  {(c) => (
                    <input
                      {...c}
                      className="field"
                      type="number"
                      min={1}
                      max={50000}
                      value={amount}
                      disabled={!canWriteLoyalty || busy}
                      onChange={(e) => setAmount(e.target.value)}
                    />
                  )}
                </Field>
                <Field label={t.drawer.reasonLabel}>
                  {(c) => (
                    <input
                      {...c}
                      className="field"
                      type="text"
                      value={reason}
                      disabled={!canWriteLoyalty || busy}
                      placeholder={t.drawer.reasonPlaceholder}
                      onChange={(e) => setReason(e.target.value)}
                    />
                  )}
                </Field>
                <p className="mb-note-muted">
                  {t.drawer.newBalancePreview}{" "}
                  <strong>
                    {previewTotal.toLocaleString()}{" "}
                    {creditField === "points" ? t.drawer.pointsOption : t.drawer.stampsOption}
                  </strong>
                </p>
                <Button type="submit" variant="primary" size="sm" disabled={!canWriteLoyalty || busy}>
                  {t.drawer.awardButton}
                </Button>
              </form>

              {memberSub && (
                <div className="mb-panel-box">
                  <div className="mb-row-between">
                    <h4>{t.sections.subscriptions.title}</h4>
                    <SubscriptionStatusPill status={memberSub.status} />
                  </div>
                  <p className="mb-note-muted">
                    {memberSub.tierName ?? "—"} · {formatMoney(memberSub.amountMajor, memberSub.currency)} /{" "}
                    {memberSub.billingCycle}
                  </p>
                  <div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onOpenSubscription(memberSub)}
                    >
                      {t.drawer.manageSubscription}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ),
        },
      ]}
    />
  );
}

export function SubscriptionDetailDrawer({
  adapter,
  connection,
  subscription,
  canWrite,
  onClose,
  onMutated,
}: {
  adapter: Adapter;
  connection: ConnectionTarget;
  subscription: SubscriptionItem;
  canWrite: boolean;
  onClose: () => void;
  onMutated: () => Promise<void>;
}) {
  const { t } = useLocale();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const manual = isManualSubscription(subscription);

  const handleLifecycle = async (action: "pause" | "resume" | "cancel") => {
    if (!canWrite || busy) return;
    setBusy(true);
    setErr(null);
    try {
      if (action === "pause") await adapter.pauseSubscription(connection, subscription.id);
      else if (action === "resume") await adapter.resumeSubscription(connection, subscription.id);
      else await adapter.cancelSubscription(connection, subscription.id);
      setConfirmCancel(false);
      await onMutated();
      onClose();
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Subscription update failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <DrawerShell
      kind="subscription"
      label={subscription.memberName}
      title={subscription.memberName}
      subtitle={`${t.drawer.subscriptionKicker} · ${subscription.id}`}
      pills={
        <>
          <SubscriptionStatusPill status={subscription.status} />
          <BillingSourcePill provider={subscription.provider} />
        </>
      }
      onClose={onClose}
      secondary={
        <Button variant="secondary" size="sm" onClick={onClose}>
          {t.drawer.close}
        </Button>
      }
      tabs={[
        {
          id: "sub",
          label: t.sections.subscriptions.title,
          panel: (
            <div className="mb-form-stack">
              <Detail
                label={subscription.memberName}
                items={[
                  { key: "tier", term: t.subscriptions.columns.tier, value: subscription.tierName ?? "—" },
                  {
                    key: "amount",
                    term: t.drawer.amountField,
                    value: `${formatMoney(subscription.amountMajor, subscription.currency)} / ${subscription.billingCycle}`,
                  },
                  {
                    key: "end",
                    term: t.drawer.periodEndField,
                    value: subscription.currentPeriodEnd ?? "—",
                  },
                  {
                    key: "auto",
                    term: t.drawer.autoRenewField,
                    value: subscription.autoRenew ? t.drawer.autoRenewYes : t.drawer.autoRenewNo,
                  },
                ]}
              />

              {!manual && <Notice>{t.drawer.providerPauseNote}</Notice>}
              {err && <ErrorNotice>{err}</ErrorNotice>}

              <div className="mb-actions">
                {subscription.status === "active" && (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={!canWrite || busy || !manual}
                    onClick={() => void handleLifecycle("pause")}
                  >
                    {t.drawer.pauseButton}
                  </Button>
                )}
                {subscription.status === "past_due" && (
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={!canWrite || busy || !manual}
                    onClick={() => void handleLifecycle("resume")}
                  >
                    {t.drawer.resumeButton}
                  </Button>
                )}
                {subscription.status !== "cancelled" && !confirmCancel && (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={!canWrite || busy}
                    onClick={() => setConfirmCancel(true)}
                  >
                    {t.drawer.cancelButton}
                  </Button>
                )}
              </div>

              {confirmCancel && (
                <div className="mb-panel-box">
                  <ErrorNotice>
                    {manual ? t.drawer.cancelManualWarning : t.drawer.cancelProviderWarning}
                  </ErrorNotice>
                  <div className="mb-actions">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={busy}
                      onClick={() => setConfirmCancel(false)}
                    >
                      {t.drawer.cancelActionLabel}
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={busy}
                      onClick={() => void handleLifecycle("cancel")}
                    >
                      {t.drawer.confirmCancelButton}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ),
        },
      ]}
    />
  );
}

export function IssueRewardDrawer({
  adapter,
  connection,
  schemes,
  members,
  initialSchemeId,
  onClose,
  onIssued,
}: {
  adapter: Adapter;
  connection: ConnectionTarget;
  schemes: RewardSchemeItem[];
  members: MemberSummary[];
  initialSchemeId?: string;
  onClose: () => void;
  onIssued: () => Promise<void>;
}) {
  const { t } = useLocale();
  const [giftOfferId, setGiftOfferId] = useState(initialSchemeId ?? schemes[0]?.id ?? "");
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    members.slice(0, 1).map((m) => m.id),
  );
  const [expiresAt, setExpiresAt] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const toggleId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 50 ? [...prev, id] : prev,
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !giftOfferId || selectedIds.length === 0) return;
    setBusy(true);
    setErr(null);
    try {
      await adapter.issueRewards(connection, {
        giftOfferId,
        memberIds: selectedIds,
        ...(expiresAt ? { expiresAt } : {}),
      });
      await onIssued();
      onClose();
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Could not issue reward.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <DrawerShell
      kind="reward"
      label={t.drawer.issueTitle}
      title={t.drawer.issueTitle}
      onClose={onClose}
      secondary={
        <Button variant="secondary" size="sm" onClick={onClose}>
          {t.drawer.cancelActionLabel}
        </Button>
      }
      tabs={[
        {
          id: "issue",
          label: t.drawer.issueTitle,
          panel: (
            <form className="mb-form-stack" noValidate onSubmit={(e) => void handleSubmit(e)}>
              {err && <ErrorNotice>{err}</ErrorNotice>}
              <Field label={t.drawer.schemeLabel}>
                {(c) => (
                  <Select
                    id={c.id}
                    value={giftOfferId}
                    onChange={setGiftOfferId}
                    options={schemes.map((s) => ({ value: s.id, label: s.name }))}
                  />
                )}
              </Field>
              <Field label={t.drawer.recipientsLabel(selectedIds.length)}>
                {() => (
                  <div className="mb-recipient-list">
                    {members.map((m) => (
                      <label className="mb-recipient-row" key={m.id}>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(m.id)}
                          onChange={() => toggleId(m.id)}
                        />
                        <span>{m.name}</span>
                        <span className="mb-note-muted">{m.tierName ?? t.members.noTier}</span>
                      </label>
                    ))}
                  </div>
                )}
              </Field>
              <Field label={t.drawer.expiryLabel}>
                {(c) => (
                  <input
                    {...c}
                    className="field"
                    type="date"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                  />
                )}
              </Field>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={busy || !giftOfferId || selectedIds.length === 0}
              >
                {t.drawer.confirmIssueButton}
              </Button>
            </form>
          ),
        },
      ]}
    />
  );
}

export function CreateSubscriptionDrawer({
  adapter,
  connection,
  members,
  tiers,
  onClose,
  onCreated,
}: {
  adapter: Adapter;
  connection: ConnectionTarget;
  members: MemberSummary[];
  tiers: MembershipTierItem[];
  onClose: () => void;
  onCreated: () => Promise<void>;
}) {
  const { t } = useLocale();
  const [accountId, setAccountId] = useState(members[0]?.id ?? "");
  const [tierId, setTierId] = useState(
    tiers.find((x) => x.priceMinor > 0)?.id ?? tiers[0]?.id ?? "",
  );
  const [billingCycle, setBillingCycle] = useState<"monthly" | "quarterly" | "yearly" | "one_off">(
    "monthly",
  );
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !accountId) return;
    setBusy(true);
    setErr(null);
    const parsedAmt = amount.trim() ? Number(amount) : undefined;
    try {
      await adapter.createSubscription(connection, {
        accountId,
        tierId: tierId || undefined,
        billingCycle,
        ...(parsedAmt !== undefined && Number.isFinite(parsedAmt) ? { amount: parsedAmt } : {}),
      });
      await onCreated();
      onClose();
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Could not create subscription.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <DrawerShell
      kind="create_sub"
      label={t.drawer.createSubTitle}
      title={t.drawer.createSubTitle}
      onClose={onClose}
      secondary={
        <Button variant="secondary" size="sm" onClick={onClose}>
          {t.drawer.cancelActionLabel}
        </Button>
      }
      tabs={[
        {
          id: "new",
          label: t.drawer.createSubTitle,
          panel: (
            <form className="mb-form-stack" noValidate onSubmit={(e) => void handleSubmit(e)}>
              <Notice>{t.drawer.manualSubHint}</Notice>
              {err && <ErrorNotice>{err}</ErrorNotice>}
              <Field label={t.drawer.memberLabel}>
                {(c) => (
                  <Select
                    id={c.id}
                    value={accountId}
                    onChange={setAccountId}
                    options={members.map((m) => ({ value: m.id, label: m.name }))}
                  />
                )}
              </Field>
              <Field label={t.drawer.tierLabel}>
                {(c) => (
                  <Select
                    id={c.id}
                    value={tierId}
                    onChange={setTierId}
                    options={tiers.map((tr) => ({
                      value: tr.id,
                      label:
                        tr.priceMinor === 0
                          ? tr.name
                          : `${tr.name} (${formatMoney(tr.priceMinor / 100, tr.currency)})`,
                    }))}
                  />
                )}
              </Field>
              <Field label={t.drawer.cycleLabel}>
                {(c) => (
                  <Select
                    id={c.id}
                    value={billingCycle}
                    onChange={(v) =>
                      setBillingCycle(v as "monthly" | "quarterly" | "yearly" | "one_off")
                    }
                    options={[
                      { value: "monthly", label: "monthly" },
                      { value: "quarterly", label: "quarterly" },
                      { value: "yearly", label: "yearly" },
                      { value: "one_off", label: "one_off" },
                    ]}
                  />
                )}
              </Field>
              <Field label={t.drawer.amountOptionalLabel}>
                {(c) => (
                  <input
                    {...c}
                    className="field"
                    type="number"
                    min={0}
                    step="0.01"
                    value={amount}
                    placeholder="Tier default"
                    onChange={(e) => setAmount(e.target.value)}
                  />
                )}
              </Field>
              <Button type="submit" variant="primary" size="sm" disabled={busy || !accountId}>
                {t.drawer.createSubConfirm}
              </Button>
            </form>
          ),
        },
      ]}
    />
  );
}
