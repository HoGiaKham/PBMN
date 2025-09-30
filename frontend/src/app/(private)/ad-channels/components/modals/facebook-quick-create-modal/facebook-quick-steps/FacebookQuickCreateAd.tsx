import { BaseTextInput } from "@/components/common/form/BaseTextInput"
import { useMemo, useState } from "react"
import FacebookCreateContent from "../../../../../../../components/common/facebook-components/facebook-create-content/FacebookCreateContent"
import { useQuickAds } from "../quick-ads.context"
import { QuickAdsDto } from "@/features/marketing/facebook-ad/dto"
import SelectDropdown, { Option } from "@/components/common/form/dropdown/SelectDropdown"
import { AdStatus } from "@/features/facebook/types"
import { Clock3 } from "lucide-react"
import clsx from "clsx"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import { BASE_LABEL_CLASS } from "@/components/common/form"
import FacebookPostModal from "@/components/common/facebook-components/facebook-post/facebook-post-modal"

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
  const { patchAd, selectedPage } = useQuickAds()
  const [mode, setMode] = useState<AdCreationMode>(AdCreationMode.CREATE_NEW)
  const isActive = useMemo(() => form?.ad.status === AdStatus.ACTIVE, [form?.ad.status])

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
    <section className="space-y-4">
      <div className="w-1/2 flex items-center justify-between p-2.5 border border-line rounded-df bg-slate-50">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-[36px] h-[36px] bg-primary text-white rounded-df">
            <Clock3 size={18} />
          </div>
          <div className="flex flex-col">
            <p
              className={clsx("text-sm font-semibold inline-block transition-colors text-primary")}
            >
              {isActive ? "Quảng cáo đang bật" : "Quảng cáo đang tắt"}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {isActive
                ? "Quảng cáo này đang hiển thị tới khách hàng mục tiêu."
                : "Quảng cáo này đang tạm dừng và sẽ không hiển thị cho khách hàng."}
            </p>
          </div>
        </div>

        <ToggleSwitch
          checked={isActive}
          onChange={(checked) => patchAd({ status: checked ? AdStatus.ACTIVE : AdStatus.PAUSED })}
        />
      </div>

      <div className="w-1/2">
        <BaseTextInput
          label="Tên quảng cáo"
          placeholder="Nhập tên..."
          value={form.ad.name ?? ""}
          onChange={(v) => patchAd({ name: v })}
        />
      </div>

      <div className="w-1/2">
        <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Thiết lập quảng cáo</p>
        <SelectDropdown<AdCreationMode>
          label="Thiết lập quảng cáo"
          options={creationOptions}
          value={mode}
          onChange={(val) => setMode(val)}
          placeholder="Chọn cách tạo"
          buttonClassName="py-2.5"
        />
      </div>

      {mode === AdCreationMode.USE_EXISTING_POST && <FacebookPostModal />}

      {mode === AdCreationMode.CREATE_NEW && (canCreateContent || canManage) && (
        <FacebookCreateContent />
      )}
    </section>
  )
}
