import { useMemo, useState } from "react";
import { Download, ChevronDown, ChevronLeft, ChevronRight, RefreshCw, User } from "lucide-react";
import AdminLayout from "./AdminLayout";
import { useListPaymentsQuery } from "../services/api/paymentApi";
import { useListUserRewardsQuery } from "../services/api/userRewardApi";
import {
  GRAPH_PERIODS,
  useGetCarrotDistributionQuery,
  useGetCoinDistributionQuery,
  useGetTopBundlesQuery,
  useGetWalletSummaryQuery,
} from "../services/api/graphApi";
import { getErrorMessage } from "../lib/apiHelpers";
import { colors } from "../theme";

const PAGE_SIZE = 4;
const EMPTY_DIST_ITEMS = [];
const EMPTY_BUNDLE_ITEMS = [];
const DIST_COLOR_FALLBACK = colors.primaryBright;

/** Visual chrome for wallet KPI cards — values/notes from /graph/v1/wallet-summary */
const WALLET_STAT_META = [
  { key: "carrots_distributed", label: "Total Carrots Distributed", noteColor: colors.primaryBright },
  { key: "coins_distributed", label: "Total Coins Distributed", noteColor: colors.accentSoft },
  { key: "carrots_redeemed", label: "Carrots Redeemed", noteColor: colors.dangerSoft },
  { key: "users_with_transactions", label: "Users with Transactions", noteColor: colors.textLight },
  { key: "coin_purchase_revenue", label: "Coin Purchases Revenue", noteColor: colors.primaryBright },
];

const TYPE_OPTIONS = [
  { value: "all", label: "All types" },
  { value: "Coin Purchase", label: "Coin Purchase" },
  { value: "Redemption", label: "Redemption" },
];

const PERIOD_OPTIONS = [
  { value: "all", label: "All time" },
  { value: "month", label: "This month" },
  { value: "30d", label: "Last 30 days" },
];

const GRAPH_PERIOD_OPTIONS = [
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];

const BORDER_COLOR = colors.border;
const ROW_BORDER = colors.borderSoft;
const CARD_STYLE = { backgroundColor: colors.surface, borderColor: BORDER_COLOR };

