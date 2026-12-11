import {
  compact,
  filenameFromContentDisposition,
  getErrorMessage,
} from "../../lib/apiHelpers";
import { baseApi } from "./baseApi";

export const ADMIN_REFERRAL_PERIODS = ["weekly", "monthly", "yearly"];

function toFiniteNumber(raw) {
  if (raw === null || raw === undefined || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function normalizeAdminReferralSettings(data) {
  if (!data || typeof data !== "object") {
    throw Object.assign(new Error("Invalid referral settings response."), {
      status: "CUSTOM_ERROR",
    });
  }

  const referrer_reward = toFiniteNumber(data.referrer_reward);
  const joiner_reward = toFiniteNumber(data.joiner_reward);
  const maxRaw = data.max_referrals_per_user;
  const max_referrals_per_user =
    maxRaw === null || maxRaw === undefined || maxRaw === ""
      ? null
      : toFiniteNumber(maxRaw);

  const max_referrals_label =
    typeof data.max_referrals_label === "string" && data.max_referrals_label.trim()
      ? data.max_referrals_label.trim()
      : max_referrals_per_user === null
        ? "UNLIMITED"
        : String(max_referrals_per_user);

  const status = toFiniteNumber(data.status);
  const status_label =
    typeof data.status_label === "string" && data.status_label.trim()
      ? data.status_label.trim()
      : status === 2
        ? "INACTIVE"
        : "ACTIVE";

  return {
    referrer_reward: referrer_reward ?? 0,
    joiner_reward: joiner_reward ?? 0,
    max_referrals_per_user,
    max_referrals_label,
    status: status === 2 ? 2 : 1,
    status_label,
  };
}

function normalizeAdminReferrerRow(row) {
  if (!row || typeof row !== "object") return null;
  const id = row.id ?? row.user_id;
  if (id === null || id === undefined) return null;

  const display_name =
    typeof row.display_name === "string" && row.display_name.trim()
      ? row.display_name.trim()
      : "—";
  const avatar =
    typeof row.avatar?.image === "string" && row.avatar.image.trim()
      ? row.avatar.image.trim()
      : null;
  const tier =
    typeof row.tier === "string" && row.tier.trim()
      ? row.tier.trim().startsWith("Tier:")
        ? row.tier.trim()
        : `Tier: ${row.tier.trim()}`
      : "";
  const referral_code =
    typeof row.referral_code === "string" && row.referral_code.trim()
      ? row.referral_code.trim()
      : "—";

  return {
    id,
    user_id: row.user_id ?? id,
    display_name,
    avatar,
    tier,
    referral_code,
    invited: toFiniteNumber(row.invited) ?? 0,
    joined: toFiniteNumber(row.joined) ?? 0,
    earned_label:
      typeof row.earned_label === "string" && row.earned_label.trim()
        ? row.earned_label.trim()
        : "—",
    last_activity_at: row.last_activity_at || null,
  };
}

export function normalizeAdminReferralsList(payload) {
  const root = payload?.data && Array.isArray(payload.data) ? payload : payload;
  const rows = Array.isArray(root?.data)
    ? root.data
    : Array.isArray(root)
      ? root
      : [];
  const metaRaw = root?.meta || {};
  const data = rows.map(normalizeAdminReferrerRow).filter(Boolean);
  const total = toFiniteNumber(metaRaw.total) ?? data.length;
  const limit = toFiniteNumber(metaRaw.limit) ?? 10;
  const page = toFiniteNumber(metaRaw.page) ?? 1;
  const pages =
    toFiniteNumber(metaRaw.pages) ??
    Math.max(1, Math.ceil(total / Math.max(1, limit)));

  return {
    data,
    meta: { total, limit, page, pages },
  };
}

export const adminReferralApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    /** GET /admin-referral/v1/settings */
    getAdminReferralSettings: builder.query({
      query: () => "/admin-referral/v1/settings",
      transformResponse: (response) =>
        normalizeAdminReferralSettings(response?.data ?? response),
      providesTags: [{ type: "AdminReferralSettings", id: "CURRENT" }],
    }),

    /** PATCH /admin-referral/v1/settings */
    updateAdminReferralSettings: builder.mutation({
      query: (body) => ({
        url: "/admin-referral/v1/settings",
        method: "PATCH",
        body: compact(body),
      }),
      transformResponse: (response) =>
        normalizeAdminReferralSettings(response?.data ?? response),
      invalidatesTags: [
        { type: "AdminReferralSettings", id: "CURRENT" },
        "ReferralOverview",
        "TopReferrers",
        "AdminReferrals",
      ],
    }),

    /** GET /admin-referral/v1/list */
    listAdminReferrals: builder.query({
      query: ({
        period = "weekly",
        page = 1,
        limit = 10,
        search,
      } = {}) => ({
        url: "/admin-referral/v1/list",
        params: compact({
          period: ADMIN_REFERRAL_PERIODS.includes(period) ? period : "weekly",
          page,
          limit,
          search,
        }),
      }),
      transformResponse: (response) =>
        normalizeAdminReferralsList(response?.data ?? response),
      providesTags: (_result, _err, arg) => [
        {
          type: "AdminReferrals",
          id: `${arg?.period || "weekly"}-${arg?.page || 1}-${arg?.search || ""}`,
        },
      ],
    }),

    /** GET /admin-referral/v1/export → CSV blob */
    exportAdminReferralsCsv: builder.mutation({
      async queryFn({ period = "weekly" } = {}, _api, _extraOptions, baseQuery) {
        const safePeriod = ADMIN_REFERRAL_PERIODS.includes(period)
          ? period
          : "weekly";
        const fallbackName = `referrals-${safePeriod}.csv`;

        const result = await baseQuery({
          url: "/admin-referral/v1/export",
          method: "GET",
          params: compact({ period: safePeriod }),
          responseHandler: async (response) => {
            const disposition = response.headers.get("content-disposition");
            const blob = await response.blob();
            return { blob, disposition };
          },
        });

        if (result.error) {
          let message = "Failed to export referrals. Please try again.";
          const data = result.error.data;
          if (data?.blob instanceof Blob) {
            try {
              const text = await data.blob.text();
              const json = JSON.parse(text);
              message = json?.message || json?.error || message;
            } catch {
              /* keep default */
            }
          } else {
            message = getErrorMessage(result.error, message);
          }
          return {
            error: {
              status: result.error.status,
              message,
              data: result.error.data,
            },
          };
        }

        const payload = result.data;
        const blob = payload?.blob;
        if (!(blob instanceof Blob)) {
          return {
            error: {
              status: "CUSTOM_ERROR",
              message: "Invalid export response.",
            },
          };
        }
        if ((blob.type || "").includes("application/json")) {
          let message = "Failed to export referrals. Please try again.";
          try {
            const json = JSON.parse(await blob.text());
            message = json?.message || json?.error || message;
          } catch {
            /* keep */
          }
          return { error: { status: "CUSTOM_ERROR", message } };
        }
        if (blob.size === 0) {
          return {
            error: {
              status: "CUSTOM_ERROR",
              message: "Export returned an empty file.",
            },
          };
        }

        return {
          data: {
            blob,
            filename: filenameFromContentDisposition(
              payload.disposition,
              fallbackName
            ),
            period: safePeriod,
          },
        };
      },
    }),
  }),
});

export const {
  useGetAdminReferralSettingsQuery,
  useUpdateAdminReferralSettingsMutation,
  useListAdminReferralsQuery,
  useExportAdminReferralsCsvMutation,
} = adminReferralApi;
