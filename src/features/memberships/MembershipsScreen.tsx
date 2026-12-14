import { Button, ErrorNotice, Loading, Notice } from "@cadence/screen-ui";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { scopeError, useCanvasReadOnly, useScope } from "../../bridge/scope";
import { clientFor } from "../../bridge/services";
import {
  createFavcrmMcpAdapter,
  hasLoyaltyWriteScope,
  hasMembershipsWriteScope,
  hasMembershipWriteScope,
  isModuleDisabledError,
  type ConnectionTarget,
} from "../../domain/favcrm-mcp-adapter";
import type {
  AuditLogItem,
  ConnectionResolution,
  MemberSummary,
  MembershipTierItem,
  RewardSchemeItem,
  SubscriptionItem,
} from "../../domain/types";
import { MembershipsLocaleProvider, useLocale } from "./locale";
import {
  CreateSubscriptionDrawer,
  IssueRewardDrawer,
  MemberDetailDrawer,
  SubscriptionDetailDrawer,
} from "./MemberDrawers";
import { ConnectionBanner, StatusPill, WriteScopeBanner } from "./uiParts";
import { ActivityView, MembersView, SubscriptionsView, TiersRewardsView } from "./Views";
import "./memberships.css";

const HOST_PUSH_TIMEOUT_MS = 15000;

function initialLocale(): "en" | "zh-TW" {
  return typeof navigator !== "undefined" && /^zh\b/i.test(navigator.language ?? "")
    ? "zh-TW"
    : "en";
}

export default function MembershipsScreen() {
  const snapshot = useScope();
  const locale = useRef<"en" | "zh-TW">(initialLocale());
  if (snapshot) locale.current = snapshot.presentationLocale;
  return (
    <MembershipsLocaleProvider locale={locale.current}>
      <Mounted />
    </MembershipsLocaleProvider>
  );
}