function formatMoney(n) {
  return `$${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

function formatDateTime(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  const date = d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return `${date}, ${time}`;
}

function exportCsv(rows) {
  const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const header = ["Txn ID", "User ID", "Date", "Type", "Description", "Amount"];
  const lines = rows.map((r) =>
    [r.txn, r.userId, new Date(r.date).toISOString(), r.type, r.desc, r.amount].map(esc).join(",")
  );
  const csv = [header.map(esc).join(","), ...lines].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "wallet-events.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function DistBar({ label, value, pct, color }) {
  // Visual clamp only — API pct is used as-is for display width intent
  const width = Math.max(0, Math.min(100, Number(pct) || 0));
  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-between font-['Montserrat'] font-medium text-xs leading-4 tracking-[0.6px]">
        <span style={{ color: colors.textPrimary }}>{label}</span>
        <span style={{ color: colors.textLight }}>{value}</span>
      </div>
      <div className="w-full h-3 rounded-full" style={{ backgroundColor: colors.surface }}>
        <div
          className="h-3 rounded-[4px]"
          style={{
            width: `${width}%`,
            backgroundColor: color || DIST_COLOR_FALLBACK,
          }}
        />
      </div>
    </div>
  );
}

function DistSkeleton({ rows = 3 }) {
  return (
    <div className="flex flex-col gap-8">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex flex-col gap-3">
          <div className="flex justify-between">
            <div className="h-3 w-36 rounded animate-pulse" style={{ backgroundColor: colors.skeleton }} />
            <div className="h-3 w-12 rounded animate-pulse" style={{ backgroundColor: colors.skeleton }} />
          </div>
          <div className="w-full h-3 rounded-full animate-pulse" style={{ backgroundColor: colors.skeleton }} />
        </div>
      ))}
    </div>
  );
}

function TopBundlesSkeleton({ rows = 3 }) {
  return (
    <div className="flex flex-col gap-4">
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="flex items-center justify-between rounded-xl border p-3"
          style={{ borderColor: BORDER_COLOR }}
        >
          <div className="space-y-2">
            <div className="h-4 w-28 rounded animate-pulse" style={{ backgroundColor: colors.skeleton }} />
            <div className="h-3 w-14 rounded animate-pulse" style={{ backgroundColor: colors.skeleton }} />
          </div>
          <div className="space-y-2 text-right">
            <div className="h-4 w-12 rounded animate-pulse ml-auto" style={{ backgroundColor: colors.skeleton }} />
            <div className="h-3 w-10 rounded animate-pulse ml-auto" style={{ backgroundColor: colors.skeleton }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function Dropdown({ value, onChange, options }) {
  return (
    <div className="relative inline-block">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none font-['Montserrat'] font-normal text-sm leading-5 pl-4 pr-10 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-primary-bright"
        style={{ backgroundColor: colors.surface, borderColor: BORDER_COLOR, color: colors.textPrimary }}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
        style={{ color: colors.textPrimary }}
      />
    </div>
  );
}

const TH = "py-6 px-4 font-['Montserrat'] font-medium text-xs leading-4 tracking-[0.6px] uppercase align-middle";
const TD = "py-4 px-4 align-middle";
const PAGE_BTN =
  "h-[34px] min-w-[30px] px-3 rounded-[4px] border flex items-center justify-center font-['Montserrat'] font-medium text-xs transition";

export default function AdminWallet() {
  const {
    data: payments = null,
    isLoading: paymentsLoading,
    isError: paymentsIsError,
    error: paymentsError,
  } = useListPaymentsQuery();
  const {
    data: claimsData,
    isLoading: rewardsLoading,
    isError: rewardsIsError,
    error: rewardsError,
  } = useListUserRewardsQuery();

  const data = {
    loading: paymentsLoading || rewardsLoading,
    payments: paymentsIsError ? null : payments,
    rewards: rewardsIsError ? null : (claimsData?.rewards ?? null),
    errors: [
      ...(paymentsIsError ? [getErrorMessage(paymentsError, "Failed to load payments")] : []),
      ...(rewardsIsError ? [getErrorMessage(rewardsError, "Failed to load redemptions")] : []),
    ],
  };

  const [typeFilter, setTypeFilter] = useState("all");
  const [periodFilter, setPeriodFilter] = useState("all");
  const [txnSearch, setTxnSearch] = useState("");
  const [carrotPeriod, setCarrotPeriod] = useState("weekly");
  const [coinPeriod, setCoinPeriod] = useState("weekly");
  const [bundlesPeriod, setBundlesPeriod] = useState("weekly");
  const [summaryPeriod, setSummaryPeriod] = useState("weekly");
  const [page, setPage] = useState(1);

  const safeCarrotPeriod = GRAPH_PERIODS.includes(carrotPeriod)
    ? carrotPeriod
    : "weekly";
  const safeCoinPeriod = GRAPH_PERIODS.includes(coinPeriod) ? coinPeriod : "weekly";
  const safeBundlesPeriod = GRAPH_PERIODS.includes(bundlesPeriod)
    ? bundlesPeriod
    : "weekly";
  const safeSummaryPeriod = GRAPH_PERIODS.includes(summaryPeriod)
    ? summaryPeriod
    : "weekly";

  const {
    data: walletSummaryData,
    currentData: walletSummaryCurrent,
    isLoading: walletSummaryLoading,
    isFetching: walletSummaryFetching,
    isError: walletSummaryIsError,
    error: walletSummaryError,
    refetch: refetchWalletSummary,
  } = useGetWalletSummaryQuery({ period: safeSummaryPeriod });

  const walletSummary =
    walletSummaryCurrent ??
    (walletSummaryData?.period === safeSummaryPeriod
      ? walletSummaryData
      : undefined);

  const showSummarySkeleton =
    walletSummaryLoading || (walletSummaryFetching && !walletSummary);
  const showSummaryHardError = walletSummaryIsError && !walletSummary;
  const showSummarySoftError = walletSummaryIsError && Boolean(walletSummary);
  const summaryErrorMessage = walletSummaryIsError
    ? getErrorMessage(
        walletSummaryError,
        "Unable to load wallet summary. Please try again."
      )
    : "";

  const summaryByKey = useMemo(() => {
    const map = {};
    (walletSummary?.cards || []).forEach((card) => {
      if (card?.key) map[card.key] = card;
    });
    return map;
  }, [walletSummary]);

  const stats = WALLET_STAT_META.map((meta) => {
    const apiCard = summaryByKey[meta.key];
    return {
      key: meta.key,
      label: apiCard?.label || meta.label,
      noteColor: meta.noteColor,
      note: apiCard?.note || "",
      value: showSummarySkeleton
        ? "…"
        : showSummaryHardError
          ? "—"
          : apiCard?.value ?? "—",
    };
  });

  const {
    data: carrotDistData,
    currentData: carrotDistCurrent,
    isLoading: carrotDistLoading,
    isFetching: carrotDistFetching,
    isError: carrotDistIsError,
    error: carrotDistError,
    refetch: refetchCarrotDist,
  } = useGetCarrotDistributionQuery({ period: safeCarrotPeriod });

  // Prefer currentData so a previous period's cache never paints for a new period
  const carrotDist =
    carrotDistCurrent ??
    (carrotDistData?.period === safeCarrotPeriod ? carrotDistData : undefined);

  const carrotItems = carrotDist?.items ?? EMPTY_DIST_ITEMS;
  const showCarrotSkeleton =
    carrotDistLoading || (carrotDistFetching && !carrotDist);
  const showCarrotHardError = carrotDistIsError && !carrotDist;
  const showCarrotSoftError = carrotDistIsError && Boolean(carrotDist);
  const carrotErrorMessage = carrotDistIsError
    ? getErrorMessage(
        carrotDistError,
        "Unable to load carrot distribution. Please try again."
      )
    : "";

  const {
    data: coinDistData,
    currentData: coinDistCurrent,
    isLoading: coinDistLoading,
    isFetching: coinDistFetching,
    isError: coinDistIsError,
    error: coinDistError,
    refetch: refetchCoinDist,
  } = useGetCoinDistributionQuery({ period: safeCoinPeriod });

  const coinDist =
    coinDistCurrent ??
    (coinDistData?.period === safeCoinPeriod ? coinDistData : undefined);

  const coinItems = coinDist?.items ?? EMPTY_DIST_ITEMS;
  const showCoinSkeleton = coinDistLoading || (coinDistFetching && !coinDist);
  const showCoinHardError = coinDistIsError && !coinDist;
  const showCoinSoftError = coinDistIsError && Boolean(coinDist);
  const coinErrorMessage = coinDistIsError
    ? getErrorMessage(
        coinDistError,
        "Unable to load coin distribution. Please try again."
      )
    : "";

  const {
    data: topBundlesData,
    currentData: topBundlesCurrent,
    isLoading: topBundlesLoading,
    isFetching: topBundlesFetching,
    isError: topBundlesIsError,
    error: topBundlesError,
    refetch: refetchTopBundles,
  } = useGetTopBundlesQuery({ period: safeBundlesPeriod });

  const topBundlesPayload =
    topBundlesCurrent ??
    (topBundlesData?.period === safeBundlesPeriod ? topBundlesData : undefined);

  const topBundleItems = topBundlesPayload?.items ?? EMPTY_BUNDLE_ITEMS;
  const showBundlesSkeleton =
    topBundlesLoading || (topBundlesFetching && !topBundlesPayload);
  const showBundlesHardError = topBundlesIsError && !topBundlesPayload;
  const showBundlesSoftError = topBundlesIsError && Boolean(topBundlesPayload);
  const bundlesErrorMessage = topBundlesIsError
    ? getErrorMessage(
        topBundlesError,
        "Unable to load top bundles. Please try again."
      )
    : "";

  // ---- Economy events (coin purchases + redemptions) ----
  const events = useMemo(() => {
    const list = [];

    (data.payments || [])
      .filter((p) => p.status === 2)
      .forEach((p) => {
        list.push({
          txn: `PAY-${p.id}`,
          userId: p.user_id,
          date: p.created_at,
          type: "Coin Purchase",
          desc: `${p.coin_package?.title || "Coin package"} · ${formatMoney(Number(p.amount || 0))}`,
          amount: `+${Number(p.total_coin || 0).toLocaleString()}`,
          positive: true,
        });
      });

    (data.rewards || [])
      .filter((r) => r.status !== 4)
      .forEach((r) => {
        const carrot = Number(r.reward?.carrot || 0);
        list.push({
          txn: `RDM-${r.id}`,
          userId: r.user_id,
          date: r.created_at,
          type: "Redemption",
          desc: `${r.reward?.name || "Reward"} · ${carrot.toLocaleString()} carrots`,
          amount: `-${carrot.toLocaleString()}`,
          positive: false,
        });
      });

    return list.sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [data.payments, data.rewards]);

  const filtered = useMemo(() => {
    const now = new Date();
    const q = txnSearch.trim().toLowerCase();
    return events.filter((e) => {
      if (typeFilter !== "all" && e.type !== typeFilter) return false;
      const d = new Date(e.date);
      if (periodFilter === "month") {
        if (!(d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth())) {
          return false;
        }
      } else if (periodFilter === "30d") {
        if (!(now - d <= 30 * 24 * 60 * 60 * 1000)) return false;
      }
      if (q) {
        const hay = `${e.txn || ""} ${e.userId || ""} ${e.desc || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [events, typeFilter, periodFilter, txnSearch]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const from = filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const to = Math.min(safePage * PAGE_SIZE, filtered.length);

  const startNum = Math.max(1, Math.min(safePage - 1, totalPages - 2));
  const pageNumbers = Array.from({ length: Math.min(3, totalPages) }, (_, i) => startNum + i);

  return (
    <AdminLayout>
      <div className="flex items-start justify-between mb-7 flex-wrap gap-3">
        <div>
          <h1 className="font-['Montserrat'] font-bold text-[32px] leading-[40px]" style={{ color: colors.textPrimary }}>
            Wallet
          </h1>
          <p className="font-['Montserrat'] font-normal text-base leading-6" style={{ color: colors.textPrimary }}>
            Centralized management for in-game currency and transaction audits.
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <Dropdown
            value={safeSummaryPeriod}
            onChange={setSummaryPeriod}
            options={GRAPH_PERIOD_OPTIONS}
          />
          <button
            type="button"
            onClick={() => exportCsv(filtered)}
            disabled={filtered.length === 0}
            className="flex items-center w-[156px] h-[46px] pl-3 gap-[17.62px] rounded-lg border hover:brightness-110 transition disabled:opacity-50"
            style={{ backgroundColor: colors.button, borderColor: BORDER_COLOR, color: colors.textLight }}
          >
            <Download className="w-4 h-4 shrink-0" />
            <span className="font-['Plus_Jakarta_Sans'] font-semibold text-base leading-6 whitespace-nowrap">
              Export Data
            </span>
          </button>
        </div>
      </div>

      {showSummarySoftError && (
        <div
          className="mb-4 rounded-lg px-4 py-3 text-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
          role="status"
          style={{
            color: colors.warning,
            backgroundColor: colors.warningBg10,
            border: `1px solid ${colors.warningBg25}`,
          }}
        >
          <span>Wallet summary couldn’t refresh. Showing the last loaded results.</span>
          <button
            type="button"
            onClick={() => refetchWalletSummary()}
            disabled={walletSummaryFetching}
            className="inline-flex items-center gap-2 font-bold hover:underline disabled:opacity-60 shrink-0"
            style={{ color: colors.warning }}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${walletSummaryFetching ? "animate-spin" : ""}`} aria-hidden />
            {walletSummaryFetching ? "Refreshing…" : "Retry"}
          </button>
        </div>
      )}

      {data.errors.length > 0 && (
        <div
          className="mb-6 rounded-lg px-4 py-3 text-sm font-['Montserrat']"
          style={{
            color: colors.dangerSoft,
            backgroundColor: colors.dangerBg10,
            border: `1px solid ${colors.dangerBg25}`,
          }}
        >
          {data.errors.join(" | ")}
        </div>
      )}

      {showSummaryHardError ? (
        <div
          className="mb-10 rounded-xl border px-6 py-8 flex flex-col gap-3"
          style={CARD_STYLE}
        >
          <p className="font-['Montserrat'] text-sm font-semibold" style={{ color: colors.dangerSoft }}>
            Couldn’t load wallet summary
          </p>
          <p className="font-['Montserrat'] text-sm" style={{ color: colors.textSecondary }}>
            {summaryErrorMessage}
          </p>
          <button
            type="button"
            onClick={() => refetchWalletSummary()}
            disabled={walletSummaryFetching}
            className="inline-flex items-center justify-center gap-2 h-9 px-4 rounded-lg text-sm font-bold transition hover:brightness-110 disabled:opacity-60 self-start"
            style={{ backgroundColor: colors.button, color: colors.white }}
          >
            <RefreshCw className={`w-4 h-4 ${walletSummaryFetching ? "animate-spin" : ""}`} aria-hidden />
            {walletSummaryFetching ? "Retrying…" : "Retry"}
          </button>
        </div>
      ) : (
        <div
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-6 mb-10"
          style={{
            opacity: walletSummaryFetching && walletSummary && !walletSummaryIsError ? 0.9 : 1,
            transition: "opacity 160ms ease",
          }}
        >
          {stats.map((s) => (
            <div
              key={s.key}
              className="flex flex-col gap-1 rounded-xl border px-6 pt-6 pb-11 min-h-[207px]"
              style={CARD_STYLE}
            >
              <p
                className="font-['Montserrat'] font-medium text-xs leading-4 tracking-[0.6px] uppercase min-h-[32px]"
                style={{ color: colors.textSecondary }}
              >
                {s.label}
              </p>
              <p className="font-['Montserrat'] font-bold text-[37px] leading-[48px] text-white">
                {s.value}
              </p>
              <div className="border-t pt-[10px]" style={{ borderColor: BORDER_COLOR }}>
                <p className="font-['Montserrat'] font-medium text-sm leading-5" style={{ color: s.noteColor }}>
                  {s.note || "\u00A0"}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-10">
        <div
          className="flex flex-col gap-8 rounded-2xl border px-8 pt-[31.5px] pb-8 lg:min-h-[352px]"
          style={{
            ...CARD_STYLE,
            opacity: carrotDistFetching && carrotDist && !carrotDistIsError ? 0.9 : 1,
            transition: "opacity 160ms ease",
          }}
        >
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <h2 className="font-['Montserrat'] font-semibold text-lg leading-6" style={{ color: colors.textPrimary }}>
              Carrot distribution by type
            </h2>
            <Dropdown
              value={safeCarrotPeriod}
              onChange={setCarrotPeriod}
              options={GRAPH_PERIOD_OPTIONS}
            />
          </div>

          {showCarrotSoftError && (
            <div
              className="-mt-4 rounded-lg px-3 py-2.5 text-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
              role="status"
              style={{
                color: colors.warning,
                backgroundColor: colors.warningBg10,
                border: `1px solid ${colors.warningBg25}`,
              }}
            >
              <span>Carrot distribution couldn’t refresh. Showing the last loaded results.</span>
              <button
                type="button"
                onClick={() => refetchCarrotDist()}
                disabled={carrotDistFetching}
                className="inline-flex items-center gap-2 font-bold hover:underline disabled:opacity-60 shrink-0"
                style={{ color: colors.warning }}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${carrotDistFetching ? "animate-spin" : ""}`} aria-hidden />
                {carrotDistFetching ? "Refreshing…" : "Retry"}
              </button>
            </div>
          )}

          {showCarrotHardError ? (
            <div className="flex flex-col gap-3">
              <p className="font-['Montserrat'] text-sm font-semibold" style={{ color: colors.dangerSoft }}>
                Couldn’t load carrot distribution
              </p>
              <p className="font-['Montserrat'] text-sm" style={{ color: colors.textSecondary }}>
                {carrotErrorMessage}
              </p>
              <button
                type="button"
                onClick={() => refetchCarrotDist()}
                disabled={carrotDistFetching}
                className="inline-flex items-center justify-center gap-2 h-9 px-4 rounded-lg text-sm font-bold transition hover:brightness-110 disabled:opacity-60 self-start"
                style={{ backgroundColor: colors.button, color: colors.white }}
              >
                <RefreshCw className={`w-4 h-4 ${carrotDistFetching ? "animate-spin" : ""}`} aria-hidden />
                {carrotDistFetching ? "Retrying…" : "Retry"}
              </button>
            </div>
          ) : showCarrotSkeleton ? (
            <DistSkeleton />
          ) : carrotItems.length === 0 ? (
            <p className="font-['Montserrat'] text-sm" style={{ color: colors.textSecondary }}>
              No carrot distribution data for this period.
            </p>
          ) : (
            carrotItems.map((d) => (
              <DistBar
                key={d.label}
                label={d.label}
                value={d.value}
                pct={d.pct}
                color={d.color}
              />
            ))
          )}
        </div>

        <div
          className="flex flex-col gap-8 rounded-2xl border px-8 pt-[31.5px] pb-8 lg:min-h-[352px]"
          style={{
            ...CARD_STYLE,
            opacity: coinDistFetching && coinDist && !coinDistIsError ? 0.9 : 1,
            transition: "opacity 160ms ease",
          }}
        >
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <h2 className="font-['Montserrat'] font-semibold text-lg leading-6" style={{ color: colors.textPrimary }}>
              Coin distribution by type
            </h2>
            <Dropdown
              value={safeCoinPeriod}
              onChange={setCoinPeriod}
              options={GRAPH_PERIOD_OPTIONS}
            />
          </div>

          {showCoinSoftError && (
            <div
              className="-mt-4 rounded-lg px-3 py-2.5 text-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
              role="status"
              style={{
                color: colors.warning,
                backgroundColor: colors.warningBg10,
                border: `1px solid ${colors.warningBg25}`,
              }}
            >
              <span>Coin distribution couldn’t refresh. Showing the last loaded results.</span>
              <button
                type="button"
                onClick={() => refetchCoinDist()}
                disabled={coinDistFetching}
                className="inline-flex items-center gap-2 font-bold hover:underline disabled:opacity-60 shrink-0"
                style={{ color: colors.warning }}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${coinDistFetching ? "animate-spin" : ""}`} aria-hidden />
                {coinDistFetching ? "Refreshing…" : "Retry"}
              </button>
            </div>
          )}

          {showCoinHardError ? (
            <div className="flex flex-col gap-3">
              <p className="font-['Montserrat'] text-sm font-semibold" style={{ color: colors.dangerSoft }}>
                Couldn’t load coin distribution
              </p>
              <p className="font-['Montserrat'] text-sm" style={{ color: colors.textSecondary }}>
                {coinErrorMessage}
              </p>
              <button
                type="button"
                onClick={() => refetchCoinDist()}
                disabled={coinDistFetching}
                className="inline-flex items-center justify-center gap-2 h-9 px-4 rounded-lg text-sm font-bold transition hover:brightness-110 disabled:opacity-60 self-start"
                style={{ backgroundColor: colors.button, color: colors.white }}
              >
                <RefreshCw className={`w-4 h-4 ${coinDistFetching ? "animate-spin" : ""}`} aria-hidden />
                {coinDistFetching ? "Retrying…" : "Retry"}
              </button>
            </div>
          ) : showCoinSkeleton ? (
            <DistSkeleton />
          ) : coinItems.length === 0 ? (
            <p className="font-['Montserrat'] text-sm" style={{ color: colors.textSecondary }}>
              No coin distribution data for this period.
            </p>
          ) : (
            coinItems.map((d) => (
              <DistBar
                key={d.label}
                label={d.label}
                value={d.value}
                pct={d.pct}
                color={d.color}
              />
            ))
          )}
        </div>

        <div
          className="flex flex-col gap-6 rounded-2xl border p-8 lg:min-h-[352px]"
          style={{
            ...CARD_STYLE,
            opacity: topBundlesFetching && topBundlesPayload && !topBundlesIsError ? 0.9 : 1,
            transition: "opacity 160ms ease",
          }}
        >
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <h2 className="font-['Montserrat'] font-semibold text-lg leading-6" style={{ color: colors.textPrimary }}>
              Top Bundles
            </h2>
            <Dropdown
              value={safeBundlesPeriod}
              onChange={setBundlesPeriod}
              options={GRAPH_PERIOD_OPTIONS}
            />
          </div>

          {showBundlesSoftError && (
            <div
              className="-mt-2 rounded-lg px-3 py-2.5 text-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
              role="status"
              style={{
                color: colors.warning,
                backgroundColor: colors.warningBg10,
                border: `1px solid ${colors.warningBg25}`,
              }}
            >
              <span>Top bundles couldn’t refresh. Showing the last loaded results.</span>
              <button
                type="button"
                onClick={() => refetchTopBundles()}
                disabled={topBundlesFetching}
                className="inline-flex items-center gap-2 font-bold hover:underline disabled:opacity-60 shrink-0"
                style={{ color: colors.warning }}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${topBundlesFetching ? "animate-spin" : ""}`} aria-hidden />
                {topBundlesFetching ? "Refreshing…" : "Retry"}
              </button>
            </div>
          )}

          <div className="flex flex-col gap-4">
            {showBundlesHardError ? (
              <div className="flex flex-col gap-3">
                <p className="font-['Montserrat'] text-sm font-semibold" style={{ color: colors.dangerSoft }}>
                  Couldn’t load top bundles
                </p>
                <p className="font-['Montserrat'] text-sm" style={{ color: colors.textSecondary }}>
                  {bundlesErrorMessage}
                </p>
                <button
                  type="button"
                  onClick={() => refetchTopBundles()}
                  disabled={topBundlesFetching}
                  className="inline-flex items-center justify-center gap-2 h-9 px-4 rounded-lg text-sm font-bold transition hover:brightness-110 disabled:opacity-60 self-start"
                  style={{ backgroundColor: colors.button, color: colors.white }}
                >
                  <RefreshCw className={`w-4 h-4 ${topBundlesFetching ? "animate-spin" : ""}`} aria-hidden />
                  {topBundlesFetching ? "Retrying…" : "Retry"}
                </button>
              </div>
            ) : showBundlesSkeleton ? (
              <TopBundlesSkeleton />
            ) : topBundleItems.length === 0 ? (
              <p className="font-['Montserrat'] text-sm" style={{ color: colors.textSecondary }}>
                No top bundles for this period.
              </p>
            ) : (
              topBundleItems.map((b, i) => (
                <div
                  key={`${b.name}-${i}`}
                  className="flex items-center justify-between rounded-xl border p-3"
                  style={{ borderColor: BORDER_COLOR }}
                >
                  <div>
                    <p className="font-['Montserrat'] font-bold text-sm leading-5" style={{ color: colors.textPrimary }}>
                      {b.name}
                    </p>
                    <p
                      className="font-['Montserrat'] font-medium text-xs leading-4 tracking-[0.6px]"
                      style={{ color: colors.textSecondary }}
                    >
                      {b.price}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-['Montserrat'] font-bold text-sm leading-5" style={{ color: colors.primaryBright }}>
                      {b.sold_label}
                    </p>
                    <p
                      className="font-['Montserrat'] font-medium text-[10px] leading-4 tracking-[0.6px] uppercase"
                      style={{ color: colors.muted40 }}
                    >
                      {b.status_label}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border overflow-hidden" style={CARD_STYLE}>
        <div
          className="flex items-center justify-between flex-wrap gap-3 p-6 border-b"
          style={{ borderColor: BORDER_COLOR }}
        >
          <h2 className="font-['Montserrat'] font-bold text-[32px] leading-[40px]" style={{ color: colors.textPrimary }}>
            Recent Economy Events
          </h2>
          <div className="flex items-center gap-4 flex-wrap">
            <input
              type="search"
              value={txnSearch}
              onChange={(e) => {
                setTxnSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search transaction ID"
              aria-label="Search transaction ID"
              className="h-10 min-w-[180px] px-3 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-bright"
              style={{
                backgroundColor: colors.button,
                border: `1px solid ${BORDER_COLOR}`,
                color: colors.textLight,
              }}
            />
            <Dropdown
              value={typeFilter}
              onChange={(v) => {
                setTypeFilter(v);
                setPage(1);
              }}
              options={TYPE_OPTIONS}
            />
            <Dropdown
              value={periodFilter}
              onChange={(v) => {
                setPeriodFilter(v);
                setPage(1);
              }}
              options={PERIOD_OPTIONS}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full table-fixed text-left min-w-[920px]">
            <colgroup>
              <col style={{ width: 94 }} />
              <col style={{ width: 169 }} />
              <col style={{ width: 102 }} />
              <col style={{ width: 142 }} />
              <col style={{ width: 211 }} />
              <col style={{ width: 91 }} />
              <col style={{ width: 111 }} />
            </colgroup>
            <thead>
              <tr style={{ backgroundColor: colors.surfaceElevated, borderBottom: `1px solid ${BORDER_COLOR}`, color: colors.textPrimary }}>
                <th className={`${TH} pl-6 pr-2`}>Txn ID</th>
                <th className={TH}>User</th>
                <th className={TH}>
                  <span className="block max-w-[50px]">Date &amp; Time</span>
                </th>
                <th className={TH}>Type</th>
                <th className={TH}>Description</th>
                <th className={`${TH} text-right`}>Amount</th>
                <th className={`${TH} text-right pr-6`}>Balance</th>
              </tr>
            </thead>
            <tbody>
              {data.loading && (
                <tr>
                  <td colSpan={7} className="py-6 pl-6 font-['Montserrat'] text-sm" style={{ color: colors.textSecondary }}>
                    Loading events...
                  </td>
                </tr>
              )}

              {!data.loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-6 pl-6 font-['Montserrat'] text-sm" style={{ color: colors.textSecondary }}>
                    No economy events found.
                  </td>
                </tr>
              )}

              {pageItems.map((e, i) => (
                <tr
                  key={e.txn}
                  style={i < pageItems.length - 1 ? { borderBottom: `1px solid ${ROW_BORDER}` } : undefined}
                >
                  <td
                    className={`${TD} pl-6 pr-2 whitespace-nowrap font-['Montserrat'] font-medium text-xs leading-4 tracking-[0.6px]`}
                    style={{ color: colors.textSecondary }}
                  >
                    {e.txn}
                  </td>
                  <td className={TD}>
                    <div className="flex items-center gap-3">
                      <span
                        className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center"
                        style={{ backgroundColor: colors.buttonAlt, color: colors.primary }}
                      >
                        <User className="w-4 h-4" />
                      </span>
                      <div className="flex flex-col">
                        <span className="font-['Montserrat'] font-bold text-sm leading-5" style={{ color: colors.textPrimary }}>
                          User #{e.userId}
                        </span>
                        <span className="font-['Montserrat'] font-normal text-[10px] leading-[15px]" style={{ color: colors.textSecondary }}>
                          USR-{String(e.userId).padStart(5, "0")}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className={TD}>
                    <p className="max-w-[54px] font-['Montserrat'] font-normal text-sm leading-5" style={{ color: colors.textSecondary }}>
                      {formatDateTime(e.date)}
                    </p>
                  </td>
                  <td className={TD}>
                    <span
                      className="inline-block rounded-full border px-[10px] py-[2px] font-['Montserrat'] font-bold text-[10px] leading-[15px] uppercase whitespace-nowrap text-center"
                      style={{
                        backgroundColor: colors.primaryBg10,
                        borderColor: colors.primaryBg20,
                        color: colors.primary,
                      }}
                    >
                      {e.type}
                    </span>
                  </td>
                  <td className={TD}>
                    <p className="max-w-[128px] font-['Montserrat'] font-normal text-sm leading-5" style={{ color: colors.textSecondary }}>
                      {e.desc}
                    </p>
                  </td>
                  <td
                    className={`${TD} text-right font-['Montserrat'] font-bold text-base leading-6`}
                    style={{ color: e.positive ? colors.primary : colors.dangerSoft }}
                  >
                    {e.amount}
                  </td>
                  {/* Balance: API mein nahi hai */}
                  <td
                    className={`${TD} pr-6 text-right font-['Montserrat'] font-medium text-xs leading-4 tracking-[0.6px]`}
                    style={{ color: colors.textPrimary }}
                  >
                    -
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div
          className="flex items-center justify-between flex-wrap gap-3 p-6 border-t"
          style={{ borderColor: BORDER_COLOR }}
        >
          <span
            className="font-['Montserrat'] font-medium text-base leading-4 tracking-[0.6px]"
            style={{ color: colors.textSecondary }}
          >
            Showing {from}-{to} of {filtered.length} events
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(Math.max(1, safePage - 1))}
              disabled={safePage === 1}
              className={`${PAGE_BTN} disabled:opacity-40`}
              style={{ backgroundColor: colors.surface, borderColor: colors.borderDark, color: colors.textSecondary }}
            >
              <ChevronLeft className="w-3 h-3" />
            </button>
            {pageNumbers.map((n) => (
              <button
                key={n}
                onClick={() => setPage(n)}
                className={PAGE_BTN}
                style={
                  n === safePage
                    ? { backgroundColor: colors.primaryBright, borderColor: colors.primaryBright, color: colors.surface, fontWeight: 700 }
                    : { backgroundColor: colors.surface, borderColor: colors.borderDark, color: colors.textSecondary }
                }
              >
                {n}
              </button>
            ))}
            <button
              onClick={() => setPage(Math.min(totalPages, safePage + 1))}
              disabled={safePage === totalPages}
              className={`${PAGE_BTN} disabled:opacity-40`}
              style={{ backgroundColor: colors.surface, borderColor: colors.borderDark, color: colors.textSecondary }}
            >
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}