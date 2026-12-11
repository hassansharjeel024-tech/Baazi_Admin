import { useEffect, useMemo, useRef, useState } from "react";
import {
  Download,
  Settings2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  User,
  X,
} from "lucide-react";
import AdminLayout from "./AdminLayout";
import DataTable from "./ui/DataTable";
import {
  GRAPH_PERIODS,
  useGetReferralOverviewQuery,
  useGetTopReferrersQuery,
} from "../services/api/graphApi";
import {
  ADMIN_REFERRAL_PERIODS,
  useExportAdminReferralsCsvMutation,
  useGetAdminReferralSettingsQuery,
  useListAdminReferralsQuery,
  useUpdateAdminReferralSettingsMutation,
} from "../services/api/adminReferralApi";
import {
  downloadBlob,
  getErrorMessage,
} from "../lib/apiHelpers";
import { colors } from "../theme";

const TOPREF_AVATAR_SIZE = 32;
const ACTIVITY_PAGE_SIZE = 10;
const DEFAULT_PERIOD = "weekly";

const CARD_BG = colors.surface;
const CARD_BORDER = colors.border;
const TEXT_MUTED = colors.textPrimary;
const TEXT_LIGHT = colors.textLight;
const TEXT_GREY = colors.textSecondary;
const ACCENT = colors.primaryBright;
const TABLE_HEAD_BG = colors.surfaceElevated;
const BUTTON_BORDER = colors.primaryPale;
const CODE_CHIP_BG = colors.backgroundInk;
const AVATAR_BG = colors.surfaceMuted;
const AVATAR_BORDER = colors.borderMid;

const FONT_MONT = { fontFamily: "'Montserrat', sans-serif" };
const FONT_JAKARTA = { fontFamily: "'Plus Jakarta Sans', sans-serif" };

const cardStyle = {
  backgroundColor: CARD_BG,
  border: `1px solid ${CARD_BORDER}`,
};

const thStyle = {
  padding: "16px 24px",
  textAlign: "left",
  borderBottom: `1px solid ${CARD_BORDER}`,
};

const numThStyle = {
  ...thStyle,
  textAlign: "right",
  whiteSpace: "nowrap",
  width: "1%",
};

const nameStyle = {
  fontWeight: 700,
  fontSize: 16,
  lineHeight: "24px",
  color: TEXT_LIGHT,
};

const numCellStyle = {
  ...FONT_JAKARTA,
  fontWeight: 400,
  fontSize: 16,
  lineHeight: "24px",
  color: TEXT_LIGHT,
  padding: "16px 24px",
};

const earnedCellStyle = {
  fontWeight: 500,
  fontSize: 16,
  lineHeight: "24px",
  color: ACCENT,
  padding: "16px 24px",
};

const logNameStyle = {
  ...FONT_JAKARTA,
  fontWeight: 700,
  fontSize: 16,
  lineHeight: "24px",
  color: colors.white,
};

const logCountStyle = {
  ...FONT_JAKARTA,
  fontWeight: 700,
  fontSize: 16,
  lineHeight: "24px",
  color: TEXT_LIGHT,
  padding: "16px 24px",
  textAlign: "center",
};

const logDateStyle = {
  ...FONT_JAKARTA,
  fontWeight: 400,
  fontSize: 16,
  lineHeight: "24px",
  color: TEXT_GREY,
  padding: "16px 24px",
  textAlign: "right",
};

const OVERVIEW_CARDS = [
  { key: "total_referrals_label", label: "TOTAL REFERRALS" },
  { key: "joined_via_referrals_label", label: "JOINED VIA REFERRALS" },
  { key: "carrots_rewarded_label", label: "CARROTS REWARDED" },
  { key: "avg_referrals_per_user_label", label: "AVG. REFERRALS/\u200BUSERS" },
];