function Mounted() {
  const { t } = useLocale();
  const snapshot = useScope();
  const canvas = useCanvasReadOnly();
  const [unreachable, setUnreachable] = useState(false);

  useEffect(() => {
    if (snapshot) return;
    const timer = setTimeout(() => setUnreachable(true), HOST_PUSH_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [snapshot]);

  const adapter = useMemo(
    () => (snapshot ? createFavcrmMcpAdapter(clientFor(snapshot.scope)) : null),
    [snapshot?.scope.installId, snapshot?.scope.digest],
  );

  const [connState, setConnState] = useState<ConnectionResolution | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [connectBusy, setConnectBusy] = useState(false);

  const [members, setMembers] = useState<MemberSummary[]>([]);
  const [tiers, setTiers] = useState<MembershipTierItem[]>([]);
  const [schemes, setSchemes] = useState<RewardSchemeItem[]>([]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionItem[]>([]);
  const [subscriptionsDisabled, setSubscriptionsDisabled] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);

  const [detailMember, setDetailMember] = useState<MemberSummary | null>(null);
  const [detailSubscription, setDetailSubscription] = useState<SubscriptionItem | null>(null);
  const [issueSchemeId, setIssueSchemeId] = useState<string | undefined>(undefined);
  const [issueOpen, setIssueOpen] = useState(false);
  const [createSubOpen, setCreateSubOpen] = useState(false);

  const refreshAll = useCallback(async () => {
    if (!adapter) return;
    setBusy(true);
    setLoadErr(null);
    try {
      const resolution = await adapter.listConnections();
      setConnState(resolution);
      if (resolution.state !== "active" || !resolution.connection) {
        return;
      }
      const target: ConnectionTarget = {
        id: resolution.connection.id,
        revision: resolution.connection.revision,
      };
      const [mList, tList, rList, aList] = await Promise.all([
        adapter.searchMembers(target),
        adapter.listTiers(target),
        adapter.listRewardSchemes(target).catch(() => [] as RewardSchemeItem[]),
        adapter.listAuditLogs(target).catch(() => [] as AuditLogItem[]),
      ]);
      setMembers(mList);
      setTiers(tList);
      setSchemes(rList);
      setAuditLogs(aList);
      setDetailMember((cur) => (cur ? mList.find((m) => m.id === cur.id) ?? cur : null));

      try {
        const sList = await adapter.listSubscriptions(target);
        setSubscriptionsDisabled(false);
        setSubscriptions(sList);
        setDetailSubscription((cur) => (cur ? sList.find((s) => s.id === cur.id) ?? cur : null));
      } catch (subErr) {
        if (isModuleDisabledError(subErr)) {
          setSubscriptionsDisabled(true);
          setSubscriptions([]);
        } else {
          throw subErr;
        }
      }
    } catch (err) {
      setLoadErr(err instanceof Error ? err.message : "Failed to load memberships data.");
    } finally {
      setBusy(false);
    }
  }, [adapter]);

  useEffect(() => {
    if (!adapter) return;
    void refreshAll();
  }, [adapter, refreshAll]);

  const hostLost = scopeError();
  if (hostLost) return <ErrorNotice>{hostLost}</ErrorNotice>;
  if (!snapshot || !adapter) {
    return unreachable ? <ErrorNotice>{t.unreachable}</ErrorNotice> : <Loading>{t.connecting}</Loading>;
  }

  const section = snapshot.route.section ?? "members";
  const meta = t.sections[section];
  const canConnect = snapshot.actions.includes("mcp.connect");
  const canWriteMembership =
    !canvas &&
    snapshot.actions.includes("mcp.write") &&
    hasMembershipWriteScope(connState?.connection ?? null);
  const canWriteLoyalty =
    !canvas &&
    snapshot.actions.includes("mcp.write") &&
    hasLoyaltyWriteScope(connState?.connection ?? null);

  const connTarget: ConnectionTarget | null = connState?.connection
    ? { id: connState.connection.id, revision: connState.connection.revision }
    : null;

  const handleConnect = async (writeScopes = false, reconnectId?: string | null) => {
    if (!canConnect || connectBusy) return;
    setConnectBusy(true);
    setLoadErr(null);
    try {
      await adapter.startConnect(section, writeScopes, reconnectId);
      await refreshAll();
    } catch (err) {
      setLoadErr(err instanceof Error ? err.message : "Could not connect provider.");
    } finally {
      setConnectBusy(false);
    }
  };

  const renderSection = () => {
    if (!connState) return <Loading>{t.connecting}</Loading>;
    if (connState.state !== "active" || !connTarget) {
      return (
        <ConnectionBanner
          resolution={connState}
          canConnect={canConnect}
          busy={connectBusy}
          error={loadErr}
          onConnect={(id) => void handleConnect(false, id)}
          onRetry={() => void refreshAll()}
        />
      );
    }
    return (
      <>
        {!hasMembershipsWriteScope(connState.connection) && !canvas && canConnect && (
          <WriteScopeBanner
            busy={connectBusy}
            onAuthorizeWrite={() => void handleConnect(true, connState.connection?.id)}
          />
        )}
        {canvas && <Notice>{t.connection.canvasReadonly}</Notice>}
        {loadErr && <ErrorNotice>{loadErr}</ErrorNotice>}
        {section === "members" && (
          <MembersView
            members={members}
            tiers={tiers}
            subscriptions={subscriptions}
            subscriptionsDisabled={subscriptionsDisabled}
            onSelectMember={(m) => setDetailMember(m)}
          />
        )}
        {section === "tiers" && <TiersRewardsView tiers={tiers} schemes={schemes} />}
        {section === "subscriptions" && (
          <SubscriptionsView
            subscriptions={subscriptions}
            disabled={subscriptionsDisabled}
            onSelectSubscription={(sub) => setDetailSubscription(sub)}
          />
        )}
        {section === "activity" && <ActivityView logs={auditLogs} />}
      </>
    );
  };

  return (
    <div className="app-outlet mb-root">
      <div className="mb-row-between">
        <div>
          <div className="mb-header-meta">
            <h1 className="mb-title">{meta.title}</h1>
            {connState?.state === "active" && (
              <StatusPill tone="ok" label={t.verifiedProviderBadge} />
            )}
          </div>
          <div className="mb-subtitle">{meta.subtitle}</div>
        </div>
        <div className="mb-actions">
          {section === "subscriptions" && !subscriptionsDisabled && canWriteMembership && (
            <Button variant="primary" size="sm" onClick={() => setCreateSubOpen(true)}>
              {t.subscriptions.createManualButton}
            </Button>
          )}
          {section === "tiers" && schemes.length > 0 && canWriteLoyalty && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setIssueSchemeId(schemes[0]?.id);
                setIssueOpen(true);
              }}
            >
              {t.tiers.issueRewardButton}
            </Button>
          )}
          <Button variant="secondary" size="sm" disabled={busy} onClick={() => void refreshAll()}>
            {t.refresh}
          </Button>
        </div>
      </div>

      {renderSection()}

      {detailMember && connTarget && (
        <MemberDetailDrawer
          adapter={adapter}
          connection={connTarget}
          member={detailMember}
          tiers={tiers}
          subscriptions={subscriptions}
          canWriteMembership={canWriteMembership}
          canWriteLoyalty={canWriteLoyalty}
          onClose={() => setDetailMember(null)}
          onMutated={refreshAll}
          onOpenSubscription={(sub) => {
            setDetailMember(null);
            setDetailSubscription(sub);
          }}
        />
      )}

      {detailSubscription && connTarget && (
        <SubscriptionDetailDrawer
          adapter={adapter}
          connection={connTarget}
          subscription={detailSubscription}
          canWrite={canWriteMembership}
          onClose={() => setDetailSubscription(null)}
          onMutated={refreshAll}
        />
      )}

      {issueOpen && connTarget && (
        <IssueRewardDrawer
          adapter={adapter}
          connection={connTarget}
          schemes={schemes}
          members={members}
          initialSchemeId={issueSchemeId}
          onClose={() => setIssueOpen(false)}
          onIssued={refreshAll}
        />
      )}

      {createSubOpen && connTarget && (
        <CreateSubscriptionDrawer
          adapter={adapter}
          connection={connTarget}
          members={members}
          tiers={tiers}
          onClose={() => setCreateSubOpen(false)}
          onCreated={refreshAll}
        />
      )}
    </div>
  );
}
