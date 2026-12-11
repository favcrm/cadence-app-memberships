export type Locale = "en" | "zh-TW";

export interface SectionMeta {
  title: string;
  subtitle: string;
}

export interface Messages {
  connecting: string;
  unreachable: string;
  refresh: string;
  verifiedProviderBadge: string;
  sections: {
    members: SectionMeta;
    tiers: SectionMeta;
    subscriptions: SectionMeta;
    activity: SectionMeta;
  };
  connection: {
    unconnectedTitle: string;
    unconnectedBody: string;
    connectButton: string;
    expiredTitle: string;
    expiredBody: string;
    reconnectButton: string;
    reviewTitle: string;
    reviewBody: string;
    readonlyTitle: string;
    readonlyBody: string;
    authorizeWrite: string;
    canvasReadonly: string;
  };
  kpi: {
    totalMembers: string;
    activeTiers: string;
    activeSubscriptions: string;
    pastDue: string;
  };
  members: {
    searchPlaceholder: string;
    filters: { all: string; has_tier: string; no_tier: string; past_due: string };
    columns: { member: string; tier: string; loyalty: string; subscription: string; billing: string; joined: string };
    noTier: string;
    noSubscription: string;
    empty: string;
  };
  tiers: {
    tiersHeading: string;
    rewardsHeading: string;
    issueRewardButton: string;
    freeLabel: string;
    membersCount: (n: number) => string;
    issuedCount: (n: number) => string;
    emptyTiers: string;
    emptyRewards: string;
  };
  subscriptions: {
    createManualButton: string;
    filters: { all: string; active: string; past_due: string; cancelled: string };
    columns: { member: string; tier: string; cycle: string; amount: string; periodEnd: string; billing: string; status: string };
    manualBadge: string;
    providerBadge: (provider: string) => string;
    moduleDisabledTitle: string;
    moduleDisabledBody: string;
    empty: string;
  };
  activity: {
    filters: { all: string; loyalty: string; membership: string; subscription: string; reward: string };
    columns: { time: string; category: string; action: string; target: string; summary: string; outcome: string };
    empty: string;
  };
  statuses: {
    active: string;
    past_due: string;
    cancelled: string;
    success: string;
    failed: string;
    blocked: string;
  };
  drawer: {
    close: string;
    memberKicker: string;
    subscriptionKicker: string;
    boundaryTitle: string;
    boundaryBody: string;
    enrolTitle: string;
    selectTier: string;
    enrolButton: string;
    paymentRequiredError: string;
    loyaltyTitle: string;
    creditUnit: string;
    pointsOption: string;
    stampsOption: string;
    amountLabel: string;
    reasonLabel: string;
    reasonPlaceholder: string;
    reasonRequiredError: string;
    amountPositiveError: string;
    newBalancePreview: string;
    awardButton: string;
    awardSuccess: string;
    enrolSuccess: string;
    manageSubscription: string;
    providerPauseNote: string;
    pauseButton: string;
    resumeButton: string;
    cancelButton: string;
    cancelManualWarning: string;
    cancelProviderWarning: string;
    confirmCancelButton: string;
    cancelActionLabel: string;
    issueTitle: string;
    schemeLabel: string;
    recipientsLabel: (n: number) => string;
    expiryLabel: string;
    confirmIssueButton: string;
    createSubTitle: string;
    memberLabel: string;
    tierLabel: string;
    cycleLabel: string;
    amountOptionalLabel: string;
    manualSubHint: string;
    createSubConfirm: string;
    autoRenewYes: string;
    autoRenewNo: string;
    amountField: string;
    periodEndField: string;
    autoRenewField: string;
  };
}

