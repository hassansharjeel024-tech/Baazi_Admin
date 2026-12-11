import { compact } from "../../lib/apiHelpers";
import { baseApi } from "./baseApi";

export const GRAPH_PERIODS = ["weekly", "monthly", "yearly"];

function toFiniteNumber(raw) {
  if (raw === null || raw === undefined || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

function normalizeGame(row) {
  if (!row || typeof row !== "object") return null;
  const name = typeof row.name === "string" ? row.name.trim() : "";
  if (!name) return null;

  const pctRaw = toFiniteNumber(row.pct);
  const pct = pctRaw === null ? 0 : Math.max(0, pctRaw);
  const value =
    row.value === null || row.value === undefined || row.value === ""
      ? "—"
      : String(row.value);
  const color =
    typeof row.color === "string" && row.color.trim() ? row.color.trim() : null;

  return { name, value, pct, color };
}

function normalizeSegment(row) {
  if (!row || typeof row !== "object") return null;
  const label = typeof row.label === "string" ? row.label.trim() : "";
  if (!label) return null;
  const pctRaw = toFiniteNumber(row.pct);
  return {
    label,
    pct: pctRaw === null ? 0 : Math.max(0, pctRaw),
  };
}

/** Normalize / validate GET /graph/v1/overview payload. */
export function normalizeDashboardOverview(data, requestedPeriod = "weekly") {
  if (!data || typeof data !== "object") {
    throw Object.assign(new Error("Invalid dashboard overview response."), {
      status: "CUSTOM_ERROR",
    });
  }

  const periodRaw =
    typeof data.period === "string" ? data.period.toLowerCase() : requestedPeriod;
  const period = GRAPH_PERIODS.includes(periodRaw) ? periodRaw : requestedPeriod;

  const games = Array.isArray(data.games)
    ? data.games.map(normalizeGame).filter(Boolean)
    : [];

  const pbRaw = data.platform_breakdown;
  let platform_breakdown = null;

  if (pbRaw && typeof pbRaw === "object") {
    const segments = Array.isArray(pbRaw.segments)
      ? pbRaw.segments.map(normalizeSegment).filter(Boolean)
      : [];

    const highlight_label =
      typeof pbRaw.highlight_label === "string" && pbRaw.highlight_label.trim()
        ? pbRaw.highlight_label.trim()
        : segments[0]?.label || null;

    const highlightPctRaw = toFiniteNumber(pbRaw.highlight_pct);
    const highlight_pct =
      highlightPctRaw !== null
        ? Math.max(0, highlightPctRaw)
        : segments.find((s) => s.label === highlight_label)?.pct ?? null;

    const arcPctRaw = toFiniteNumber(pbRaw.arc_pct);
    const arc_pct = arcPctRaw === null ? 0 : Math.max(0, Math.min(100, arcPctRaw));

    platform_breakdown = {
      segments,
      highlight_label,
      highlight_pct,
      arc_pct,
    };
  }

  return { period, games, platform_breakdown };
}

function normalizeSparkBar(row) {
  if (!row || typeof row !== "object") return null;
  const height = toFiniteNumber(row.height);
  const opacity = toFiniteNumber(row.opacity);
  if (height === null || opacity === null) return null;
  return {
    height: Math.max(0, height),
    opacity: Math.max(0, Math.min(1, opacity)),
  };
}

/** Normalize / validate GET /graph/v1/prize-pool payload. */
export function normalizePrizePool(data, requestedPeriod = "weekly") {
  if (!data || typeof data !== "object") {
    throw Object.assign(new Error("Invalid prize pool response."), {
      status: "CUSTOM_ERROR",
    });
  }

  const periodRaw =
    typeof data.period === "string" ? data.period.toLowerCase() : requestedPeriod;
  const period = GRAPH_PERIODS.includes(periodRaw) ? periodRaw : requestedPeriod;

  const total = toFiniteNumber(data.total);
  const total_label =
    typeof data.total_label === "string" && data.total_label.trim()
      ? data.total_label.trim()
      : null;

  const spark_bars = Array.isArray(data.spark_bars)
    ? data.spark_bars.map(normalizeSparkBar).filter(Boolean)
    : [];

  return { period, total, total_label, spark_bars };
}

function normalizeDistributionItem(row) {
  if (!row || typeof row !== "object") return null;
  const label = typeof row.label === "string" ? row.label.trim() : "";
  if (!label) return null;

  const pctRaw = toFiniteNumber(row.pct);
  const pct = pctRaw === null ? 0 : Math.max(0, pctRaw);
  const value =
    row.value === null || row.value === undefined || row.value === ""
      ? "—"
      : String(row.value);
  const color =
    typeof row.color === "string" && row.color.trim() ? row.color.trim() : null;

  return { label, value, pct, color };
}

/** Normalize / validate GET /graph/v1/carrot-distribution payload. */
export function normalizeCarrotDistribution(data, requestedPeriod = "weekly") {
  if (!data || typeof data !== "object") {
    throw Object.assign(new Error("Invalid carrot distribution response."), {
      status: "CUSTOM_ERROR",
    });
  }

  const periodRaw =
    typeof data.period === "string" ? data.period.toLowerCase() : requestedPeriod;
  const period = GRAPH_PERIODS.includes(periodRaw) ? periodRaw : requestedPeriod;

  const items = Array.isArray(data.items)
    ? data.items.map(normalizeDistributionItem).filter(Boolean)
    : [];

  return { period, items };
}

function normalizeTopBundle(row) {
  if (!row || typeof row !== "object") return null;
  const name = typeof row.name === "string" ? row.name.trim() : "";
  if (!name) return null;

  const price =
    row.price === null || row.price === undefined || row.price === ""
      ? "—"
      : String(row.price);
  const sold = toFiniteNumber(row.sold);
  const sold_label =
    typeof row.sold_label === "string" && row.sold_label.trim()
      ? row.sold_label.trim()
      : sold !== null
        ? String(sold)
        : "—";
  const status_label =
    typeof row.status_label === "string" && row.status_label.trim()
      ? row.status_label.trim()
      : "—";

  return { name, price, sold, sold_label, status_label };
}

/** Normalize / validate GET /graph/v1/top-bundles payload. */
export function normalizeTopBundles(data, requestedPeriod = "weekly") {
  if (!data || typeof data !== "object") {
    throw Object.assign(new Error("Invalid top bundles response."), {
      status: "CUSTOM_ERROR",
    });
  }

  const periodRaw =
    typeof data.period === "string" ? data.period.toLowerCase() : requestedPeriod;
  const period = GRAPH_PERIODS.includes(periodRaw) ? periodRaw : requestedPeriod;

  const items = Array.isArray(data.items)
    ? data.items.map(normalizeTopBundle).filter(Boolean)
    : [];

  return { period, items };
}

function resolvePeriod(data, requestedPeriod = "weekly") {
  const periodRaw =
    typeof data?.period === "string" ? data.period.toLowerCase() : requestedPeriod;
  return GRAPH_PERIODS.includes(periodRaw) ? periodRaw : requestedPeriod;
}

function normalizeStatSparkBars(bars) {
  if (!Array.isArray(bars)) return [];
  return bars.map(normalizeSparkBar).filter(Boolean);
}

function normalizeDashboardStatCard(row) {
  if (!row || typeof row !== "object") return null;
  const key = typeof row.key === "string" ? row.key.trim() : "";
  if (!key) return null;
  const label =
    typeof row.label === "string" && row.label.trim() ? row.label.trim() : key;
  const value =
    row.value === null || row.value === undefined || row.value === ""
      ? "—"
      : String(row.value);
  return {
    key,
    label,
    value,
    spark_bars: normalizeStatSparkBars(row.spark_bars),
  };
}

/** Normalize GET /graph/v1/dashboard-stats */
export function normalizeDashboardStats(data, requestedPeriod = "weekly") {
  if (!data || typeof data !== "object") {
    throw Object.assign(new Error("Invalid dashboard stats response."), {
      status: "CUSTOM_ERROR",
    });
  }
  const period = resolvePeriod(data, requestedPeriod);
  const cards = Array.isArray(data.cards)
    ? data.cards.map(normalizeDashboardStatCard).filter(Boolean)
    : [];
  return { period, cards };
}

function normalizeWalletSummaryCard(row) {
  if (!row || typeof row !== "object") return null;
  const key = typeof row.key === "string" ? row.key.trim() : "";
  if (!key) return null;
  const label =
    typeof row.label === "string" && row.label.trim() ? row.label.trim() : key;
  const value =
    row.value === null || row.value === undefined || row.value === ""
      ? "—"
      : String(row.value);
  const note =
    typeof row.note === "string" && row.note.trim() ? row.note.trim() : "";
  return { key, label, value, note };
}

/** Normalize GET /graph/v1/wallet-summary */
export function normalizeWalletSummary(data, requestedPeriod = "weekly") {
  if (!data || typeof data !== "object") {
    throw Object.assign(new Error("Invalid wallet summary response."), {
      status: "CUSTOM_ERROR",
    });
  }
  const period = resolvePeriod(data, requestedPeriod);
  const cards = Array.isArray(data.cards)
    ? data.cards.map(normalizeWalletSummaryCard).filter(Boolean)
    : [];
  return { period, cards };
}

/** Normalize GET /graph/v1/coin-distribution (same shape as carrot-distribution). */
export function normalizeCoinDistribution(data, requestedPeriod = "weekly") {
  return normalizeCarrotDistribution(data, requestedPeriod);
}

/** Normalize GET /graph/v1/active-players */
export function normalizeActivePlayers(data, requestedPeriod = "weekly") {
  if (!data || typeof data !== "object") {
    throw Object.assign(new Error("Invalid active players response."), {
      status: "CUSTOM_ERROR",
    });
  }
  const period = resolvePeriod(data, requestedPeriod);
  const total = toFiniteNumber(data.total);
  const total_label =
    typeof data.total_label === "string" && data.total_label.trim()
      ? data.total_label.trim()
      : total !== null
        ? String(total)
        : "—";
  const growth_percent = toFiniteNumber(data.growth_percent);
  const growth_label =
    typeof data.growth_label === "string" && data.growth_label.trim()
      ? data.growth_label.trim()
      : null;
  return { period, total, total_label, growth_percent, growth_label };
}

/** Normalize GET /graph/v1/referral-overview */
export function normalizeReferralOverview(data, requestedPeriod = "weekly") {
  if (!data || typeof data !== "object") {
    throw Object.assign(new Error("Invalid referral overview response."), {
      status: "CUSTOM_ERROR",
    });
  }
  const period = resolvePeriod(data, requestedPeriod);
  const labelOr = (labelKey, numKey) => {
    if (typeof data[labelKey] === "string" && data[labelKey].trim()) {
      return data[labelKey].trim();
    }
    const n = toFiniteNumber(data[numKey]);
    return n === null ? "—" : String(n);
  };
  return {
    period,
    total_referrals_label: labelOr("total_referrals_label", "total_referrals"),
    joined_via_referrals_label: labelOr(
      "joined_via_referrals_label",
      "joined_via_referrals"
    ),
    carrots_rewarded_label: labelOr("carrots_rewarded_label", "carrots_rewarded"),
    avg_referrals_per_user_label: labelOr(
      "avg_referrals_per_user_label",
      "avg_referrals_per_user"
    ),
  };
}

function normalizeTopReferrer(row) {
  if (!row || typeof row !== "object") return null;
  const user_id = row.user_id ?? row.id ?? null;
  const display_name =
    typeof row.display_name === "string" && row.display_name.trim()
      ? row.display_name.trim()
      : typeof row.username === "string" && row.username.trim()
        ? row.username.trim()
        : "—";
  const avatarImage =
    typeof row.avatar?.image === "string" && row.avatar.image.trim()
      ? row.avatar.image.trim()
      : null;
  return {
    user_id,
    display_name,
    avatar: avatarImage,
    referred: toFiniteNumber(row.referred) ?? 0,
    joined: toFiniteNumber(row.joined) ?? 0,
    earned_label:
      typeof row.earned_label === "string" && row.earned_label.trim()
        ? row.earned_label.trim()
        : "—",
  };
}

/** Normalize GET /graph/v1/top-referrers */
export function normalizeTopReferrers(data, requestedPeriod = "weekly") {
  if (!data || typeof data !== "object") {
    throw Object.assign(new Error("Invalid top referrers response."), {
      status: "CUSTOM_ERROR",
    });
  }
  const period = resolvePeriod(data, requestedPeriod);
  const items = Array.isArray(data.items)
    ? data.items.map(normalizeTopReferrer).filter(Boolean)
    : [];
  return { period, items };
}

function graphPeriodParams(period) {
  return compact({
    period: GRAPH_PERIODS.includes(period) ? period : "weekly",
  });
}

export const graphApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    /** GET /graph/v1/overview?period=weekly|monthly|yearly */
    getDashboardOverview: builder.query({
      query: ({ period = "weekly" } = {}) => ({
        url: "/graph/v1/overview",
        params: graphPeriodParams(period),
      }),
      transformResponse: (response, _meta, arg) =>
        normalizeDashboardOverview(
          response?.data ?? response,
          arg?.period || "weekly"
        ),
      providesTags: (_result, _err, arg) => [
        { type: "DashboardOverview", id: arg?.period || "weekly" },
      ],
    }),

    /** GET /graph/v1/dashboard-stats?period=weekly|monthly|yearly */
    getDashboardStats: builder.query({
      query: ({ period = "weekly" } = {}) => ({
        url: "/graph/v1/dashboard-stats",
        params: graphPeriodParams(period),
      }),
      transformResponse: (response, _meta, arg) =>
        normalizeDashboardStats(
          response?.data ?? response,
          arg?.period || "weekly"
        ),
      providesTags: (_result, _err, arg) => [
        { type: "DashboardStats", id: arg?.period || "weekly" },
      ],
    }),

    /** GET /graph/v1/prize-pool?period=weekly|monthly|yearly */
    getPrizePool: builder.query({
      query: ({ period = "weekly" } = {}) => ({
        url: "/graph/v1/prize-pool",
        params: graphPeriodParams(period),
      }),
      transformResponse: (response, _meta, arg) =>
        normalizePrizePool(response?.data ?? response, arg?.period || "weekly"),
      providesTags: (_result, _err, arg) => [
        { type: "PrizePool", id: arg?.period || "weekly" },
      ],
    }),

    /** GET /graph/v1/carrot-distribution?period=weekly|monthly|yearly */
    getCarrotDistribution: builder.query({
      query: ({ period = "weekly" } = {}) => ({
        url: "/graph/v1/carrot-distribution",
        params: graphPeriodParams(period),
      }),
      transformResponse: (response, _meta, arg) =>
        normalizeCarrotDistribution(
          response?.data ?? response,
          arg?.period || "weekly"
        ),
      providesTags: (_result, _err, arg) => [
        { type: "CarrotDistribution", id: arg?.period || "weekly" },
      ],
    }),

    /** GET /graph/v1/coin-distribution?period=weekly|monthly|yearly */
    getCoinDistribution: builder.query({
      query: ({ period = "weekly" } = {}) => ({
        url: "/graph/v1/coin-distribution",
        params: graphPeriodParams(period),
      }),
      transformResponse: (response, _meta, arg) =>
        normalizeCoinDistribution(
          response?.data ?? response,
          arg?.period || "weekly"
        ),
      providesTags: (_result, _err, arg) => [
        { type: "CoinDistribution", id: arg?.period || "weekly" },
      ],
    }),

    /** GET /graph/v1/top-bundles?period=weekly|monthly|yearly */
    getTopBundles: builder.query({
      query: ({ period = "weekly" } = {}) => ({
        url: "/graph/v1/top-bundles",
        params: graphPeriodParams(period),
      }),
      transformResponse: (response, _meta, arg) =>
        normalizeTopBundles(response?.data ?? response, arg?.period || "weekly"),
      providesTags: (_result, _err, arg) => [
        { type: "TopBundles", id: arg?.period || "weekly" },
      ],
    }),

    /** GET /graph/v1/wallet-summary?period=weekly|monthly|yearly */
    getWalletSummary: builder.query({
      query: ({ period = "weekly" } = {}) => ({
        url: "/graph/v1/wallet-summary",
        params: graphPeriodParams(period),
      }),
      transformResponse: (response, _meta, arg) =>
        normalizeWalletSummary(
          response?.data ?? response,
          arg?.period || "weekly"
        ),
      providesTags: (_result, _err, arg) => [
        { type: "WalletSummary", id: arg?.period || "weekly" },
      ],
    }),

    /** GET /graph/v1/active-players?period=weekly|monthly|yearly */
    getActivePlayers: builder.query({
      query: ({ period = "weekly" } = {}) => ({
        url: "/graph/v1/active-players",
        params: graphPeriodParams(period),
      }),
      transformResponse: (response, _meta, arg) =>
        normalizeActivePlayers(
          response?.data ?? response,
          arg?.period || "weekly"
        ),
      providesTags: (_result, _err, arg) => [
        { type: "ActivePlayers", id: arg?.period || "weekly" },
      ],
    }),

    /** GET /graph/v1/referral-overview?period=weekly|monthly|yearly */
    getReferralOverview: builder.query({
      query: ({ period = "weekly" } = {}) => ({
        url: "/graph/v1/referral-overview",
        params: graphPeriodParams(period),
      }),
      transformResponse: (response, _meta, arg) =>
        normalizeReferralOverview(
          response?.data ?? response,
          arg?.period || "weekly"
        ),
      providesTags: (_result, _err, arg) => [
        { type: "ReferralOverview", id: arg?.period || "weekly" },
      ],
    }),

    /** GET /graph/v1/top-referrers?period=weekly|monthly|yearly&limit=5 */
    getTopReferrers: builder.query({
      query: ({ period = "weekly", limit = 5 } = {}) => ({
        url: "/graph/v1/top-referrers",
        params: compact({
          period: GRAPH_PERIODS.includes(period) ? period : "weekly",
          limit,
        }),
      }),
      transformResponse: (response, _meta, arg) =>
        normalizeTopReferrers(
          response?.data ?? response,
          arg?.period || "weekly"
        ),
      providesTags: (_result, _err, arg) => [
        {
          type: "TopReferrers",
          id: `${arg?.period || "weekly"}-${arg?.limit ?? 5}`,
        },
      ],
    }),
  }),
});

export const {
  useGetDashboardOverviewQuery,
  useGetDashboardStatsQuery,
  useGetPrizePoolQuery,
  useGetCarrotDistributionQuery,
  useGetCoinDistributionQuery,
  useGetTopBundlesQuery,
  useGetWalletSummaryQuery,
  useGetActivePlayersQuery,
  useGetReferralOverviewQuery,
  useGetTopReferrersQuery,
} = graphApi;
