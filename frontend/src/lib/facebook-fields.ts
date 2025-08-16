// utils/facebook-fields.ts
import { ColumnDef, DataSource } from "@/features/table-config/types";

type BuildFieldsOptions = {
  /** Thêm 'id' nếu thiếu ở phần campaign. Mặc định: true */
  ensureId?: boolean;
  /** Thêm các field cố định vào phần campaign (luôn cộng thêm) */
  extraCampaignFields?: string[];
  /** Chỉ lấy các nguồn nhất định (vd: ["campaign","insights"]); mặc định lấy tất cả có trong metas */
  includeSources?: string[];
  /**
   * Tham số chuỗi cho insights theo cú pháp Graph API:
   * ví dụ: 'date_preset(LAST_7D).action_report_time(conversion).use_unified_attribution_setting(true)'
   * => sẽ thành: insights.date_preset(LAST_7D).action_report_time(conversion)...{...}
   */
  insightsParams?: string;

  /** ⬇️ Field mặc định: vẫn được include dù activeConfig không có */
  defaultCampaignFields?: string[];
  defaultInsightsFields?: string[];
};

const addAll = (set: Set<string>, arr?: string[]) => {
  if (!arr?.length) return;
  for (const s of arr) {
    const k = (s ?? "").trim();
    if (k) set.add(k);
  }
};

/**
 * Build chuỗi fields cho Graph API từ metas + default fields.
 * - Gom theo source === CAMPAIGNS | INSIGHTS
 * - Khử trùng lặp
 * - Luôn cộng thêm defaultCampaignFields/defaultInsightsFields nếu truyền vào
 * - Hỗ trợ chèn params cho insights
 */
export function buildFacebookFieldsFromMetas(
  metas: ColumnDef[] | undefined | null,
  opts: BuildFieldsOptions = {}
): string | undefined {
  const {
    ensureId = true,
    extraCampaignFields = [],
    includeSources,
    insightsParams,
    defaultCampaignFields = [],
    defaultInsightsFields = [],
  } = opts;

  const allow = (src: string) =>
    !includeSources || includeSources.length === 0 || includeSources.includes(src);

  const campaignSet = new Set<string>();
  const insightsSet = new Set<string>();

  // từ metas
  if (metas?.length) {
    for (const m of metas) {
      if (!m?.key) continue;
      if (m.source === DataSource.CAMPAIGNS && allow(DataSource.CAMPAIGNS)) {
        campaignSet.add(m.key);
      }
      if (m.source === DataSource.INSIGHTS && allow(DataSource.INSIGHTS)) {
        insightsSet.add(m.key);
      }
    }
  }

  // default fields (luôn cộng thêm nếu source được allow)
  if (allow(DataSource.CAMPAIGNS)) addAll(campaignSet, defaultCampaignFields);
  if (allow(DataSource.INSIGHTS)) addAll(insightsSet, defaultInsightsFields);

  // extra fields cho campaign (luôn cộng thêm)
  addAll(campaignSet, extraCampaignFields);

  // luôn có id ở campaign nếu cần
  if (ensureId && allow(DataSource.CAMPAIGNS)) campaignSet.add("id");

  const campaign = Array.from(campaignSet).join(",");
  const insights = Array.from(insightsSet).join(",");

  const parts: string[] = [];
  if (campaign) parts.push(campaign);
  if (insights) {
    const head = insightsParams ? `insights.${insightsParams}` : "insights";
    parts.push(`${head}{${insights}}`);
  }

  return parts.length ? parts.join(",") : undefined;
}

/** Build fields trực tiếp từ activeConfig (có `columnMetas`) */
export function buildFacebookFieldsFromActiveConfig(
  activeConfig: { columnMetas?: ColumnDef[] } | undefined | null,
  opts?: BuildFieldsOptions
): string | undefined {
  return buildFacebookFieldsFromMetas(activeConfig?.columnMetas ?? [], opts);
}