export const MESSAGES: Record<Locale, Messages> = {
  en: {
    connecting: "Connecting to workspace...",
    unreachable: "Workspace bridge unavailable. Open this app inside Cadence.",
    refresh: "Refresh",
    verifiedProviderBadge: "Connected provider",
    sections: {
      members: {
        title: "Members",
        subtitle: "Search members, enrol tiers, and adjust loyalty balances — provider system of record",
      },
      tiers: {
        title: "Tiers & Rewards",
        subtitle: "Active membership tiers and loyalty reward schemes",
      },
      subscriptions: {
        title: "Subscriptions",
        subtitle: "Recurring manual and provider-billed plans",
      },
      activity: {
        title: "Activity",
        subtitle: "Read-only audit log of loyalty, tier, reward, and subscription events",
      },
    },
    connection: {
      unconnectedTitle: "Connect your provider account to manage Memberships & Loyalty",
      unconnectedBody: "Cadence connects over public OAuth 2.1 MCP and keeps member ledgers, loyalty balances, and billing records in your external account. Zero credentials are stored inside this app.",
      connectButton: "Connect via OAuth 2.1",
      expiredTitle: "Provider authorization expired",
      expiredBody: "Reconnect your account to refresh scoped OAuth tokens and resume syncing.",
      reconnectButton: "Reconnect OAuth",
      reviewTitle: "Connection scopes need review",
      reviewBody: "Open connection settings to verify requested OAuth 2.1 permissions.",
      readonlyTitle: "Read-only connection active",
      readonlyBody: "Connected with read scopes. Authorize write permissions to enrol members, award points or rewards, and manage manual subscriptions.",
      authorizeWrite: "Authorize write scopes",
      canvasReadonly: "Read-only canvas preview. Open the full app to run write actions.",
    },
    kpi: {
      totalMembers: "Total members",
      activeTiers: "Active tiers",
      activeSubscriptions: "Active subscriptions",
      pastDue: "Past due / attention",
    },
    members: {
      searchPlaceholder: "Search member name, email, or phone...",
      filters: { all: "All", has_tier: "With tier", no_tier: "No tier", past_due: "Past due" },
      columns: {
        member: "Member",
        tier: "Tier",
        loyalty: "Points & Stamps",
        subscription: "Subscription",
        billing: "Billing Source",
        joined: "Joined",
      },
      noTier: "Not enrolled",
      noSubscription: "—",
      empty: "No matching members found.",
    },
    tiers: {
      tiersHeading: "Membership tiers",
      rewardsHeading: "Loyalty reward schemes",
      issueRewardButton: "Issue reward",
      freeLabel: "Free",
      membersCount: (n) => `${n} member${n === 1 ? "" : "s"}`,
      issuedCount: (n) => `${n} issued`,
      emptyTiers: "No membership tiers configured in your connected account.",
      emptyRewards: "No reward schemes configured yet.",
    },
    subscriptions: {
      createManualButton: "+ Manual subscription",
      filters: { all: "All", active: "Active", past_due: "Past due", cancelled: "Cancelled" },
      columns: {
        member: "Member",
        tier: "Tier",
        cycle: "Billing",
        amount: "Amount",
        periodEnd: "Period End",
        billing: "Billing Source",
        status: "Status",
      },
      manualBadge: "Manual",
      providerBadge: (p) => `Provider (${p.charAt(0).toUpperCase() + p.slice(1)})`,
      moduleDisabledTitle: "Subscriptions module not enabled on this plan",
      moduleDisabledBody: "Your connected account has memberships and loyalty enabled, while the recurring subscriptions module is currently turned off.",
      empty: "No subscriptions match this filter.",
    },
    activity: {
      filters: { all: "All", loyalty: "Loyalty", membership: "Membership", subscription: "Subscription", reward: "Reward" },
      columns: { time: "Time", category: "Category", action: "Action", target: "Target", summary: "Summary / Reason", outcome: "Outcome" },
      empty: "No audit events recorded yet.",
    },
    statuses: {
      active: "Active",
      past_due: "Past due",
      cancelled: "Cancelled",
      success: "OK",
      failed: "Failed",
      blocked: "Blocked",
    },
    drawer: {
      close: "Close",
      memberKicker: "Member record",
      subscriptionKicker: "Subscription record",
      boundaryTitle: "Source of truth & CRM boundary",
      boundaryBody: "Member tiers, loyalty points, and subscriptions remain anchored in your connected external provider with zero duplicate database sync. AI specialists read this live data alongside workspace CRM threads before owner sign-off.",
      enrolTitle: "Membership tier & enrolment",
      selectTier: "Target tier",
      enrolButton: "Enrol / change tier",
      paymentRequiredError: "PAYMENT_REQUIRED: Paid tiers require checkout on your provider before enrolment, or record a non-renewing manual subscription on the Subscriptions screen.",
      loyaltyTitle: "Loyalty balance & adjustment",
      creditUnit: "Credit field",
      pointsOption: "Points",
      stampsOption: "Stamps",
      amountLabel: "Amount",
      reasonLabel: "Audit reason (required)",
      reasonPlaceholder: "e.g. Studio check-in bonus or goodwill adjustment",
      reasonRequiredError: "Audit reason is required before crediting points or stamps.",
      amountPositiveError: "Enter a positive integer amount.",
      newBalancePreview: "New balance after credit:",
      awardButton: "Award points / stamps",
      awardSuccess: "Credited loyalty balance and recorded audit entry.",
      enrolSuccess: "Membership enrolment updated.",
      manageSubscription: "Manage subscription →",
      providerPauseNote: "Provider-billed subscriptions cannot be paused via MCP — manage billing pauses at the payment gateway or schedule end-of-period cancellation below.",
      pauseButton: "Pause (mark past due)",
      resumeButton: "Resume subscription",
      cancelButton: "Cancel subscription",
      cancelManualWarning: "This manual subscription record will be marked cancelled immediately. Continue?",
      cancelProviderWarning: "Provider-billed subscription: cancellation will be scheduled at the end of the current billing period. Paid access continues until period end.",
      confirmCancelButton: "Confirm cancellation",
      cancelActionLabel: "Cancel",
      issueTitle: "Issue reward",
      schemeLabel: "Reward scheme",
      recipientsLabel: (n) => `Select recipients (${n} selected)`,
      expiryLabel: "Expiry date (optional)",
      confirmIssueButton: "Confirm & issue reward",
      createSubTitle: "Create manual subscription",
      memberLabel: "Member",
      tierLabel: "Membership tier",
      cycleLabel: "Billing cycle",
      amountOptionalLabel: "Override amount (optional)",
      manualSubHint: "Creates a non-renewing manual record (autoRenew = false). Use your payment gateway checkout for recurring auto-billed plans.",
      createSubConfirm: "Create manual subscription",
      autoRenewYes: "Yes (Provider)",
      autoRenewNo: "No (Manual)",
      amountField: "Amount",
      periodEndField: "Next / Period End",
      autoRenewField: "Auto-renew",
    },
  },
  "zh-TW": {
    connecting: "正在連接工作區...",
    unreachable: "無法連接工作區橋接介面，請在 Cadence 內開啟此應用程式。",
    refresh: "重新整理",
    verifiedProviderBadge: "已連結平台",
    sections: {
      members: {
        title: "會員名單",
        subtitle: "搜尋會員檔案、辦理入會與調整積分印花 — 以外部平台為唯一真實來源",
      },
      tiers: {
        title: "等級與獎賞",
        subtitle: "查看有效會員等級與忠誠度獎賞計劃",
      },
      subscriptions: {
        title: "週期會籍",
        subtitle: "管理手動及支付商自動扣款週期會籍",
      },
      activity: {
        title: "操作紀錄",
        subtitle: "唯讀追蹤積分、會籍等級、獎賞與訂閱操作審計紀錄",
      },
    },
    connection: {
      unconnectedTitle: "連結外部帳戶以管理會員與積分獎賞",
      unconnectedBody: "Cadence 透過公開 OAuth 2.1 MCP 連接，所有會員帳本、積分餘額與扣款紀錄均安全保留於您的外部平台，此應用程式不儲存任何憑證。",
      connectButton: "透過 OAuth 2.1 連結",
      expiredTitle: "平台授權已到期",
      expiredBody: "請重新連結帳戶以更新 OAuth 授權權杖並恢復同步。",
      reconnectButton: "重新授權連結",
      reviewTitle: "連線權限需要複核",
      reviewBody: "請檢查並確認所需的 OAuth 2.1 授權範圍。",
      readonlyTitle: "目前已啟用唯讀授權",
      readonlyBody: "目前僅授予唯讀權限。授權寫入權限即可辦理入會、發放積分或獎賞及管理手動訂閱。",
      authorizeWrite: "授權寫入權限",
      canvasReadonly: "畫布唯讀預覽模式。請開啟完整應用程式以執行寫入操作。",
    },
    kpi: {
      totalMembers: "會員總數",
      activeTiers: "有效等級數",
      activeSubscriptions: "有效週期會籍",
      pastDue: "逾期 / 待處理",
    },
    members: {
      searchPlaceholder: "搜尋會員姓名、電郵或電話...",
      filters: { all: "全部", has_tier: "已有等級", no_tier: "未有等級", past_due: "會籍逾期" },
      columns: {
        member: "會員",
        tier: "目前等級",
        loyalty: "積分 / 印花",
        subscription: "會籍狀態",
        billing: "計費來源",
        joined: "加入日期",
      },
      noTier: "未加入等級",
      noSubscription: "—",
      empty: "找不到符合條件的會員。",
    },
    tiers: {
      tiersHeading: "會員等級方案",
      rewardsHeading: "忠誠度獎賞計劃",
      issueRewardButton: "發放獎賞",
      freeLabel: "免費",
      membersCount: (n) => `${n} 位會員`,
      issuedCount: (n) => `已發放 ${n} 次`,
      emptyTiers: "已連結的帳戶尚未設定會員等級。",
      emptyRewards: "尚未設定獎賞計劃。",
    },
    subscriptions: {
      createManualButton: "+ 新增手動會籍",
      filters: { all: "全部", active: "使用中", past_due: "已逾期", cancelled: "已取消" },
      columns: {
        member: "會員",
        tier: "等級",
        cycle: "週期",
        amount: "金額",
        periodEnd: "到期 / 續期日",
        billing: "計費來源",
        status: "狀態",
      },
      manualBadge: "手動紀錄",
      providerBadge: (p) => `支付商 (${p.charAt(0).toUpperCase() + p.slice(1)})`,
      moduleDisabledTitle: "目前方案尚未啟用週期會籍模組",
      moduleDisabledBody: "已連結的商戶帳戶已啟用會員等級與積分模組，但週期會籍模組目前為停用狀態。",
      empty: "沒有符合篩選條件的週期會籍。",
    },
    activity: {
      filters: { all: "全部", loyalty: "積分印花", membership: "會員等級", subscription: "週期會籍", reward: "獎賞發放" },
      columns: { time: "時間", category: "分類", action: "操作", target: "對象", summary: "摘要 / 原因", outcome: "結果" },
      empty: "暫無審計操作紀錄。",
    },
    statuses: {
      active: "使用中",
      past_due: "已逾期",
      cancelled: "已取消",
      success: "成功",
      failed: "失敗",
      blocked: "已阻擋",
    },
    drawer: {
      close: "關閉",
      memberKicker: "會員檔案",
      subscriptionKicker: "週期會籍",
      boundaryTitle: "資料來源與 CRM 分工邊界",
      boundaryBody: "會員等級、積分餘額與會籍帳本保留於外部平台（不進行重複資料庫同步）。AI 專員會在對話中同時參閱工作區 CRM 紀錄與即時會員權益，再交由負責任人員確認。",
      enrolTitle: "會員等級與入會設定",
      selectTier: "目標等級",
      enrolButton: "加入 / 變更等級",
      paymentRequiredError: "PAYMENT_REQUIRED：此為付費等級，須先於外部平台完成收款結帳，或於「週期會籍」建立手動會籍紀錄。",
      loyaltyTitle: "積分／印花餘額與發放",
      creditUnit: "發放項目",
      pointsOption: "積分 (Points)",
      stampsOption: "印花 (Stamps)",
      amountLabel: "數量",
      reasonLabel: "審計原因（必填）",
      reasonPlaceholder: "例如：到店打卡獎賞或客服補償發放",
      reasonRequiredError: "請填寫審計原因後再發放積分或印花。",
      amountPositiveError: "請輸入大於 0 的整數數量。",
      newBalancePreview: "發放後預計餘額：",
      awardButton: "發放積分 / 印花",
      awardSuccess: "已發放積分並寫入審計紀錄。",
      enrolSuccess: "已更新會員等級。",
      manageSubscription: "管理週期會籍 →",
      providerPauseNote: "由支付商託管的自動扣款會籍無法透過 MCP 暫停——請於支付商後台操作，或於下方排程期末取消。",
      pauseButton: "暫停（標為逾期）",
      resumeButton: "恢復使用中",
      cancelButton: "取消會籍",
      cancelManualWarning: "此手動會籍紀錄將立即標記為已取消，確定繼續？",
      cancelProviderWarning: "此為支付商自動扣款會籍：取消後將於本計費週期結束時停止續期，期間權益照常有效。",
      confirmCancelButton: "確認取消會籍",
      cancelActionLabel: "取消",
      issueTitle: "發放獎賞",
      schemeLabel: "獎賞計劃",
      recipientsLabel: (n) => `選取會員（已選 ${n} 位）`,
      expiryLabel: "到期日（選填）",
      confirmIssueButton: "確認發放獎賞",
      createSubTitle: "新增手動週期會籍",
      memberLabel: "會員",
      tierLabel: "會員等級",
      cycleLabel: "計費週期",
      amountOptionalLabel: "自訂金額（選填）",
      manualSubHint: "建立不自動續期的手動會籍紀錄（autoRenew = false）。若需自動扣款請透過支付商結帳連結。",
      createSubConfirm: "建立手動會籍",
      autoRenewYes: "是（自動續期）",
      autoRenewNo: "否（手動紀錄）",
      amountField: "金額",
      periodEndField: "下次／結束日期",
      autoRenewField: "自動續期",
    },
  },
};
