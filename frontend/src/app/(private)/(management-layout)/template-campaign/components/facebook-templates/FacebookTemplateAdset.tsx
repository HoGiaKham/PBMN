"use client"

import FacebookAdsetStatusCard from "@/components/common/facebook-components/facebook-adset/FacebookAdsetStatusCard"
import FacebookAdvertiseDestination from "@/components/common/facebook-components/facebook-advertise-destination/FacebookAdvertiseDestination"
import FacebookBudgetScheduleSection from "@/components/common/facebook-components/facebook-budget-schedule/FacebookBudgetScheduleSection"
import FacebookConversionSection from "@/components/common/facebook-components/facebook-conversion/FacebookConversionSection"
import FacebookTargetingSection from "@/components/common/facebook-components/facebook-target/FacebookTargetSection"
import { useTemplateCampaign } from "@/components/common/facebook-components/facebook-template-campaign/template-campaign.context"
import { AdsetStatus, PlacementPayload } from "@/features/facebook/types"
import { useMemo } from "react"

export default function FacebookTemplateAdset() {
  const { adset, campaign, patchAdset } = useTemplateCampaign()
  const objective = useMemo(() => campaign?.objective, [campaign?.objective])
  const isActive = useMemo(() => adset?.status === AdsetStatus.ACTIVE, [adset?.status])

  if (!adset || !objective) return null

  return (
    <section className="space-y-4">
      {/* Trạng thái adset */}
      <FacebookAdsetStatusCard
        isActive={isActive}
        onToggle={(checked) =>
          patchAdset({ status: checked ? AdsetStatus.ACTIVE : AdsetStatus.PAUSED })
        }
      />

      {/* Conversion section */}
      <FacebookConversionSection
        destination={adset.destination_type}
        optimization={adset.optimization_goal}
        objective={objective}
        onDestinationChange={(d) => patchAdset({ destination_type: d })}
        onOptimizationChange={(o) => patchAdset({ optimization_goal: o })}
      />

      {/* Budget & schedule: chưa refactor nên vẫn truyền adset + patchAdset */}
      <FacebookBudgetScheduleSection adset={adset} patchAdset={patchAdset} />

      {/* Targeting: chưa refactor nên vẫn truyền adset + patchAdset */}
      <FacebookTargetingSection adset={adset} patchAdset={patchAdset} />

      {/* Advertise destination: refactor xong → controlled */}
      <FacebookAdvertiseDestination
        value={adset.targeting as PlacementPayload}
        onChange={(v) => patchAdset({ targeting: v })}
      />
    </section>
  )
}
