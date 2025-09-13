import FacebookObjectiveSelector from "@/components/common/facebook-components/facebook-campaign/FacebookObjectiveSelector"
import { BaseTextInput } from "@/components/common/form/BaseTextInput"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import { CampaignStatus } from "@/features/facebook/types"
import clsx from "clsx"
import { Clock3 } from "lucide-react"
import { useMemo } from "react"
import { useQuickAds } from "../quick-ads.context"

export default function FacebookQuickCreateCampaign() {
  const { form, patchCampaign } = useQuickAds()

  const isActive = useMemo(
    () => form?.campaign.status === CampaignStatus.ACTIVE,
    [form?.campaign.status],
  )

  if (!form) return null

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
              {isActive ? "Chiến dịch đang bật" : "Chiến dịch đang tắt"}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {isActive
                ? "Ngân sách sẽ được phân phối cho tất cả nhóm quảng cáo trong chiến dịch này."
                : "Chiến dịch đang tạm dừng, nhóm quảng cáo bên trong sẽ không tiêu ngân sách."}
            </p>
          </div>
        </div>

        <ToggleSwitch
          checked={isActive}
          onChange={(checked) =>
            patchCampaign({ status: checked ? CampaignStatus.ACTIVE : CampaignStatus.PAUSED })
          }
        />
      </div>

      <div className="w-1/2">
        <BaseTextInput
          label="Tên chiến dịch"
          required
          value={form.campaign.name ?? ""}
          onChange={(v) => patchCampaign({ name: v })}
        />
      </div>

      <FacebookObjectiveSelector
        value={form.campaign.objective}
        onChange={(value) => patchCampaign({ objective: value })}
      />
    </section>
  )
}
