import { BaseTextInput } from "@/components/common/form/BaseTextInput"
import { CampaignObjective, CampaignStatus, OBJECTIVE_OPTIONS } from "@/features/facebook/types"
import clsx from "clsx"
import {
  Briefcase,
  Clock3,
  Funnel,
  Megaphone,
  MousePointer,
  Smartphone,
  ThumbsUp,
} from "lucide-react"
import { useQuickAds } from "../quick-ads.context"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import { useMemo } from "react"

export const OUTCOME_ICONS = {
  OUTCOME_TRAFFIC: <MousePointer size={16} />,
  OUTCOME_ENGAGEMENT: <ThumbsUp size={16} />,
  OUTCOME_AWARENESS: <Megaphone size={16} />,
  OUTCOME_LEADS: <Funnel size={16} />,
  OUTCOME_APP_PROMOTION: <Smartphone size={16} />,
  OUTCOME_SALES: <Briefcase size={16} />,
} satisfies Record<CampaignObjective, React.ReactElement>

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
                : "Chiến dịch đang tạm dừng, toàn bộ nhóm quảng cáo bên trong sẽ không tiêu ngân sách."}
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

      <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-5 p-4 border border-line rounded-df">
        {OBJECTIVE_OPTIONS.map((o) => (
          <label
            key={o.value}
            className="group cursor-pointer flex items-center gap-2.5 hover:text-primary rounded-df transition"
          >
            <input
              type="radio"
              name="objective"
              value={o.value}
              checked={form.campaign.objective === o.value}
              onChange={() => patchCampaign({ objective: o.value as CampaignObjective })}
              className="h-4 w-4 cursor-pointer"
            />
            <p
              className={clsx(
                "group-hover:bg-primary group-hover:text-white transition w-[40px] h-[40px] flex items-center justify-center bg-[#efefef] rounded text-slate-700 select-none",
                form.campaign.objective === o.value && "bg-primary text-white",
              )}
            >
              {OUTCOME_ICONS[o.value]}
            </p>
            <p className="text-slate-700 text-[0.9rem] leading-none select-none">{o.label}</p>
          </label>
        ))}
      </div>
    </section>
  )
}
