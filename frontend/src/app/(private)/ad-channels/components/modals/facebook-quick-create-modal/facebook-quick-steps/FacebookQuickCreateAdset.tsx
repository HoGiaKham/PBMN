import FacebookAdsetStatusCard from "@/components/common/facebook-components/facebook-adset/FacebookAdsetStatusCard"
import FacebookAdvertiseDestination from "@/components/common/facebook-components/facebook-advertise-destination/FacebookAdvertiseDestination"
import FacebookBudgetScheduleSection from "@/components/common/facebook-components/facebook-budget-schedule/FacebookBudgetScheduleSection"
import FacebookConversionWithPagesSection from "@/components/common/facebook-components/facebook-conversion/FacebookConversionWithPagesSection"
import FacebookTargetingSection from "@/components/common/facebook-components/facebook-target/FacebookTargetSection"
import { BaseTextInput } from "@/components/common/form/BaseTextInput"
import { AdsetStatus, CampaignObjective, PlacementPayload } from "@/features/facebook/types"
import { QuickAdsDto } from "@/features/marketing/facebook-ad/dto"
import { useMemo } from "react"
import { useQuickAds } from "../quick-ads.context"

export default function FacebookQuickCreateAdset() {
  const { form } = useQuickAds()
  const objective = form?.campaign.objective
  if (!form || !objective) return null
  return <FacebookQuickCreateAdsetInner form={form} objective={objective} />
}

type InnerProps = {
  form: QuickAdsDto
  objective: CampaignObjective
}

function FacebookQuickCreateAdsetInner({ form, objective }: InnerProps) {
  const { adset } = form
  const { patchAdset, selectedPage, setSelectedPage, allowedChannels } = useQuickAds()

  const isActive = useMemo(() => form.adset.status === AdsetStatus.ACTIVE, [form.adset.status])

  return (
    <section className="space-y-4">
      <FacebookAdsetStatusCard
        isActive={isActive}
        onToggle={(checked) =>
          patchAdset({ status: checked ? AdsetStatus.ACTIVE : AdsetStatus.PAUSED })
        }
      />

      <div className="grid grid-cols-2">
        <BaseTextInput
          label="Tên nhóm quảng cáo"
          required
          value={form.adset.name ?? ""}
          onChange={(v) => patchAdset({ name: v || undefined })}
          className="w-full"
        />
      </div>

      <FacebookConversionWithPagesSection
        objective={objective}
        destination={adset.destination_type}
        optimization={adset.optimization_goal}
        promotedPageId={adset.promoted_object?.page_id}
        allowedChannels={allowedChannels}
        selectedPage={selectedPage}
        onChangePage={setSelectedPage}
        onChange={(v) => patchAdset(v)}
      />

      <FacebookBudgetScheduleSection adset={adset} patchAdset={patchAdset} />

      <FacebookTargetingSection adset={adset} patchAdset={patchAdset} />

      <FacebookAdvertiseDestination
        value={adset.targeting as PlacementPayload}
        onChange={(v) => patchAdset({ targeting: v })}
      />
    </section>
  )
}
