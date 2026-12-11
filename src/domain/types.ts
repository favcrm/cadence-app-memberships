export type ConnectionState =
  | "active"
  | "unconnected"
  | "auth_expired"
  | "needs_review"
  | "scope_missing"
  | "refused";

export interface McpConnectionSummary {
  id: string;
  name?: string;
  endpoint_url?: string;
  status: string;
  needs_review?: boolean;
  revision?: number;
  oauth_scopes?: string[];
  oauth_resource_url?: string;
}

export interface ConnectionResolution {
  state: ConnectionState;
  connection: McpConnectionSummary | null;
  message?: string;
}

export type SubscriptionStatus = "active" | "past_due" | "cancelled";
export type SubscriptionProviderKind = "manual" | "stripe" | "qfpay" | "provider";
export type LoyaltyUnit = "points" | "stamps";
export type AuditCategory = "all" | "loyalty" | "membership" | "subscription" | "reward";

export interface MemberSummary {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  lifeStage: string;
  tierId: string | null;
  tierName: string | null;
  points: number;
  stamps: number;
  credits: number;
  createdAt: string;
}

export interface LoyaltyBalance {
  enrolled: boolean;
  tierId: string | null;
  tierName: string | null;
  status: string | null;
  memberSince: string | null;
  expiresAt: string | null;
  points: number;
  stamps: number;
  credits: number;
  lifetimePoints: number;
}

export interface MembershipTierItem {
  id: string;
  name: string;
  description: string | null;
  priceMinor: number;
  currency: string;
  billingCycle: string | null;
  memberCount: number;
  isDefault: boolean;
  isActive: boolean;
}

export interface RewardSchemeItem {
  id: string;
  name: string;
  description: string | null;
  schemeType: string;
  pointsRequired: number;
  stampsRequired: number;
  issuedCount: number;
  isActive: boolean;
}

export interface SubscriptionItem {
  id: string;
  accountId: string;
  memberName: string;
  tierId: string | null;
  tierName: string | null;
  provider: SubscriptionProviderKind;
  billingCycle: "monthly" | "quarterly" | "yearly" | "one_off";
  amountMajor: number;
  currency: string;
  autoRenew: boolean;
  status: SubscriptionStatus;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
}

export interface AuditLogItem {
  id: string;
  createdAt: string;
  category: Exclude<AuditCategory, "all">;
  action: string;
  target: string;
  summary: string;
  outcome: "success" | "failed" | "blocked";
}

export interface EnrolMembershipInput {
  accountId: string;
  tierId?: string;
  expiresAt?: string;
}

export interface EnrolMembershipResult {
  membershipId: string | null;
  tierId: string | null;
  status: string;
}

export interface EarnLoyaltyInput {
  accountId: string;
  field: LoyaltyUnit;
  amount: number;
  reason: string;
}

export interface IssueRewardsInput {
  giftOfferId: string;
  memberIds: string[];
  expiresAt?: string;
}

export interface CreateSubscriptionInput {
  accountId: string;
  tierId?: string;
  billingCycle: "monthly" | "quarterly" | "yearly" | "one_off";
  amount?: number;
  currency?: string;
  currentPeriodStart?: string;
  currentPeriodEnd?: string;
}
