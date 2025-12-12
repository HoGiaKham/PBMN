// utils/facebook-fields.ts
import type { ColumnDef } from "@/features/table-config/types"
import { DataSourceEnum } from "@/features/table-config/types"

type BuildFieldsOptions = {
  /** Thêm 'id' nếu thiếu ở phần campaign. Mặc định: true */
  ensureId?: boolean
  /** Chỉ lấy các nguồn nhất định (vd: ["campaign","insights"]); mặc định lấy tất cả có trong metas */
  includeSources?: DataSourceEnum[]
  /**
   * Tham số chuỗi cho insights theo cú pháp Graph API:
   * ví dụ: 'date_preset(LAST_7D).action_report_time(conversion).use_unified_attribution_setting(true)'
   * => sẽ thành: insights.date_preset(LAST_7D).action_report_time(conversion)...{...}
   */
  insightsParams?: string

  /** ⬇️ Field mặc định: vẫn được include dù activeConfig không có */
  defaultFields?: string[]
  defaultInsightsFields?: string[]
}

const addAll = (set: Set<string>, arr?: string[]) => {
  if (!arr?.length) return
  for (const s of arr) {
    const k = (s ?? "").trim()
    if (k) set.add(k)
  }
}

/**
 * Build chuỗi fields cho Graph API từ metas + default fields.
 * - Gom theo source === CAMPAIGNS | INSIGHTS
 * - Khử trùng lặp
 * - Luôn cộng thêm defaultFields/defaultInsightsFields nếu truyền vào
 * - Hỗ trợ chèn params cho insights
 */ export function buildFacebookFieldsFromMetas(
  metas: ColumnDef[] | undefined | null,
  opts: BuildFieldsOptions = {},
): string | undefined {
  const {
    ensureId = true,
    includeSources,
    insightsParams,
    defaultFields = [],
    defaultInsightsFields = [],
  } = opts

  const allow = (src: DataSourceEnum) =>
    !includeSources || includeSources.length === 0 || includeSources.includes(src)

  const metaSet = new Set<string>()
  const campaignSet = new Set<string>()
  const adsetSet = new Set<string>()
  const adSet = new Set<string>()
  const insightsSet = new Set<string>()

  // từ metas
  if (metas?.length) {
    for (const m of metas) {
      if (!m?.key || !m?.sources?.length) continue

      for (const src of m.sources) {
        if (src === DataSourceEnum.CAMPAIGNS && allow(DataSourceEnum.CAMPAIGNS)) {
          campaignSet.add(m.key)
        } else if (src === DataSourceEnum.ADSETS && allow(DataSourceEnum.ADSETS)) {
          adsetSet.add(m.key)
        } else if (src === DataSourceEnum.ADS && allow(DataSourceEnum.ADS)) {
          adSet.add(m.key)
        } else if (src === DataSourceEnum.INSIGHTS && allow(DataSourceEnum.INSIGHTS)) {
          insightsSet.add(m.key)
        }
      }
    }
  }

  // default fields (luôn cộng thêm nếu source được allow)
  if (allow(DataSourceEnum.CAMPAIGNS)) addAll(metaSet, Array.from(campaignSet))
  if (allow(DataSourceEnum.ADSETS)) addAll(metaSet, Array.from(adsetSet))
  if (allow(DataSourceEnum.ADS)) addAll(metaSet, Array.from(adSet))
  if (allow(DataSourceEnum.INSIGHTS)) addAll(insightsSet, defaultInsightsFields)

  // extra fields cho campaign (luôn cộng thêm)
  addAll(metaSet, defaultFields)

  // luôn có id ở campaign nếu cần
  if (ensureId && allow(DataSourceEnum.CAMPAIGNS)) campaignSet.add("id")

  const meta = Array.from(metaSet).join(",")
  const insights = Array.from(insightsSet).join(",")

  const parts: string[] = []
  if (meta) parts.push(meta)
  if (insights) {
    const head = insightsParams ? `insights.${insightsParams}` : "insights"
    parts.push(`${head}{${insights}}`)
  }

  return parts.length ? parts.join(",") : undefined
}

/** Build fields trực tiếp từ activeConfig (có `columnMetas`) */
export function buildFacebookFieldsFromActiveConfig(
  activeConfig: { columnMetas?: ColumnDef[] } | undefined | null,
  opts?: BuildFieldsOptions,
): string | undefined {
  return buildFacebookFieldsFromMetas(activeConfig?.columnMetas ?? [], opts)
}
