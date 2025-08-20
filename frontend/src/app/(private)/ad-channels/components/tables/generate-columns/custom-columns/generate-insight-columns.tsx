import { FacebookAdset } from '@/features/marketing/facebook-adset/types'
import { FacebookCampaign } from '@/features/marketing/facebook-campaign/types'
import { ColumnDef as ColumnDefType, ColumnFormat } from '@/features/table-config/types'
import { formatDate, formatMoney, formatNumber, formatPercent } from '@/lib/server'
import type { ColumnDef as TColumnDef } from '@tanstack/react-table'

const makeGenericColumn = (meta: ColumnDefType): TColumnDef<FacebookCampaign | FacebookAdset> => {
  const { key, format } = meta

  return {
    id: key,
    header: meta.label,
    accessorKey: key,
    size: meta.defaultWidth,
    minSize: meta.defaultWidth,
    maxSize: meta.defaultWidth + 200,
    cell: ({ row }) => {
      const data = row.original.insights?.data?.[0]?.[key]
      if (data === null || data === undefined) return '-'
      if (format === ColumnFormat.MONEY) return formatMoney(String(data))
      if (format === ColumnFormat.NUMBER) return formatNumber(String(data))
      if (format === ColumnFormat.DATE) return formatDate(String(data))
      if (format === ColumnFormat.PERCENT) return formatPercent(String(data))
      return String(data)
    },
  }
}

export const INSIGHT_COLUMN_BUILDERS: Record<
  string,
  (meta: ColumnDefType) => TColumnDef<FacebookCampaign | FacebookAdset>
> = {
  insights: makeGenericColumn,
}