function formatActivityDate(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function AvatarImg({ src, alt, size, rounded = "full", squareBorder = false }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <span
        className="shrink-0 flex items-center justify-center"
        style={{
          width: size,
          height: size,
          borderRadius: rounded === "full" ? "9999px" : 4,
          backgroundColor: AVATAR_BG,
          border: squareBorder ? `1px solid ${AVATAR_BORDER}` : undefined,
          color: ACCENT,
        }}
        aria-hidden
      >
        <User size={Math.max(12, Math.floor(size * 0.45))} />
      </span>
    );
  }
  return (
    <img
      src={src}
      alt={alt || ""}
      className="object-cover shrink-0"
      style={{
        width: size,
        height: size,
        borderRadius: rounded === "full" ? "9999px" : 4,
        backgroundColor: AVATAR_BG,
        border: squareBorder ? `1px solid ${AVATAR_BORDER}` : undefined,
      }}
      onError={() => setFailed(true)}
    />
  );
}

function SoftError({ message, onRetry, isRetrying }) {
  return (
    <div
      className="mb-4 rounded-lg px-4 py-3 text-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
      role="status"
      style={{
        ...FONT_MONT,
        color: colors.warning,
        backgroundColor: colors.warningBg10,
        border: `1px solid ${colors.warningBg25}`,
      }}
    >
      <span>{message}</span>
      <button
        type="button"
        onClick={onRetry}
        disabled={isRetrying}
        className="inline-flex items-center gap-2 font-bold hover:underline disabled:opacity-60 shrink-0"
        style={{ color: colors.warning }}
      >
        <RefreshCw className={`w-3.5 h-3.5 ${isRetrying ? "animate-spin" : ""}`} aria-hidden />
        {isRetrying ? "Refreshing…" : "Retry"}
      </button>
    </div>
  );
}

