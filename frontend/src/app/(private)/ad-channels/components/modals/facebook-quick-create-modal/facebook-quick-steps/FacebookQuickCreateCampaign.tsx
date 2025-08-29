import { BaseTextInput } from "@/components/common/input/BaseTextInput"
import { CampaignObjective, OBJECTIVE_OPTIONS } from "@/features/facebook/types"
import clsx from "clsx"
import { Briefcase, Funnel, Megaphone, MousePointer, Smartphone, ThumbsUp } from "lucide-react"
import { useQuickAds } from "../quick-ads.context"

export const OUTCOME_ICONS = {
  OUTCOME_TRAFFIC: <MousePointer size={16} />,
  OUTCOME_ENGAGEMENT: <ThumbsUp size={16} />,
  OUTCOME_AWARENESS: <Megaphone size={16} />,
  OUTCOME_LEADS: <Funnel size={16} />,
  OUTCOME_APP_PROMOTION: <Smartphone size={16} />,
  OUTCOME_SALES: <Briefcase size={16} />,
} satisfies Record<CampaignObjective, React.ReactElement>

export default function FacebookQuickCreateCampaign() {
  const { form: value, patch: onChange } = useQuickAds()

  if (!value) return null

  return (
    <section className="space-y-4">
      <BaseTextInput
        label="Tên chiến dịch"
        required
        value={value.campaignName}
        onChange={(v) => onChange({ campaignName: v })}
      />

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
              checked={value.campaignObjective === o.value}
              onChange={() => onChange({ campaignObjective: o.value as CampaignObjective })}
              className="h-4 w-4 cursor-pointer"
            />
            <p
              className={clsx(
                "group-hover:bg-primary group-hover:text-white transition w-[40px] h-[40px] flex items-center justify-center bg-[#efefef] rounded text-slate-700 select-none",
                value.campaignObjective === o.value && "bg-primary text-white",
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
