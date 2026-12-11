import { Button, ErrorNotice, Notice } from "@cadence/screen-ui";
import type {
  ConnectionResolution,
  SubscriptionProviderKind,
  SubscriptionStatus,
} from "../../domain/types";
import { useLocale } from "./locale";

export type PillTone = "neutral" | "ok" | "warn" | "fail" | "info";

export function StatusPill({ tone = "neutral", label }: { tone?: PillTone; label: string }) {
  return (
    <span className="s-pill" data-tone={tone}>
      {label}
    </span>
  );
}

export function SubscriptionStatusPill({ status }: { status: SubscriptionStatus }) {
  const { t } = useLocale();
  const tone: PillTone =
    status === "active" ? "ok" : status === "past_due" ? "warn" : "fail";
  return <StatusPill tone={tone} label={t.statuses[status]} />;
}

export function BillingSourcePill({ provider }: { provider: SubscriptionProviderKind }) {
  const { t } = useLocale();
  if (provider === "manual") {
    return <StatusPill tone="neutral" label={t.subscriptions.manualBadge} />;
  }
  return <StatusPill tone="info" label={t.subscriptions.providerBadge(provider)} />;
}

export function ConnectionBanner({
  resolution,
  canConnect,
  busy,
  error,
  onConnect,
  onRetry,
}: {
  resolution: ConnectionResolution;
  canConnect: boolean;
  busy: boolean;
  error: string | null;
  onConnect: (reconnectId?: string | null) => void;
  onRetry: () => void;
}) {
  const { t } = useLocale();

  if (resolution.state === "refused") {
    return (
      <div className="s-connect-card" role="region" aria-label={t.connection.reviewTitle}>
        <h3>{t.connection.reviewTitle}</h3>
        <ErrorNotice>{error ?? resolution.message ?? t.connection.reviewBody}</ErrorNotice>
        <Button variant="secondary" size="sm" disabled={busy} onClick={onRetry}>
          {t.refresh}
        </Button>
      </div>
    );
  }

  if (resolution.state === "needs_review") {
    return (
      <div className="s-connect-card" role="region" aria-label={t.connection.reviewTitle}>
        <h3>{t.connection.reviewTitle}</h3>
        <Notice>{t.connection.reviewBody}</Notice>
        <Button variant="secondary" size="sm" disabled={busy} onClick={onRetry}>
          {t.refresh}
        </Button>
      </div>
    );
  }

  if (resolution.state === "auth_expired") {
    return (
      <div className="s-connect-card" role="region" aria-label={t.connection.expiredTitle}>
        <h3>{t.connection.expiredTitle}</h3>
        <p>{t.connection.expiredBody}</p>
        {error && <ErrorNotice>{error}</ErrorNotice>}
        {canConnect && (
          <Button
            variant="primary"
            size="sm"
            disabled={busy}
            onClick={() => onConnect(resolution.connection?.id)}
          >
            {t.connection.reconnectButton}
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="s-connect-card" role="region" aria-label={t.connection.unconnectedTitle}>
      <h3>{t.connection.unconnectedTitle}</h3>
      <p>{t.connection.unconnectedBody}</p>
      {error && <ErrorNotice>{error}</ErrorNotice>}
      {canConnect && (
        <Button variant="primary" size="sm" disabled={busy} onClick={() => onConnect(null)}>
          {t.connection.connectButton}
        </Button>
      )}
    </div>
  );
}

export function WriteScopeBanner({
  busy,
  onAuthorizeWrite,
}: {
  busy: boolean;
  onAuthorizeWrite: () => void;
}) {
  const { t } = useLocale();
  return (
    <Notice>
      <div className="mb-row-between">
        <div>
          <strong>{t.connection.readonlyTitle}</strong>
          <p className="mb-note-muted">{t.connection.readonlyBody}</p>
        </div>
        <Button variant="primary" size="sm" disabled={busy} onClick={onAuthorizeWrite}>
          {t.connection.authorizeWrite}
        </Button>
      </div>
    </Notice>
  );
}

export function ModuleDisabledCard() {
  const { t } = useLocale();
  return (
    <div className="s-connect-card" role="region" aria-label={t.subscriptions.moduleDisabledTitle}>
      <h3>{t.subscriptions.moduleDisabledTitle}</h3>
      <p>{t.subscriptions.moduleDisabledBody}</p>
    </div>
  );
}