export default function AdminReferrals() {
  const [period, setPeriod] = useState(DEFAULT_PERIOD);
  const safePeriod = ADMIN_REFERRAL_PERIODS.includes(period)
    ? period
    : GRAPH_PERIODS.includes(period)
      ? period
      : "weekly";
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput.trim()), 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const PERIOD_OPTIONS = [
    { value: "weekly", label: "Weekly" },
    { value: "monthly", label: "Monthly" },
    { value: "yearly", label: "Yearly" },
  ];
  const [notice, setNotice] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsForm, setSettingsForm] = useState({
    referrer_reward: "",
    joiner_reward: "",
    max_referrals_per_user: "",
    status: 1,
  });
  const [settingsError, setSettingsError] = useState("");
  const [savingSettings, setSavingSettings] = useState(false);
  const activitySectionRef = useRef(null);

  const {
    data: overviewData,
    currentData: overviewCurrent,
    isLoading: overviewLoading,
    isFetching: overviewFetching,
    isError: overviewIsError,
    error: overviewError,
    refetch: refetchOverview,
  } = useGetReferralOverviewQuery({ period: safePeriod });

  const overview =
    overviewCurrent ??
    (overviewData?.period === safePeriod ? overviewData : undefined);

  const {
    data: topData,
    currentData: topCurrent,
    isLoading: topLoading,
    isFetching: topFetching,
    isError: topIsError,
    error: topError,
    refetch: refetchTop,
  } = useGetTopReferrersQuery({ period: safePeriod, limit: 5 });

  const topPayload =
    topCurrent ?? (topData?.period === safePeriod ? topData : undefined);
  const topItems = topPayload?.items ?? [];

  const {
    data: settings,
    isLoading: settingsLoading,
    isFetching: settingsFetching,
    isError: settingsIsError,
    error: settingsErr,
    refetch: refetchSettings,
  } = useGetAdminReferralSettingsQuery();

  const [updateSettings] = useUpdateAdminReferralSettingsMutation();
  const [exportCsv, { isLoading: exporting }] =
    useExportAdminReferralsCsvMutation();

  const {
    data: listPayload,
    isLoading: listLoading,
    isFetching: listFetching,
    isError: listIsError,
    error: listError,
    refetch: refetchList,
  } = useListAdminReferralsQuery({
    period: safePeriod,
    page,
    limit: ACTIVITY_PAGE_SIZE,
    search: debouncedSearch || undefined,
  });

  const activityRows = listPayload?.data ?? [];
  const meta = listPayload?.meta ?? {
    total: 0,
    limit: ACTIVITY_PAGE_SIZE,
    page: 1,
    pages: 1,
  };
  const totalPages = Math.max(1, meta.pages || 1);
  const safePage = Math.min(page, totalPages);

  const showOverviewSkeleton = overviewLoading || (overviewFetching && !overview);
  const showOverviewHard = overviewIsError && !overview;
  const showOverviewSoft = overviewIsError && Boolean(overview);

  const showTopSkeleton = topLoading || (topFetching && !topPayload);
  const showTopHard = topIsError && !topPayload;
  const showTopSoft = topIsError && Boolean(topPayload);

  const showListSkeleton = listLoading || (listFetching && !listPayload);
  const showListHard = listIsError && !listPayload;
  const showListSoft = listIsError && Boolean(listPayload);

  const settingsRows = useMemo(() => {
    if (!settings) return [];
    return [
      {
        label: "Reward per referral (referrer)",
        value: `${settings.referrer_reward} CARROTS`,
        labelWidth: 154,
        valueWidth: 79,
      },
      {
        label: "Reward for new joiner",
        value: `${settings.joiner_reward} CARROTS`,
      },
      {
        label: "Max referrals per user",
        value: settings.max_referrals_label,
      },
    ];
  }, [settings]);

  const topReferrerColumns = useMemo(
    () => [
      {
        key: "user",
        header: "USER",
        headerStyle: { ...thStyle, width: "100%" },
        cellStyle: { padding: "16px 24px" },
        render: (row) => (
          <div className="flex items-center gap-3">
            <AvatarImg
              src={row.avatar}
              alt={row.display_name}
              size={TOPREF_AVATAR_SIZE}
            />
            <span style={nameStyle}>{row.display_name}</span>
          </div>
        ),
      },
      {
        key: "referred",
        header: "REFERRED",
        headerStyle: numThStyle,
        cellClassName: "text-right",
        cellStyle: numCellStyle,
        accessor: "referred",
      },
      {
        key: "joined",
        header: "JOINED",
        headerStyle: numThStyle,
        cellClassName: "text-right",
        cellStyle: numCellStyle,
        accessor: "joined",
      },
      {
        key: "earned",
        header: "EARNED",
        headerStyle: numThStyle,
        cellClassName: "text-right",
        cellStyle: earnedCellStyle,
        accessor: "earned_label",
      },
    ],
    []
  );

  const activityColumns = useMemo(
    () => [
      {
        key: "referrer",
        header: "REFERRER",
        headerStyle: { ...thStyle, width: "20.7%" },
        cellStyle: { padding: "16px 24px" },
        render: (row) => (
          <div className="flex items-center gap-3">
            <AvatarImg
              src={row.avatar}
              alt={row.display_name}
              size={40}
              rounded="square"
              squareBorder
            />
            <div className="min-w-0">
              <p style={logNameStyle}>{row.display_name}</p>
              {row.tier ? (
                <p style={{ fontSize: 14, lineHeight: "24px", color: TEXT_GREY }}>
                  {row.tier}
                </p>
              ) : null}
            </div>
          </div>
        ),
      },
      {
        key: "code",
        header: (
          <>
            REFERRAL
            <br />
            CODE
          </>
        ),
        headerStyle: { ...thStyle, width: "18.2%" },
        cellStyle: { padding: "16px 24px" },
        render: (row) => (
          <span
            className="inline-flex items-center rounded"
            style={{
              padding: "2.5px 12px",
              backgroundColor: CODE_CHIP_BG,
              border: `1px solid ${CARD_BORDER}`,
              color: ACCENT,
              fontWeight: 500,
              fontSize: 16,
              lineHeight: "24px",
            }}
          >
            {row.referral_code}
          </span>
        ),
      },
      {
        key: "invited",
        header: "INVITED",
        headerStyle: { ...thStyle, width: "12.4%", textAlign: "center" },
        cellStyle: logCountStyle,
        accessor: "invited",
      },
      {
        key: "joined",
        header: "JOINED",
        headerStyle: { ...thStyle, width: "11.5%", textAlign: "center" },
        cellStyle: logCountStyle,
        accessor: "joined",
      },
      {
        key: "earned",
        header: (
          <>
            CARROTS
            <br />
            EARNED
          </>
        ),
        headerStyle: { ...thStyle, width: "18.7%", textAlign: "right" },
        cellClassName: "text-right",
        cellStyle: earnedCellStyle,
        accessor: "earned_label",
      },
      {
        key: "lastActivity",
        header: (
          <>
            LAST
            <br />
            ACTIVITY
          </>
        ),
        headerStyle: { ...thStyle, width: "18.5%", textAlign: "right" },
        cellStyle: logDateStyle,
        render: (row) => formatActivityDate(row.last_activity_at),
      },
    ],
    []
  );

  async function handleExport() {
    setNotice("");
    try {
      const result = await exportCsv({ period: safePeriod }).unwrap();
      downloadBlob(result.blob, result.filename);
      setNotice("Referrals exported successfully.");
    } catch (err) {
      setNotice(getErrorMessage(err, "Failed to export referrals."));
    }
  }

  function openSettingsEditor() {
    if (!settings) return;
    setSettingsForm({
      referrer_reward: String(settings.referrer_reward ?? ""),
      joiner_reward: String(settings.joiner_reward ?? ""),
      max_referrals_per_user:
        settings.max_referrals_per_user === null ||
        settings.max_referrals_per_user === undefined
          ? ""
          : String(settings.max_referrals_per_user),
      status: settings.status === 2 ? 2 : 1,
    });
    setSettingsError("");
    setSettingsOpen(true);
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    setSettingsError("");
    const referrer_reward = Number(settingsForm.referrer_reward);
    const joiner_reward = Number(settingsForm.joiner_reward);
    if (!Number.isFinite(referrer_reward) || referrer_reward < 0) {
      setSettingsError("Referrer reward must be a valid number.");
      return;
    }
    if (!Number.isFinite(joiner_reward) || joiner_reward < 0) {
      setSettingsError("Joiner reward must be a valid number.");
      return;
    }
    const maxRaw = String(settingsForm.max_referrals_per_user || "").trim();
    let max_referrals_per_user = null;
    if (maxRaw !== "") {
      max_referrals_per_user = Number(maxRaw);
      if (!Number.isFinite(max_referrals_per_user) || max_referrals_per_user < 1) {
        setSettingsError("Max referrals must be empty (unlimited) or at least 1.");
        return;
      }
    }

    setSavingSettings(true);
    try {
      await updateSettings({
        referrer_reward,
        joiner_reward,
        max_referrals_per_user,
        status: settingsForm.status === 2 ? 2 : 1,
      }).unwrap();
      setSettingsOpen(false);
      setNotice("Referral settings updated.");
    } catch (err) {
      setSettingsError(getErrorMessage(err, "Failed to update settings."));
    } finally {
      setSavingSettings(false);
    }
  }

  function scrollToActivity() {
    activitySectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <AdminLayout>
      <div style={FONT_MONT}>
        <div className="flex items-start justify-between mb-10 flex-wrap gap-3">
          <div>
            <h1
              style={{
                fontWeight: 700,
                fontSize: 32,
                lineHeight: "40px",
                color: TEXT_MUTED,
              }}
            >
              Referrals
            </h1>
            <p
              style={{
                fontWeight: 400,
                fontSize: 16,
                lineHeight: "24px",
                color: TEXT_MUTED,
              }}
            >
              Manage network expansion and conversion performance.
            </p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <input
              type="search"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Search referrals"
              aria-label="Search referrals"
              className="rounded-lg px-3 py-2.5 text-sm focus:outline-none min-w-[180px]"
              style={{
                ...FONT_MONT,
                backgroundColor: colors.button,
                border: `1px solid ${CARD_BORDER}`,
                color: colors.textLight,
              }}
            />
            <div className="relative inline-block">
              <select
                value={safePeriod}
                onChange={(e) => {
                  setPeriod(e.target.value);
                  setPage(1);
                }}
                className="appearance-none rounded-lg pl-4 pr-10 py-2.5 text-sm focus:outline-none"
                style={{
                  ...FONT_MONT,
                  backgroundColor: colors.button,
                  border: `1px solid ${CARD_BORDER}`,
                  color: colors.textLight,
                }}
                aria-label="Referral period"
              >
                {PERIOD_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={handleExport}
              disabled={exporting}
              className="flex items-center rounded-lg disabled:opacity-60"
              style={{
                ...FONT_JAKARTA,
                backgroundColor: colors.button,
                border: `1px solid ${CARD_BORDER}`,
                padding: "10px 33.64px 10px 24px",
                gap: "17.62px",
                fontWeight: 600,
                fontSize: 16,
                lineHeight: "24px",
                color: colors.textLight,
              }}
            >
              <Download size={16} color={colors.textLight} />
              {exporting ? "Exporting…" : "Export Data"}
            </button>
          </div>
        </div>

        {notice ? (
          <div
            className="mb-4 rounded-lg px-4 py-3 text-sm"
            style={{
              color: colors.textPrimary,
              backgroundColor: colors.primaryBg10,
              border: `1px solid ${colors.border}`,
            }}
          >
            {notice}
          </div>
        ) : null}

        {showOverviewSoft && (
          <SoftError
            message="Referral overview couldn’t refresh. Showing the last loaded results."
            onRetry={() => refetchOverview()}
            isRetrying={overviewFetching}
          />
        )}

        {showOverviewHard ? (
          <div
            className="mb-8 rounded-xl px-6 py-8"
            style={cardStyle}
          >
            <p className="text-sm font-semibold mb-2" style={{ color: colors.dangerSoft }}>
              Couldn’t load referral overview
            </p>
            <p className="text-sm mb-3" style={{ color: TEXT_GREY }}>
              {getErrorMessage(overviewError, "Unable to load referral overview.")}
            </p>
            <button
              type="button"
              onClick={() => refetchOverview()}
              disabled={overviewFetching}
              className="inline-flex items-center gap-2 text-sm font-bold"
              style={{ color: ACCENT }}
            >
              <RefreshCw className={`w-4 h-4 ${overviewFetching ? "animate-spin" : ""}`} />
              Retry
            </button>
          </div>
        ) : (
          <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
            style={{
              opacity: overviewFetching && overview && !overviewIsError ? 0.9 : 1,
              transition: "opacity 160ms ease",
            }}
          >
            {OVERVIEW_CARDS.map((card) => (
              <div
                key={card.key}
                className="rounded-xl flex flex-col gap-1"
                style={{ ...cardStyle, padding: "24px 24px 36px 24px" }}
              >
                <p
                  style={{
                    fontWeight: 500,
                    fontSize: 16,
                    lineHeight: "24px",
                    letterSpacing: "-0.8px",
                    textTransform: "uppercase",
                    color: TEXT_MUTED,
                    minHeight: 48,
                  }}
                >
                  {card.label}
                </p>
                <p
                  style={{
                    fontWeight: 700,
                    fontSize: 32,
                    lineHeight: "48px",
                    color: colors.white,
                  }}
                >
                  {showOverviewSkeleton ? "…" : overview?.[card.key] ?? "—"}
                </p>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[358.4fr_545.6fr] gap-4 mb-8">
          <div className="rounded-xl flex flex-col" style={cardStyle}>
            <div
              className="flex items-center justify-between"
              style={{
                padding: "24px 23.99px 24px 24px",
                borderBottom: `1px solid ${CARD_BORDER}`,
              }}
            >
              <h2
                style={{
                  fontWeight: 600,
                  fontSize: 18,
                  lineHeight: "24px",
                  color: colors.white,
                }}
              >
                Referral program settings
              </h2>
              <Settings2 size={18} color={colors.primaryMuted} />
            </div>

            <div className="flex-1" style={{ padding: "20px 24px 0 24px" }}>
              {settingsIsError && !settings ? (
                <div className="py-4">
                  <p className="text-sm mb-2" style={{ color: colors.dangerSoft }}>
                    {getErrorMessage(settingsErr, "Unable to load settings.")}
                  </p>
                  <button
                    type="button"
                    onClick={() => refetchSettings()}
                    disabled={settingsFetching}
                    className="text-sm font-bold"
                    style={{ color: ACCENT }}
                  >
                    Retry
                  </button>
                </div>
              ) : settingsLoading && !settings ? (
                <p className="py-6 text-sm" style={{ color: TEXT_GREY }}>
                  Loading settings…
                </p>
              ) : (
                <>
                  {settingsRows.map((setting) => (
                    <div
                      key={setting.label}
                      className="flex items-center justify-between gap-4"
                      style={{
                        padding: "18px 0",
                        borderBottom: `1px solid ${CARD_BORDER}`,
                      }}
                    >
                      <span
                        style={{
                          width: setting.labelWidth,
                          fontWeight: 400,
                          fontSize: 16,
                          lineHeight: "24px",
                          color: TEXT_MUTED,
                        }}
                      >
                        {setting.label}
                      </span>
                      <span
                        className="text-right"
                        style={{
                          width: setting.valueWidth,
                          fontWeight: 500,
                          fontSize: 16,
                          lineHeight: "24px",
                          color: ACCENT,
                        }}
                      >
                        {setting.value}
                      </span>
                    </div>
                  ))}
                  <div
                    className="flex items-center justify-between gap-4"
                    style={{ padding: "18px 0" }}
                  >
                    <span
                      style={{
                        fontWeight: 400,
                        fontSize: 16,
                        lineHeight: "24px",
                        color: TEXT_MUTED,
                      }}
                    >
                      Program status
                    </span>
                    <span
                      className="flex items-center gap-2"
                      style={{
                        fontWeight: 700,
                        fontSize: 16,
                        lineHeight: "24px",
                        color: ACCENT,
                      }}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{
                          backgroundColor:
                            settings?.status === 2 ? colors.dangerSoft : ACCENT,
                        }}
                      />
                      {settings?.status_label || "ACTIVE"}
                    </span>
                  </div>
                </>
              )}
            </div>

            <div style={{ padding: "12px 24px 24px 24px" }}>
              <button
                type="button"
                onClick={openSettingsEditor}
                disabled={!settings || settingsLoading}
                className="w-full rounded-lg disabled:opacity-50"
                style={{
                  ...FONT_JAKARTA,
                  padding: "12px 0",
                  border: `1px solid ${BUTTON_BORDER}`,
                  backgroundColor: CARD_BG,
                  fontWeight: 700,
                  fontSize: 16,
                  lineHeight: "24px",
                  color: colors.white,
                }}
              >
                Edit settings
              </button>
            </div>
          </div>

          <div className="rounded-xl overflow-hidden" style={cardStyle}>
            <div
              className="flex items-center justify-between"
              style={{
                padding: "24px",
                borderBottom: `1px solid ${CARD_BORDER}`,
              }}
            >
              <h2
                style={{
                  fontWeight: 600,
                  fontSize: 18,
                  lineHeight: "24px",
                  color: colors.white,
                }}
              >
                Top referrers
              </h2>
              <button
                type="button"
                onClick={scrollToActivity}
                style={{
                  fontWeight: 500,
                  fontSize: 16,
                  lineHeight: "24px",
                  color: ACCENT,
                }}
              >
                View all
              </button>
            </div>

            {showTopSoft && (
              <div className="px-4 pt-3">
                <SoftError
                  message="Top referrers couldn’t refresh. Showing the last loaded results."
                  onRetry={() => refetchTop()}
                  isRetrying={topFetching}
                />
              </div>
            )}

            {showTopHard ? (
              <div className="p-6">
                <p className="text-sm mb-2" style={{ color: colors.dangerSoft }}>
                  {getErrorMessage(topError, "Unable to load top referrers.")}
                </p>
                <button
                  type="button"
                  onClick={() => refetchTop()}
                  className="text-sm font-bold"
                  style={{ color: ACCENT }}
                >
                  Retry
                </button>
              </div>
            ) : showTopSkeleton ? (
              <p className="p-6 text-sm" style={{ color: TEXT_GREY }}>
                Loading top referrers…
              </p>
            ) : topItems.length === 0 ? (
              <p className="p-6 text-sm" style={{ color: TEXT_GREY }}>
                No top referrers for this period.
              </p>
            ) : (
              <DataTable
                scrollable={false}
                tableClassName="w-full"
                theadRowStyle={{ backgroundColor: TABLE_HEAD_BG }}
                columns={topReferrerColumns}
                data={topItems}
                getRowKey={(row) => String(row.user_id ?? row.display_name)}
                divided="top"
                divider={`1px solid ${CARD_BORDER}`}
              />
            )}
          </div>
        </div>

        <div
          ref={activitySectionRef}
          className="rounded-xl overflow-hidden"
          style={cardStyle}
        >
          <div
            style={{
              padding: "24px",
              borderBottom: `1px solid ${CARD_BORDER}`,
            }}
          >
            <h2
              style={{
                fontWeight: 600,
                fontSize: 18,
                lineHeight: "24px",
                color: colors.white,
              }}
            >
              Referral activity log
            </h2>
          </div>

          {showListSoft && (
            <div className="px-4 pt-3">
              <SoftError
                message="Referral activity couldn’t refresh. Showing the last loaded results."
                onRetry={() => refetchList()}
                isRetrying={listFetching}
              />
            </div>
          )}

          {showListHard ? (
            <div className="p-6">
              <p className="text-sm mb-2" style={{ color: colors.dangerSoft }}>
                {getErrorMessage(listError, "Unable to load referral activity.")}
              </p>
              <button
                type="button"
                onClick={() => refetchList()}
                className="text-sm font-bold"
                style={{ color: ACCENT }}
              >
                Retry
              </button>
            </div>
          ) : showListSkeleton ? (
            <p className="p-6 text-sm" style={{ color: TEXT_GREY }}>
              Loading referral activity…
            </p>
          ) : activityRows.length === 0 ? (
            <p className="p-6 text-sm" style={{ color: TEXT_GREY }}>
              No referrers found for this period.
            </p>
          ) : (
            <DataTable
              tableClassName="w-full"
              tableStyle={{ tableLayout: "fixed", minWidth: 900 }}
              theadRowStyle={{ backgroundColor: TABLE_HEAD_BG }}
              columns={activityColumns}
              data={activityRows}
              getRowKey={(row) => String(row.id)}
              divided="top"
              divider={`1px solid ${CARD_BORDER}`}
            />
          )}

          <div
            className="flex items-center justify-between"
            style={{
              padding: "16px 24px",
              borderTop: `1px solid ${CARD_BORDER}`,
            }}
          >
            <p
              style={{
                fontWeight: 500,
                fontSize: 16,
                lineHeight: "24px",
                color: CARD_BORDER,
              }}
            >
              Showing {activityRows.length} of {meta.total ?? 0} referrers
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1 || showListSkeleton}
                className="w-8 h-8 rounded flex items-center justify-center disabled:opacity-40"
                style={{ border: `1px solid ${CARD_BORDER}`, color: TEXT_LIGHT }}
              >
                <ChevronLeft size={16} />
              </button>
              {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                const start = Math.max(1, Math.min(safePage - 3, totalPages - 6));
                return start + i;
              })
                .filter((n) => n >= 1 && n <= totalPages)
                .map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setPage(n)}
                    className="w-8 h-8 rounded flex items-center justify-center text-sm font-medium"
                    style={
                      n === safePage
                        ? { backgroundColor: ACCENT, color: colors.surfacePanel }
                        : { border: `1px solid ${CARD_BORDER}`, color: TEXT_LIGHT }
                    }
                  >
                    {n}
                  </button>
                ))}
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages || showListSkeleton}
                className="w-8 h-8 rounded flex items-center justify-center disabled:opacity-40"
                style={{ border: `1px solid ${CARD_BORDER}`, color: TEXT_LIGHT }}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {settingsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: colors.overlay }}
          onClick={() => !savingSettings && setSettingsOpen(false)}
          role="presentation"
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="referral-settings-title"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveSettings}
            className="w-full max-w-[420px] rounded-2xl p-6"
            style={{
              backgroundColor: colors.surface,
              border: `1px solid ${CARD_BORDER}`,
              boxShadow: `0 25px 50px -12px ${colors.shadow}`,
              ...FONT_MONT,
            }}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <h2
                id="referral-settings-title"
                style={{
                  fontWeight: 700,
                  fontSize: 20,
                  lineHeight: "28px",
                  color: colors.textPrimary,
                }}
              >
                Edit settings
              </h2>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                disabled={savingSettings}
                aria-label="Close"
                style={{ color: colors.textSecondary }}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col gap-4">
              <label className="flex flex-col gap-1 text-sm" style={{ color: TEXT_MUTED }}>
                Reward per referral (referrer)
                <input
                  type="number"
                  min="0"
                  value={settingsForm.referrer_reward}
                  onChange={(e) =>
                    setSettingsForm((f) => ({ ...f, referrer_reward: e.target.value }))
                  }
                  className="rounded-lg px-3 py-2 text-sm"
                  style={{
                    backgroundColor: colors.surfaceElevated,
                    border: `1px solid ${CARD_BORDER}`,
                    color: colors.white,
                  }}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm" style={{ color: TEXT_MUTED }}>
                Reward for new joiner
                <input
                  type="number"
                  min="0"
                  value={settingsForm.joiner_reward}
                  onChange={(e) =>
                    setSettingsForm((f) => ({ ...f, joiner_reward: e.target.value }))
                  }
                  className="rounded-lg px-3 py-2 text-sm"
                  style={{
                    backgroundColor: colors.surfaceElevated,
                    border: `1px solid ${CARD_BORDER}`,
                    color: colors.white,
                  }}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm" style={{ color: TEXT_MUTED }}>
                Max referrals per user (blank = unlimited)
                <input
                  type="number"
                  min="1"
                  value={settingsForm.max_referrals_per_user}
                  onChange={(e) =>
                    setSettingsForm((f) => ({
                      ...f,
                      max_referrals_per_user: e.target.value,
                    }))
                  }
                  className="rounded-lg px-3 py-2 text-sm"
                  style={{
                    backgroundColor: colors.surfaceElevated,
                    border: `1px solid ${CARD_BORDER}`,
                    color: colors.white,
                  }}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm" style={{ color: TEXT_MUTED }}>
                Program status
                <select
                  value={settingsForm.status}
                  onChange={(e) =>
                    setSettingsForm((f) => ({
                      ...f,
                      status: Number(e.target.value) === 2 ? 2 : 1,
                    }))
                  }
                  className="rounded-lg px-3 py-2 text-sm"
                  style={{
                    backgroundColor: colors.surfaceElevated,
                    border: `1px solid ${CARD_BORDER}`,
                    color: colors.white,
                  }}
                >
                  <option value={1}>Active</option>
                  <option value={2}>Inactive</option>
                </select>
              </label>
            </div>

            {settingsError ? (
              <p className="mt-3 text-sm" style={{ color: colors.dangerSoft }}>
                {settingsError}
              </p>
            ) : null}

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                disabled={savingSettings}
                className="px-4 py-2 rounded-lg text-sm font-bold disabled:opacity-50"
                style={{
                  border: `1px solid ${CARD_BORDER}`,
                  color: colors.white,
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingSettings}
                className="px-4 py-2 rounded-lg text-sm font-bold disabled:opacity-50"
                style={{ backgroundColor: ACCENT, color: colors.surfacePanel }}
              >
                {savingSettings ? "Saving…" : "Save settings"}
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
}
