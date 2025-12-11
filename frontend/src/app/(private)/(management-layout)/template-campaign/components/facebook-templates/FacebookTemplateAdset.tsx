"use client"

import FacebookAdsetStatusCard from "@/components/common/facebook-components/facebook-adset/FacebookAdsetStatusCard"
import FacebookAdvertiseDestination from "@/components/common/facebook-components/facebook-advertise-destination/FacebookAdvertiseDestination"
import FacebookBudgetScheduleSection from "@/components/common/facebook-components/facebook-budget-schedule/FacebookBudgetScheduleSection"
import FacebookConversionSection from "@/components/common/facebook-components/facebook-conversion/FacebookConversionSection"
import FacebookTargetingSection from "@/components/common/facebook-components/facebook-target/FacebookTargetSection"
import { useTemplateCampaign } from "@/components/common/facebook-components/facebook-template-campaign/template-campaign.context"
import { AdsetStatus, type PlacementPayload } from "@/features/facebook/types"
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

      {/* ✅ Budget & schedule: dùng version mới */}
      <FacebookBudgetScheduleSection
        billingEvent={adset.billing_event}
        bidStrategy={adset.bid_strategy}
        dailyBudget={adset.daily_budget}
        startTime={adset.start_time}
        endTime={adset.end_time}
        onChange={(patch) => patchAdset(patch)}
      />

      {/* ✅ Targeting: dùng version mới */}
      <FacebookTargetingSection
        ageMin={adset.targeting?.age_min}
        ageMax={adset.targeting?.age_max}
        genders={adset.targeting?.genders}
        geoLocations={adset.targeting?.geo_locations}
        excludedGeoLocations={adset.targeting?.excluded_geo_locations}
        onChange={(patch) =>
          patchAdset({
            targeting: {
              ...adset.targeting,
              ...patch,
            },
          })
        }
      />

      {/* Advertise destination */}
      <FacebookAdvertiseDestination
        value={adset.targeting as PlacementPayload}
        onChange={(v) => patchAdset({ targeting: v })}
      />
    </section>
  )
}
