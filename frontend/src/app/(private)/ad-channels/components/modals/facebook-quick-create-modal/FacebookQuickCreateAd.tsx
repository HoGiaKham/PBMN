import { BaseTextInput } from '@/components/ui/inputs/BaseTextInput'
import { useMemo } from 'react'
import FacebookCreateContent from './facebook-create-content/FacebookCreateContent'
import { useQuickAds } from './quick-ads.context'
import { QuickAdsDto } from '@/features/marketing/facebook-ad/dto'

export default function FacebookQuickCreateAdset() {
  const ctx = useQuickAds()

  if (!ctx.form) return null

  return <FacebookQuickCreateAdInner form={ctx.form} />
}

type InnerProps = {
  form: QuickAdsDto
}

function FacebookQuickCreateAdInner({ form }: InnerProps) {
  const { patch: onChange, selectedPage } = useQuickAds()

  const { canCreateContent, canManage } = useMemo(() => {
    const tasks = selectedPage?.accountChannel?.tasks ?? []
    const upper = new Set(tasks.map((t) => String(t).toUpperCase()))

    return {
      canCreateContent: upper.has('CREATE_CONTENT'),
      // canAdvertise:
      //   upper.has('ADVERTISE') || upper.has('MANAGE_ADS') || upper.has('ADS_MANAGEMENT'),
      canManage: upper.has('MANAGEMENT') || upper.has('MANAGE'),
    }
  }, [selectedPage?.accountChannel?.tasks])

  return (
    <section className="space-y-5">
      <BaseTextInput
        label="Tên quảng cáo"
        placeholder="Nhập tên..."
        value={form.adName}
        onChange={(v) => onChange({ adName: v })}
      />

      {(canCreateContent || canManage) && (
        <div>
          <h3 className="mb-2 text-sm">Nội dung quảng cáo</h3>
          <FacebookCreateContent /> {/* bản này cũng đã dùng context */}
        </div>
      )}
    </section>
  )
}
