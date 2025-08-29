import { BaseTextInput } from "@/components/common/input/BaseTextInput"
import { useMemo, useState } from "react"
import FacebookCreateContent from "../facebook-quick-sections/facebook-create-content/FacebookCreateContent"
import { useQuickAds } from "../quick-ads.context"
import { QuickAdsDto } from "@/features/marketing/facebook-ad/dto"
import SelectDropdown, { Option } from "@/components/common/input/SelectDropdown"
import FacebookPost from "../facebook-quick-sections/facebook-post/FacebookPost"

export default function FacebookQuickCreateAdset() {
  const ctx = useQuickAds()

  if (!ctx.form) return null

  return <FacebookQuickCreateAdInner form={ctx.form} />
}

enum AdCreationMode {
  CREATE_NEW = "CREATE_NEW",
  USE_EXISTING_POST = "USE_EXISTING_POST",
}

const creationOptions: Option<AdCreationMode>[] = [
  { value: AdCreationMode.CREATE_NEW, label: "Tạo quảng cáo" },
  { value: AdCreationMode.USE_EXISTING_POST, label: "Sử dụng bài viết có sẵn" },
]

type InnerProps = {
  form: QuickAdsDto
}

function FacebookQuickCreateAdInner({ form }: InnerProps) {
  const { patch: onChange, selectedPage } = useQuickAds()
  const [mode, setMode] = useState<AdCreationMode>(AdCreationMode.CREATE_NEW)

  const { canCreateContent, canManage } = useMemo(() => {
    const tasks = selectedPage?.accountChannel?.tasks ?? []
    const upper = new Set(tasks.map((t) => String(t).toUpperCase()))

    return {
      canCreateContent: upper.has("CREATE_CONTENT"),
      // canAdvertise:
      //   upper.has('ADVERTISE') || upper.has('MANAGE_ADS') || upper.has('ADS_MANAGEMENT'),
      canManage: upper.has("MANAGEMENT") || upper.has("MANAGE"),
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

      <div className="w-1/2">
        <p className="text-sm text-slate-900 font-semibold mb-1">Thiết lập quảng cáo</p>
        <SelectDropdown<AdCreationMode>
          label="Thiết lập quảng cáo"
          options={creationOptions}
          value={mode}
          onChange={(val) => setMode(val)}
          placeholder="Chọn cách tạo"
          buttonClassName="py-2.5"
        />
      </div>
      {mode === AdCreationMode.USE_EXISTING_POST && (
        <div>
          <FacebookPost />
        </div>
      )}

      {mode === AdCreationMode.CREATE_NEW && (canCreateContent || canManage) && (
        <div>
          <FacebookCreateContent />
        </div>
      )}
    </section>
  )
}
